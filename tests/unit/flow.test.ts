import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { setDb, one, all, run, newId, now } from "../../src/lib/db.ts";
import { openNodeDb } from "../../src/lib/db-node.ts";
import { resetDemo, demoUserId } from "../../src/lib/seed.ts";
import { approveDraft, saveDraft, withdrawProfile, setDiscovery, currentVersionAgeDays } from "../../src/lib/profile.ts";
import { runDiscovery, explainCandidate } from "../../src/lib/discovery.ts";
import { getIntroState, decide } from "../../src/lib/matches.ts";
import { getUser } from "../../src/lib/users.ts";
import { listMessages, sendMessage, observationStats, closeRoom, reflect, getRoomFor, bothHaveSpoken } from "../../src/lib/rooms.ts";
import { setModelServiceForTests } from "../../src/lib/ai/index.ts";
import { DemoModelService, DEMO_TEXT } from "../../src/lib/ai/demo.ts";
import { ModelUnavailableError } from "../../src/lib/ai/types.ts";
import { checkHardConditions } from "../../src/lib/conditions.ts";

process.env.IDA_LOG = "off";

const DEMO_SAKU = DEMO_TEXT.saku.map((text) => ({ kind: "topic" as const, text }));
const ids: Record<string, string> = {};
const id = (k: string) => ids[k];
const u = async (k: string) => (await getUser(id(k)))!;
const state = async (k: string) => getIntroState(await u(k), { kick: false });

beforeEach(async () => {
  setDb(openNodeDb(":memory:"));
  setModelServiceForTests(null);
  await resetDemo();
  for (const k of ["aoi", "ren", "ken", "misaki", "saku", "chihiro", "minato"]) ids[k] = (await demoUserId(k))!;
});

test("seed creates a pending Saku × Chihiro introduction", async () => {
  const s = await state("saku");
  assert.equal(s.kind, "card");
  if (s.kind === "card") assert.equal(s.card.otherNickname, "千尋");
});

test("hard conditions and exclusions are explained", async () => {
  await approveDraft(id("aoi"));
  const aoi = await u("aoi");
  assert.equal(await explainCandidate(aoi, await u("ken")), "age");
  assert.equal(await explainCandidate(aoi, await u("misaki")), "intent");
  assert.equal(await explainCandidate(aoi, await u("minato")), "paused");
  assert.equal(await explainCandidate(aoi, await u("ren")), "noProfile");
  assert.equal(await explainCandidate(aoi, await u("chihiro")), "gender");
  assert.equal(checkHardConditions(await u("ren"), await u("chihiro")).ok, true);
  assert.equal(await explainCandidate(await u("ren"), await u("chihiro")), "busy");
});

test("full journey: approve → discover → wait → mutual → one room → first message & reply", async () => {
  await approveDraft(id("aoi"));
  assert.equal(await runDiscovery(id("aoi")), "empty");
  await approveDraft(id("ren"));
  assert.equal(await runDiscovery(id("ren")), "matched");

  const sa = await state("aoi");
  const sr = await state("ren");
  if (sa.kind !== "card" || sr.kind !== "card") throw new Error("expected cards");
  assert.equal(sa.card.opener, "離れてみて初めて気づいた、東京の好きなところって何でしたか？");
  assert.notEqual(sa.card.opener, sr.card.opener);
  assert.ok(sa.card.excerpt.startsWith("3年前に東京から福岡へ")); // 相手の承認済み項目の原文

  assert.equal((await decide(id("ren"), sr.card.matchId, "yes")).kind, "waiting");
  assert.equal((await decide(id("ren"), sr.card.matchId, "yes")).kind, "waiting"); // 重複同意
  assert.equal((await state("ren")).kind, "waiting");
  assert.equal((await state("aoi")).kind, "card"); // 片方の同意は相手に伝わらない

  // 同時に同意しても部屋は 1 つ
  const [opened, again, renAgain] = await Promise.all([
    decide(id("aoi"), sa.card.matchId, "yes"),
    decide(id("aoi"), sa.card.matchId, "yes"),
    decide(id("ren"), sa.card.matchId, "yes"),
  ]);
  if (opened.kind !== "opened" || again.kind !== "opened" || renAgain.kind !== "opened") throw new Error("expected opened");
  assert.equal(opened.roomId, again.roomId);
  assert.equal(opened.roomId, renAgain.roomId);
  assert.equal((await one<{ n: number }>("SELECT COUNT(*) n FROM rooms"))!.n, 1);
  assert.equal((await one<{ n: number }>("SELECT COUNT(*) n FROM room_members"))!.n, 2);

  // 第三者は部屋にも紹介にもアクセスできない
  assert.equal(await listMessages(id("ken"), opened.roomId), undefined);
  assert.equal((await sendMessage(id("ken"), opened.roomId, "hi", "client-0001")).kind, "notFound");
  assert.equal((await decide(id("ken"), sa.card.matchId, "yes")).kind, "notFound");

  const first = await sendMessage(id("aoi"), opened.roomId, "はじめまして。", "client-0002");
  assert.equal(first.kind, "ok");
  await sendMessage(id("aoi"), opened.roomId, "dup", "client-0002"); // 再送は 1 通に
  assert.equal((await listMessages(id("ren"), opened.roomId))!.length, 1);
  assert.equal(await bothHaveSpoken(opened.roomId), false);
  await sendMessage(id("ren"), opened.roomId, "はじめまして！", "client-0003");
  assert.equal(await bothHaveSpoken(opened.roomId), true);
  const stats = await observationStats();
  assert.equal(stats.firstSent, 1);
  assert.equal(stats.replied, 1);
});

test("reflection is private; ending a conversation blocks new messages but keeps history", async () => {
  await approveDraft(id("aoi"));
  await approveDraft(id("ren"));
  await runDiscovery(id("ren"));
  const s = await state("aoi");
  if (s.kind !== "card") throw new Error("expected card");
  await decide(id("ren"), s.card.matchId, "yes");
  const o = await decide(id("aoi"), s.card.matchId, "yes");
  if (o.kind !== "opened") throw new Error("expected opened");
  await sendMessage(id("aoi"), o.roomId, "こんにちは", "client-1000");
  assert.equal(await reflect(id("aoi"), o.roomId, "again"), false); // お互いに話すまでは聞かない
  await sendMessage(id("ren"), o.roomId, "こんにちは！", "client-1002");

  assert.equal(await reflect(id("aoi"), o.roomId, "again"), true);
  assert.equal(await reflect(id("ken"), o.roomId, "again"), false);
  assert.equal((await getRoomFor(id("aoi"), o.roomId))!.reflection, "again");
  assert.equal((await getRoomFor(id("ren"), o.roomId))!.reflection, null); // 相手からは見えない

  assert.equal(await closeRoom(id("ken"), o.roomId, null), false);
  assert.equal(await closeRoom(id("ren"), o.roomId, "テスト報告"), true);
  assert.equal((await sendMessage(id("aoi"), o.roomId, "まだ？", "client-1001")).kind, "closed");
  assert.equal((await listMessages(id("aoi"), o.roomId))!.length, 2);
  assert.equal((await getRoomFor(id("aoi"), o.roomId))!.closed, true);
  await closeRoom(id("ren"), o.roomId, "テスト報告"); // 再送しても報告は 1 件
  assert.equal((await one<{ n: number }>("SELECT COUNT(*) n FROM reports"))!.n, 1);
});

test("withdrawal invalidates the pending introduction server-side and clears copies", async () => {
  const before = await state("saku");
  if (before.kind !== "card") throw new Error("expected card");
  await withdrawProfile(id("chihiro"));
  assert.notEqual((await state("saku")).kind, "card");
  assert.equal((await decide(id("saku"), before.card.matchId, "yes")).kind, "gone");
  assert.equal(await explainCandidate(await u("saku"), await u("chihiro")), "withdrawn");
  const leftovers = await all("SELECT 1 FROM match_sides WHERE match_id = ? AND excerpt_text != ''", before.card.matchId);
  assert.equal(leftovers.length, 0);
  assert.equal((await all("SELECT 1 FROM prechat_messages WHERE match_id = ?", before.card.matchId)).length, 0);
});

test("editing the profile or pausing invalidates; skip is private and ends the match", async () => {
  const s = await state("saku");
  if (s.kind !== "card") throw new Error("expected card");
  await decide(id("chihiro"), s.card.matchId, "yes");
  await saveDraft(id("saku"), [
    { kind: "topic", text: "パン屋で働いていた時期があります。" },
    { kind: "topic", text: "最近は陶芸を習い始めました。" },
  ]);
  await approveDraft(id("saku"));
  assert.equal((await one<{ status: string }>("SELECT status FROM matches WHERE id = ?", s.card.matchId))!.status, "invalidated");
  assert.equal((await decide(id("chihiro"), s.card.matchId, "yes")).kind, "gone");
  // 相手の更新で終わった側には一度だけ「終了しました」、自分で更新した側には出さない
  const chihiroView = await state("chihiro");
  assert.equal("notice" in chihiroView ? chihiroView.notice : undefined, "ended");
  const sakuView = await state("saku");
  assert.equal("notice" in sakuView ? sakuView.notice : undefined, undefined);

  assert.equal(await runDiscovery(id("saku")), "matched");
  const s2 = await state("saku");
  if (s2.kind !== "card") throw new Error("expected card");
  assert.equal((await decide(id("saku"), s2.card.matchId, "skip")).kind, "skipped");
  assert.equal(await explainCandidate(await u("saku"), await u("chihiro")), "already");

  await setDiscovery(id("chihiro"), false);
  assert.equal((await state("chihiro")).kind, "paused");
});

test("concurrent discovery for both sides yields exactly one live pair", async () => {
  await approveDraft(id("aoi"));
  await approveDraft(id("ren"));
  const results = await Promise.all([runDiscovery(id("aoi")), runDiscovery(id("ren")), runDiscovery(id("aoi"))]);
  assert.ok(results.includes("matched"));
  const live = await all("SELECT * FROM matches WHERE status = 'pending' AND (user_low = ? OR user_high = ?)", id("aoi"), id("aoi"));
  assert.equal(live.length, 1);
});

test("the database itself refuses a second pending intro for the same person", async () => {
  // 朔さんは千尋さんと保留中。別の相手との pending を直接入れようとしてもトリガーが拒否する
  const v = (await u("saku")).currentVersionId!;
  const vk = (await u("ken")).currentVersionId!;
  const [low, high, vl, vh] = id("saku") < id("ken") ? [id("saku"), id("ken"), v, vk] : [id("ken"), id("saku"), vk, v];
  await assert.rejects(
    run(
      "INSERT INTO matches (id, user_low, user_high, version_low, version_high, intent, status, provider, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'friend', 'pending', 'test', ?, ?)",
      newId("m"),
      low,
      high,
      vl,
      vh,
      now(),
      now(),
    ),
    /user_already_has_pending_match/,
  );
});

test("AI may decline (no basis); invalid output skips that pair; transport errors → unavailable", async () => {
  const demo = new DemoModelService();
  setModelServiceForTests({ name: "test:no-basis", turn: (i) => demo.turn(i), cards: async () => ({ has_basis: false, for_a: null, for_b: null }) });
  await approveDraft(id("aoi"));
  await approveDraft(id("ren"));
  assert.equal(await runDiscovery(id("ren")), "empty");
  const nb = await one<{ status: string }>(
    "SELECT status FROM matches WHERE user_low IN (?, ?) AND user_high IN (?, ?)",
    id("aoi"),
    id("ren"),
    id("aoi"),
    id("ren"),
  );
  assert.equal(nb!.status, "no_basis");
  // 根拠不足のときは下見の会話を保存しない（残っているのはシードの朔×千尋の 4 発言だけ）
  assert.equal((await all("SELECT 1 FROM prechat_messages")).length, 4);

  setModelServiceForTests({ name: "test:invalid", turn: async () => ({ messages: [{ text: "根拠のない話", cites: ["B9"] }] }), cards: async () => ({}) });
  await saveDraft(id("ren"), [
    { kind: "topic", text: "最近、自転車で通勤を始めました。" },
    { kind: "topic", text: "引っ越し先を探しています。" },
  ]);
  await approveDraft(id("ren"));
  assert.equal(await runDiscovery(id("ren")), "empty");
  assert.ok(await one("SELECT 1 FROM matches WHERE end_reason = 'model_invalid_output'"));
  assert.equal(await explainCandidate(await u("ren"), await u("aoi")), "already");

  await saveDraft(id("ren"), [
    { kind: "topic", text: "最近、自転車で通勤を始めました。" },
    { kind: "topic", text: "引っ越し先をまだ探しています。" },
  ]);
  await approveDraft(id("ren"));
  setModelServiceForTests({
    name: "test:down",
    turn: async () => {
      throw new ModelUnavailableError("rate_limited");
    },
    cards: async () => ({}),
  });
  assert.equal(await runDiscovery(id("ren")), "unavailable");
  assert.equal((await state("ren")).kind, "unavailable");
});

test("a pair that was skipped is never re-introduced, even by an in-flight run", async () => {
  await approveDraft(id("aoi"));
  await approveDraft(id("ren"));
  assert.equal(await runDiscovery(id("ren")), "matched");
  const s = await state("aoi");
  if (s.kind !== "card") throw new Error("expected card");
  await decide(id("aoi"), s.card.matchId, "skip");
  await runDiscovery(id("aoi"));
  await runDiscovery(id("ren"));
  const live = await all(
    "SELECT 1 FROM matches WHERE status = 'pending' AND user_low IN (?, ?) AND user_high IN (?, ?)",
    id("aoi"),
    id("ren"),
    id("aoi"),
    id("ren"),
  );
  assert.equal(live.length, 0);
});

test("re-approving unchanged content does not create a new version or reset matches", async () => {
  const s = await state("saku");
  const before = (await u("saku")).currentVersionId;
  await saveDraft(id("saku"), DEMO_SAKU);
  await approveDraft(id("saku"));
  assert.equal((await u("saku")).currentVersionId, before);
  assert.equal((await state("saku")).kind, s.kind);
});

test("model excerpts that point at unshared items are rejected", async () => {
  const demo = new DemoModelService();
  setModelServiceForTests({
    name: "test:bad-excerpt",
    turn: (i) => demo.turn(i),
    cards: async () => ({
      has_basis: true,
      for_a: { connection: "つながりがありそうです。", excerpt_ref: "A1", reason_refs: ["A1"], opener: "どうでしたか？" },
      for_b: { connection: "つながりがありそうです。", excerpt_ref: "B1", reason_refs: ["B1"], opener: "どうですか？" },
    }),
  });
  await approveDraft(id("aoi"));
  await approveDraft(id("ren"));
  assert.equal(await runDiscovery(id("ren")), "empty");
  const pending = await all(
    "SELECT 1 FROM matches WHERE status = 'pending' AND (user_low IN (?, ?) OR user_high IN (?, ?))",
    id("aoi"),
    id("ren"),
    id("aoi"),
    id("ren"),
  );
  assert.equal(pending.length, 0);
});

test("topic freshness is measured from the approved version", async () => {
  await approveDraft(id("aoi"));
  assert.equal(await currentVersionAgeDays(id("aoi")), 0);
  await run("UPDATE profile_versions SET approved_at = ? WHERE user_id = ?", now() - 40 * 86_400_000, id("aoi"));
  assert.equal(await currentVersionAgeDays(id("aoi")), 40);
  assert.equal(await currentVersionAgeDays(id("ren")), null);
});

test("a skip is durable even if the match was just invalidated by the other side", async () => {
  const s = await state("saku");
  if (s.kind !== "card") throw new Error("expected card");
  await setDiscovery(id("chihiro"), false); // 相手がお休み → 失効
  assert.equal((await decide(id("saku"), s.card.matchId, "skip")).kind, "skipped");
  assert.equal((await one<{ status: string }>("SELECT status FROM matches WHERE id = ?", s.card.matchId))!.status, "declined");
  await setDiscovery(id("chihiro"), true);
  await saveDraft(id("saku"), [
    { kind: "topic", text: "パン屋で働いていた時期があります。" },
    { kind: "topic", text: "最近は陶芸を習い始めました。" },
  ]);
  await approveDraft(id("saku")); // 内容を変えても、見送った相手は再び紹介されない
  assert.equal(await explainCandidate(await u("saku"), await u("chihiro")), "already");
});

test("discovery cannot be resumed without an approved profile", async () => {
  await withdrawProfile(id("chihiro"));
  await setDiscovery(id("chihiro"), true);
  const c = await u("chihiro");
  assert.equal(c.discoveryEnabled, false);
  assert.equal(c.currentVersionId, null);
});

test("invites are consumed atomically and respect their limit", async () => {
  const { joinWithInvite } = await import("../../src/lib/account.ts");
  await run("INSERT INTO pools (id, name) VALUES ('p_small', 'small')");
  await run("INSERT INTO invites (code, pool_id, max_uses) VALUES ('ONE-SEAT', 'p_small', 1)");
  const base = { invite: "one-seat", nickname: "テスト", age: 30, adult: true, intents: ["friend" as const], gender: null, seeking: [], ageMin: 20, ageMax: 50, terms: true };
  const [r1, r2] = await Promise.all([joinWithInvite(base), joinWithInvite({ ...base, nickname: "テスト2" })]);
  assert.equal([r1, r2].filter((r) => "userId" in r).length, 1);
  assert.equal((await one<{ uses: number }>("SELECT uses FROM invites WHERE code = 'ONE-SEAT'"))!.uses, 1);
  assert.equal((await one<{ n: number }>("SELECT COUNT(*) n FROM users WHERE pool_id = 'p_small'"))!.n, 1);
  // 参加時に、同意した規約の版が記録される
  const { TERMS_VERSION } = await import("../../src/lib/i18n/legal.ts");
  const joined = (await one<{ terms_version: string }>("SELECT terms_version FROM users WHERE pool_id = 'p_small'"))!;
  assert.equal(joined.terms_version, TERMS_VERSION);
});

test("demo seeding is claimed once and resetting restores the initial state", async () => {
  const { ensureDemoSeeded } = await import("../../src/lib/seed.ts");
  await Promise.all([ensureDemoSeeded(), ensureDemoSeeded()]);
  assert.equal((await one<{ n: number }>("SELECT COUNT(*) n FROM users WHERE demo_key IS NOT NULL"))!.n, 7);
  await approveDraft(id("aoi"));
  await resetDemo();
  const aoi = await getUser((await demoUserId("aoi"))!);
  assert.equal(aoi!.currentVersionId, null);
  assert.equal((await one<{ n: number }>("SELECT COUNT(*) n FROM matches WHERE status = 'pending'"))!.n, 1);
});
