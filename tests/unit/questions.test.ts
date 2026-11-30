import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { setDb, one, all } from "../../src/lib/db.ts";
import { openNodeDb } from "../../src/lib/db-node.ts";
import { resetDemo, demoUserId } from "../../src/lib/seed.ts";
import { approveDraft, setDiscovery, withdrawProfile } from "../../src/lib/profile.ts";
import { runDiscovery } from "../../src/lib/discovery.ts";
import { getIntroState, decide } from "../../src/lib/matches.ts";
import { getUser } from "../../src/lib/users.ts";
import { getRoomFor, listMessages, sendMessage } from "../../src/lib/rooms.ts";
import {
  postQuestion, getMyQuestion, getInbox, answerQuestion, passQuestion, talkFromAnswer, topUpDeliveries, closeQuestion, validateQuestion,
} from "../../src/lib/questions.ts";

process.env.IDA_LOG = "off";
const ids: Record<string, string> = {};
const id = (k: string) => ids[k];

beforeEach(async () => {
  setDb(openNodeDb(":memory:"));
  await resetDemo();
  for (const k of ["aoi", "ren", "ken", "misaki", "saku", "chihiro", "minato"]) ids[k] = (await demoUserId(k))!;
});

test("questions must be short, end with a question mark and contain no contact info", () => {
  assert.equal(validateQuestion("住む場所を決めた理由は？").error, null);
  assert.equal(validateQuestion("住む場所を決めた理由").error, "notQuestion");
  assert.equal(validateQuestion("あ".repeat(80) + "？").error, "tooLong");
  // 半角は 0.5 字として数える（英語の問いは日本語の約 2 倍の文字数まで）
  assert.equal(validateQuestion("x".repeat(150) + "?").error, null);
  assert.equal(validateQuestion("x".repeat(160) + "?").error, "tooLong");
  assert.equal(validateQuestion("LINE ID を教えてくれますか？").error, "unsafe");
});

test("full exchange between two humans: ask → delivered under hard conditions → answer → talk → one room", async () => {
  await approveDraft(id("aoi"));
  await approveDraft(id("ren"));
  // 葵の問いは、硬い条件の合う人（ここでは蓮だけ）に届く
  const posted = await postQuestion(id("aoi"), "住む場所を決めた理由は、何でしたか？");
  assert.ok("id" in posted);
  const mine = (await getMyQuestion(id("aoi")))!;
  assert.equal(mine.deliveredCount, 1);
  assert.equal((await getInbox(id("ken"))).length, 0); // 年齢条件外
  const inbox = await getInbox(id("ren"));
  assert.equal(inbox.length >= 1, true);
  const q = inbox.find((i) => i.askerNickname === "葵")!;

  assert.equal(await answerQuestion(id("ken"), q.questionId, "割り込み", true), "notFound"); // 届いていない人は答えられない
  assert.equal(await answerQuestion(id("ren"), q.questionId, "一度離れてみたら、戻りたい理由が見えました。", true), true);
  assert.equal(await answerQuestion(id("ren"), q.questionId, "二回目", true), "closed"); // 二重回答しない

  // 答えは問いを出した本人にだけ見える。第三者は会話をひらけない
  const withAnswer = (await getMyQuestion(id("aoi")))!;
  assert.equal(withAnswer.answers.length, 1);
  assert.equal((await talkFromAnswer(id("ken"), q.questionId, id("ren"))).kind, "notAllowed");

  const [t1, t2] = await Promise.all([talkFromAnswer(id("aoi"), q.questionId, id("ren")), talkFromAnswer(id("aoi"), q.questionId, id("ren"))]);
  if (t1.kind !== "opened" || t2.kind !== "opened") throw new Error("expected opened");
  assert.equal(t1.roomId, t2.roomId);
  assert.equal((await one<{ n: number }>("SELECT COUNT(*) n FROM rooms"))!.n, 1);
  const room = (await getRoomFor(id("ren"), t1.roomId))!;
  assert.equal(room.origin, "question");
  assert.equal((await listMessages(id("ken"), t1.roomId)), undefined);
  assert.equal((await sendMessage(id("aoi"), t1.roomId, "答えてくれてありがとう。", "client-q001")).kind, "ok");
  // 二人の間の AI 紹介（保留中）は、問いからの成立で役目を終える
  assert.equal((await getIntroState((await getUser(id("aoi")))!, { kick: false })).kind !== "card", true);
});

test("an answer without consent to talk never opens a room", async () => {
  await approveDraft(id("aoi"));
  await approveDraft(id("ren"));
  const posted = await postQuestion(id("aoi"), "最近、迷っていることはありますか？");
  if (!("id" in posted)) throw new Error("post failed");
  assert.equal(await answerQuestion(id("ren"), posted.id, "あります。", false), true);
  assert.equal((await talkFromAnswer(id("aoi"), posted.id, id("ren"))).kind, "notAllowed");
});

test("one open question per person, a weekly cooldown, and passing works", async () => {
  await approveDraft(id("aoi"));
  await approveDraft(id("ren"));
  const p1 = await postQuestion(id("aoi"), "一つ目の問いですか？");
  assert.ok("id" in p1);
  assert.deepEqual(await postQuestion(id("aoi"), "二つ目の問いですか？"), { error: "alreadyOpen" });
  await closeQuestion(id("aoi"));
  assert.deepEqual(await postQuestion(id("aoi"), "三つ目の問いですか？"), { error: "cooldown" });
  if (!("id" in p1)) return;
  await passQuestion(id("ren"), p1.id);
  assert.equal((await getInbox(id("ren"))).some((i) => i.questionId === p1.id), false); // 閉じた問いは表示しない
});

test("fictional members' questions reach newly approved members; demo auto-answers are labelled", async () => {
  await approveDraft(id("ren"));
  await topUpDeliveries(id("ren"));
  const inbox = await getInbox(id("ren"));
  assert.ok(inbox.some((i) => i.askerNickname === "千尋" && i.askerIsFictional));
  assert.ok(!inbox.some((i) => i.askerNickname === "美咲")); // 友人のみ × 恋愛のみ：意図が重ならない

  // 架空の人物は、届いた問いに「デモ用の自動回答」で答える
  await withdrawProfile(id("saku")); // 朔の保留中の紹介を外す（千尋を空ける）
  await setDiscovery(id("chihiro"), true);
  const { joinWithInvite } = await import("../../src/lib/account.ts");
  const j = await joinWithInvite({ invite: "IDA-DEMO-2026", nickname: "テスト", age: 30, adult: true, intents: ["friend"], gender: null, seeking: [], ageMin: 20, ageMax: 50, terms: true });
  if (!("userId" in j)) throw new Error("join failed");
  const { saveDraft } = await import("../../src/lib/profile.ts");
  await saveDraft(j.userId, [{ kind: "topic", text: "最近、地方移住について調べています。" }, { kind: "topic", text: "銭湯めぐりが好きです。" }]);
  await approveDraft(j.userId);
  const posted = await postQuestion(j.userId, "地方で暮らすなら、何を大事にしますか？");
  if (!("id" in posted)) throw new Error("post failed");
  const mine = (await getMyQuestion(j.userId))!;
  assert.ok(mine.answers.length >= 1);
  assert.ok(mine.answers.every((a) => a.isDemoAuto && a.isFictional));
  const talk = await talkFromAnswer(j.userId, posted.id, mine.answers[0].userId);
  assert.equal(talk.kind, "opened");
});

test("withdrawing closes your question and hides your unused answers", async () => {
  await approveDraft(id("aoi"));
  await approveDraft(id("ren"));
  const posted = await postQuestion(id("aoi"), "最近うれしかったことは？");
  if (!("id" in posted)) throw new Error("post failed");
  await answerQuestion(id("ren"), posted.id, "朝の散歩です。", true);
  await withdrawProfile(id("ren"));
  assert.equal((await getMyQuestion(id("aoi")))!.answers.length, 0);
  assert.equal((await talkFromAnswer(id("aoi"), posted.id, id("ren"))).kind, "notAllowed");
  await withdrawProfile(id("aoi"));
  assert.equal(await getMyQuestion(id("aoi")), null);
  assert.equal((await all("SELECT 1 FROM questions WHERE user_id = ? AND status = 'open'", id("aoi"))).length, 0);
});

void runDiscovery; void decide;
