import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { openDb, setDbForTests, one, all } from "../../src/lib/db.ts";
import { resetDemo, demoUserId } from "../../src/lib/seed.ts";
import { approveDraft, saveDraft, withdrawProfile, setDiscovery } from "../../src/lib/profile.ts";
import { runDiscovery, explainCandidate } from "../../src/lib/discovery.ts";
import { getIntroState, decide } from "../../src/lib/matches.ts";
import { getUser } from "../../src/lib/users.ts";
import { listMessages, sendMessage, observationStats } from "../../src/lib/rooms.ts";
import { setModelServiceForTests } from "../../src/lib/ai/index.ts";
import { DemoModelService, DEMO_TEXT } from "../../src/lib/ai/demo.ts";
import { ModelUnavailableError } from "../../src/lib/ai/types.ts";

const DEMO_SAKU = DEMO_TEXT.saku.map((text) => ({ kind: "topic" as const, text }));
import { checkHardConditions } from "../../src/lib/conditions.ts";

process.env.IDA_LOG = "off";

const id = (k: string) => demoUserId(k)!;
const u = (k: string) => getUser(id(k))!;

beforeEach(async () => {
  setDbForTests(openDb(":memory:"));
  setModelServiceForTests(null);
  await resetDemo();
});

test("seed creates a pending Saku × Chihiro introduction", () => {
  const s = getIntroState(u("saku"), { kick: false });
  assert.equal(s.kind, "card");
  if (s.kind === "card") assert.equal(s.card.otherNickname, "千尋");
});

test("hard conditions and exclusions are explained", () => {
  approveDraft(id("aoi"));
  const aoi = u("aoi");
  assert.equal(explainCandidate(aoi, u("ken")), "age");
  assert.equal(explainCandidate(aoi, u("misaki")), "intent");
  assert.equal(explainCandidate(aoi, u("minato")), "paused");
  assert.equal(explainCandidate(aoi, u("ren")), "noProfile");
  assert.equal(explainCandidate(aoi, u("chihiro")), "gender");
  assert.equal(checkHardConditions(u("ren"), u("chihiro")).ok, true);
  assert.equal(explainCandidate(u("ren"), u("chihiro")), "busy");
});

test("full journey: approve → discover → wait → mutual → one room → first message & reply", async () => {
  approveDraft(id("aoi"));
  assert.equal(await runDiscovery(id("aoi")), "empty");
  approveDraft(id("ren"));
  assert.equal(await runDiscovery(id("ren")), "matched");

  const sa = getIntroState(u("aoi"), { kick: false });
  const sr = getIntroState(u("ren"), { kick: false });
  assert.equal(sa.kind, "card");
  assert.equal(sr.kind, "card");
  if (sa.kind !== "card" || sr.kind !== "card") return;
  assert.equal(sa.card.opener, "離れてみて初めて気づいた、東京の好きなところって何でしたか？");
  assert.notEqual(sa.card.opener, sr.card.opener);
  // 抜粋は相手の承認済み項目の原文
  assert.ok(sa.card.excerpt.startsWith("3年前に東京から福岡へ"));

  assert.equal(decide(id("ren"), sr.card.matchId, "yes").kind, "waiting");
  assert.equal(decide(id("ren"), sr.card.matchId, "yes").kind, "waiting"); // 重複同意
  assert.equal(getIntroState(u("ren"), { kick: false }).kind, "waiting");
  // 片方の同意は相手に伝わらない
  const aoiView = getIntroState(u("aoi"), { kick: false });
  assert.equal(aoiView.kind, "card");

  const opened = decide(id("aoi"), sa.card.matchId, "yes");
  assert.equal(opened.kind, "opened");
  const again = decide(id("aoi"), sa.card.matchId, "yes");
  const renAgain = decide(id("ren"), sa.card.matchId, "yes");
  assert.equal(again.kind, "opened");
  assert.equal(renAgain.kind, "opened");
  if (opened.kind !== "opened" || again.kind !== "opened") return;
  assert.equal(opened.roomId, again.roomId);
  assert.equal((one<{ n: number }>("SELECT COUNT(*) n FROM rooms"))!.n, 1);

  // 第三者は部屋にも紹介にもアクセスできない
  assert.equal(listMessages(id("ken"), opened.roomId), undefined);
  assert.equal(sendMessage(id("ken"), opened.roomId, "hi", "client-0001").kind, "notFound");
  assert.equal(decide(id("ken"), sa.card.matchId, "yes").kind, "notFound");

  const first = sendMessage(id("aoi"), opened.roomId, "はじめまして。離れてみて気づいた東京の好きなところ、聞いてみたいです。", "client-0002");
  assert.equal(first.kind, "ok");
  sendMessage(id("aoi"), opened.roomId, "dup", "client-0002"); // 再送は 1 通に
  assert.equal(listMessages(id("ren"), opened.roomId)!.length, 1);
  sendMessage(id("ren"), opened.roomId, "はじめまして！夜の神田川沿いです。", "client-0003");
  assert.deepEqual(observationStats(), { rooms: 1, firstSent: 1, replied: 1 });
});

test("withdrawal invalidates the pending introduction server-side", () => {
  const before = getIntroState(u("saku"), { kick: false });
  assert.equal(before.kind, "card");
  withdrawProfile(id("chihiro"));
  const after = getIntroState(u("saku"), { kick: false });
  assert.notEqual(after.kind, "card");
  if (before.kind === "card") assert.equal(decide(id("saku"), before.card.matchId, "yes").kind, "gone");
  assert.equal(explainCandidate(u("saku"), u("chihiro")), "withdrawn");
});

test("editing the profile or pausing invalidates; skip is private and ends the match", async () => {
  const s = getIntroState(u("saku"), { kick: false });
  assert.equal(s.kind, "card");
  if (s.kind !== "card") return;
  decide(id("chihiro"), s.card.matchId, "yes");
  saveDraft(id("saku"), [
    { kind: "topic", text: "パン屋で働いていた時期があります。" },
    { kind: "topic", text: "最近は陶芸を習い始めました。" },
  ]);
  approveDraft(id("saku"));
  assert.equal(one<{ status: string }>("SELECT status FROM matches WHERE id = ?", s.card.matchId)!.status, "invalidated");
  assert.equal(decide(id("chihiro"), s.card.matchId, "yes").kind, "gone");

  // 新しいバージョンで再発見 → 見送り
  assert.equal(await runDiscovery(id("saku")), "matched");
  const s2 = getIntroState(u("saku"), { kick: false });
  assert.equal(s2.kind, "card");
  if (s2.kind !== "card") return;
  assert.equal(decide(id("saku"), s2.card.matchId, "skip").kind, "skipped");
  assert.equal(explainCandidate(u("saku"), u("chihiro")), "already");

  setDiscovery(id("chihiro"), false);
  assert.equal(getIntroState(u("chihiro"), { kick: false }).kind, "paused");
});

test("concurrent discovery for both sides yields exactly one live pair", async () => {
  approveDraft(id("aoi"));
  approveDraft(id("ren"));
  const results = await Promise.all([runDiscovery(id("aoi")), runDiscovery(id("ren")), runDiscovery(id("aoi"))]);
  assert.ok(results.includes("matched"));
  const live = all("SELECT * FROM matches WHERE status = 'pending' AND (user_low = ? OR user_high = ?)", id("aoi"), id("aoi"));
  assert.equal(live.length, 1);
});

test("AI may decline (no basis) → no recommendation; invalid output → unavailable", async () => {
  const demo = new DemoModelService();
  setModelServiceForTests({
    name: "test:no-basis",
    turn: (i) => demo.turn(i),
    cards: async () => ({ has_basis: false, for_a: null, for_b: null }),
  });
  approveDraft(id("aoi"));
  approveDraft(id("ren"));
  assert.equal(await runDiscovery(id("ren")), "empty");
  assert.equal(one<{ status: string }>("SELECT status FROM matches WHERE user_low IN (?, ?) AND user_high IN (?, ?)", id("aoi"), id("ren"), id("aoi"), id("ren"))!.status, "no_basis");

  setModelServiceForTests({
    name: "test:invalid",
    turn: async () => ({ messages: [{ text: "根拠のない話", cites: ["B9"] }] }),
    cards: async () => ({}),
  });
  saveDraft(id("ren"), [
    { kind: "topic", text: "最近、自転車で通勤を始めました。" },
    { kind: "topic", text: "引っ越し先を探しています。" },
  ]);
  approveDraft(id("ren"));
  // 同じ入力で毎回失敗する出力は、その組み合わせを記録して次へ（同じ相手で課金し続けない）
  assert.equal(await runDiscovery(id("ren")), "empty");
  assert.ok(one("SELECT 1 FROM matches WHERE end_reason = 'model_invalid_output'"));
  assert.equal(explainCandidate(u("ren"), u("aoi")), "already");

  // 通信系のエラーは「AI が休んでいます」
  saveDraft(id("ren"), [
    { kind: "topic", text: "最近、自転車で通勤を始めました。" },
    { kind: "topic", text: "引っ越し先をまだ探しています。" },
  ]);
  approveDraft(id("ren"));
  setModelServiceForTests({
    name: "test:down",
    turn: async () => { throw new ModelUnavailableError("rate_limited"); },
    cards: async () => ({}),
  });
  assert.equal(await runDiscovery(id("ren")), "unavailable");
  assert.equal(getIntroState(u("ren"), { kick: false }).kind, "unavailable");
});

test("a pair that was skipped is never re-introduced, even by an in-flight run", async () => {
  approveDraft(id("aoi"));
  approveDraft(id("ren"));
  assert.equal(await runDiscovery(id("ren")), "matched");
  const s = getIntroState(u("aoi"), { kick: false });
  if (s.kind !== "card") throw new Error("expected card");
  decide(id("aoi"), s.card.matchId, "skip");
  const live = () => all("SELECT 1 FROM matches WHERE status = 'pending' AND user_low IN (?, ?) AND user_high IN (?, ?)", id("aoi"), id("ren"), id("aoi"), id("ren")).length;
  await runDiscovery(id("aoi"));
  await runDiscovery(id("ren"));
  assert.equal(live(), 0);
});

test("re-approving unchanged content does not create a new version or reset matches", () => {
  const s = getIntroState(u("saku"), { kick: false });
  const before = u("saku").currentVersionId;
  saveDraft(id("saku"), DEMO_SAKU);
  approveDraft(id("saku"));
  assert.equal(u("saku").currentVersionId, before);
  assert.equal(getIntroState(u("saku"), { kick: false }).kind, s.kind);
});

test("model excerpts that point at unshared or foreign items are rejected", async () => {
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
  approveDraft(id("aoi"));
  approveDraft(id("ren"));
  assert.equal(await runDiscovery(id("ren")), "empty");
  assert.equal(all("SELECT * FROM match_sides s JOIN matches m ON m.id = s.match_id WHERE m.status = 'pending' AND s.user_id IN (?, ?)", id("aoi"), id("ren")).length, 0);
});
