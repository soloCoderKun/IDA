import { all, batch, isConstraintError, newId, now, one, run, sql, type Stmt } from "./db.ts";
import { checkHardConditions, similarity } from "./conditions.ts";
import { isEligible, loadPoolContext, orderPair } from "./discovery.ts";
import { getUser, type User } from "./users.ts";
import { logEvent } from "./log.ts";

// 問いの交換（Question exchange）
//
// 一人ひとつ、本当に誰かに聞いてみたい問いを出す。IDA は硬い条件の合う人の中から、
// 話題が問いに近い最大 3 人に届ける。答えは問いを出した本人にだけ見える。
// 答えた人が「この話の続きを本人と話してもいい」を選んでいれば、問いを出した人が
// 「話してみる」を押した時点で、双方の同意がそろったとして会話がひらく。最初のひとことは本人が送る。
//
// 誰に届けるか・誰が会話できるかはプログラムが決める（モデルは使わない）。

export const QUESTION_MAX_LEN = 80;
export const ANSWER_MAX_LEN = 300;

/** 長さの上限は「全角 1 字 = 1、半角 1 字 = 0.5」で数える（英語なら 2 倍の文字数まで書ける） */
export function weightedLength(text: string): number {
  let w = 0;
  for (const ch of text) w += ch.charCodeAt(0) > 0x2e7f ? 1 : 0.5;
  return w;
}
export const DELIVER_TO = 3;
export const QUESTION_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 新しい問いは 7 日に 1 つ

export type PostError = "noProfile" | "empty" | "tooLong" | "notQuestion" | "unsafe" | "alreadyOpen" | "cooldown";

const CONTACT = /https?:|www\.|[@＠][\w.]{2,}|\d{6,}|line\s*id|ライン|インスタ|instagram|twitter|discord|電話番号|メアド|メールアドレス/i;

export function validateQuestion(raw: string): { text: string; error: PostError | null } {
  // NFKC は全角「？」を半角にするので、日本語の文末として全角に戻す
  const text = raw.normalize("NFKC").replace(/\s+/g, " ").trim().replace(/\?$/, "？");
  if (!text) return { text, error: "empty" };
  if (weightedLength(text) > QUESTION_MAX_LEN) return { text, error: "tooLong" };
  if (!/[?？]$/.test(text)) return { text, error: "notQuestion" };
  if (CONTACT.test(text)) return { text, error: "unsafe" };
  return { text, error: null };
}

export interface MyQuestion {
  id: string;
  text: string;
  createdAt: number;
  deliveredCount: number;
  answers: { userId: string; nickname: string; isFictional: boolean; answer: string; openToTalk: boolean; isDemoAuto: boolean; roomId: string | null }[];
  pendingCount: number;
}

export interface Inbox {
  questionId: string;
  text: string;
  askerNickname: string;
  askerIsFictional: boolean;
  status: "pending" | "answered" | "passed";
  answer: string | null;
}

/** 届け先を選ぶ：同じ招待グループ・双方の硬い条件・まだ組んでいない相手・話題が問いに近い順 */
async function pickRecipients(asker: User, text: string, exclude: Set<string>, limit: number): Promise<User[]> {
  const ctx = await loadPoolContext(asker.poolId);
  return ctx.users
    .filter((o) => o.id !== asker.id && !exclude.has(o.id) && isEligible(o) && checkHardConditions(asker, o).ok)
    .filter((o) => {
      // 見送り済み・会話中の相手には届けない
      const [low, high] = orderPair(asker.id, o.id);
      return !ctx.pairs.some((p) => p.low === low && p.high === high && (p.status === "declined" || p.status === "mutual"));
    })
    .map((o) => ({ o, score: Math.max(0, ...(ctx.topics.get(o.id) ?? []).map((t) => similarity(text, t))) }))
    .sort((a, b) => b.score - a.score || (a.o.id < b.o.id ? -1 : 1))
    .slice(0, limit)
    .map((x) => x.o);
}

/** デモ専用：架空の人物（主人公以外）は、明示された固定の回答をすぐ返す */
const DEMO_AUTO_ANSWERS: Record<string, string> = {
  ken: "いい問いですね。山小屋で働いていると、こういうことをゆっくり考える時間があります。わたしの場合は、二つの場所を行き来するうちに答えが変わってきました。",
  misaki: "考えてみました。最近始めた銭湯めぐりの帰り道に、こういうことを考えることが多いです。答えはまだ途中ですが、よければ続きを話しましょう。",
  saku: "朝4時に起きていた頃なら、すぐ答えられた気がします。いまは少し違っていて、その違いの話ならできそうです。",
  chihiro: "ちょうど仕事を辞めて製菓学校に通い始めたところなので、他人事ではない問いでした。思い切った側の話なら、いくらでも。",
  minato: "七回引っ越した経験から言うと、答えは毎回少しずつ違いました。どの街の話から聞きたいですか。",
};
const DEMO_AUTO_SKIP = new Set(["aoi", "ren"]); // 2 画面デモの主人公は本人が答える

function deliveryStmts(questionId: string, recipients: User[], demo: boolean): Stmt[] {
  return recipients.map((r) => {
    const auto = demo && r.isFictional && r.demoKey && !DEMO_AUTO_SKIP.has(r.demoKey) ? DEMO_AUTO_ANSWERS[r.demoKey] : undefined;
    return auto
      ? sql(
          `INSERT OR IGNORE INTO question_deliveries (question_id, user_id, status, answer, open_to_talk, is_demo_auto, answered_at, delivered_at)
           VALUES (?, ?, 'answered', ?, 1, 1, ?, ?)`,
          questionId,
          r.id,
          auto,
          now(),
          now(),
        )
      : sql("INSERT OR IGNORE INTO question_deliveries (question_id, user_id, delivered_at) VALUES (?, ?, ?)", questionId, r.id, now());
  });
}

const demoOn = () => process.env.IDA_DEMO_MODE !== "off";

export async function postQuestion(userId: string, raw: string): Promise<{ id: string } | { error: PostError }> {
  const asker = await getUser(userId);
  if (!asker?.currentVersionId || !asker.discoveryEnabled) return { error: "noProfile" };
  const { text, error } = validateQuestion(raw);
  if (error) return { error };
  if (await one("SELECT 1 FROM questions WHERE user_id = ? AND status = 'open'", userId)) return { error: "alreadyOpen" };
  const last = await one<{ t: number | null }>("SELECT MAX(created_at) AS t FROM questions WHERE user_id = ?", userId);
  if (last?.t && now() - last.t < QUESTION_COOLDOWN_MS) return { error: "cooldown" };

  const id = newId("q");
  const recipients = await pickRecipients(asker, text, new Set(), DELIVER_TO);
  try {
    await batch([
      sql(
        "INSERT INTO questions (id, user_id, version_id, text, status, created_at) VALUES (?, ?, ?, ?, 'open', ?)",
        id,
        userId,
        asker.currentVersionId,
        text,
        now(),
      ),
      ...deliveryStmts(id, recipients, demoOn()),
    ]);
  } catch (e) {
    if (isConstraintError(e)) return { error: "alreadyOpen" }; // 二重送信
    throw e;
  }
  logEvent("question.posted", { question: id, delivered: recipients.length });
  return { id };
}

export async function closeQuestion(userId: string) {
  await run("UPDATE questions SET status = 'closed', closed_at = ? WHERE user_id = ? AND status = 'open'", now(), userId);
}

/**
 * 後から紹介を有効にした人にも、条件が合えば公開中の問いを届ける（1 つの問いにつき最大 3 人まで）。
 * 話題を承認したとき・問いのページを開いたときに呼ぶ。
 */
export async function topUpDeliveries(userId: string) {
  const me = await getUser(userId);
  if (!me || !isEligible(me)) return;
  const open = await all<{ id: string; user_id: string; text: string; n: number }>(
    `SELECT q.id, q.user_id, q.text, (SELECT COUNT(*) FROM question_deliveries d WHERE d.question_id = q.id) AS n
     FROM questions q JOIN users u ON u.id = q.user_id
     WHERE q.status = 'open' AND u.pool_id = ? AND q.user_id != ?
       AND NOT EXISTS (SELECT 1 FROM question_deliveries d WHERE d.question_id = q.id AND d.user_id = ?)`,
    me.poolId,
    userId,
    userId,
  );
  const stmts: Stmt[] = [];
  for (const q of open) {
    if (q.n >= DELIVER_TO) continue;
    const asker = await getUser(q.user_id);
    if (!asker || !isEligible(asker)) continue;
    const picked = await pickRecipients(asker, q.text, new Set(), 50);
    if (picked.some((p) => p.id === userId)) stmts.push(...deliveryStmts(q.id, [me], demoOn()));
  }
  if (stmts.length) await batch(stmts);
}

export async function getMyQuestion(userId: string): Promise<MyQuestion | null> {
  const q = await one<{ id: string; text: string; created_at: number }>(
    "SELECT id, text, created_at FROM questions WHERE user_id = ? AND status = 'open'",
    userId,
  );
  if (!q) return null;
  const rows = await all<{
    user_id: string;
    nickname: string;
    is_fictional: number;
    status: string;
    answer: string | null;
    open_to_talk: number;
    is_demo_auto: number;
    room_id: string | null;
  }>(
    `SELECT d.user_id, u.nickname, u.is_fictional, d.status, d.answer, d.open_to_talk, d.is_demo_auto, d.room_id
     FROM question_deliveries d JOIN users u ON u.id = d.user_id
     WHERE d.question_id = ? AND u.current_version_id IS NOT NULL ORDER BY d.answered_at`,
    q.id,
  );
  return {
    id: q.id,
    text: q.text,
    createdAt: q.created_at,
    deliveredCount: rows.length,
    pendingCount: rows.filter((r) => r.status === "pending").length,
    answers: rows
      .filter((r) => r.status === "answered")
      .map((r) => ({
        userId: r.user_id,
        nickname: r.nickname,
        isFictional: r.is_fictional === 1,
        answer: r.answer ?? "",
        openToTalk: r.open_to_talk === 1,
        isDemoAuto: r.is_demo_auto === 1,
        roomId: r.room_id,
      })),
  };
}

export async function getInbox(userId: string): Promise<Inbox[]> {
  const rows = await all<{ question_id: string; text: string; nickname: string; is_fictional: number; status: Inbox["status"]; answer: string | null }>(
    `SELECT d.question_id, q.text, u.nickname, u.is_fictional, d.status, d.answer
     FROM question_deliveries d JOIN questions q ON q.id = d.question_id JOIN users u ON u.id = q.user_id
     WHERE d.user_id = ? AND q.status = 'open' AND u.discovery_enabled = 1 AND u.current_version_id IS NOT NULL
     ORDER BY d.delivered_at DESC LIMIT 10`,
    userId,
  );
  return rows.map((r) => ({
    questionId: r.question_id,
    text: r.text,
    askerNickname: r.nickname,
    askerIsFictional: r.is_fictional === 1,
    status: r.status,
    answer: r.answer,
  }));
}

export type AnswerError = "notFound" | "empty" | "tooLong" | "unsafe" | "closed";

/** 届いた人だけが答えられる。答えは問いを出した人にだけ見える */
export async function answerQuestion(userId: string, questionId: string, raw: string, openToTalk: boolean): Promise<true | AnswerError> {
  const text = raw.replace(/\r\n/g, "\n").trim();
  if (!text) return "empty";
  if (weightedLength(text) > ANSWER_MAX_LEN) return "tooLong";
  if (CONTACT.test(text.normalize("NFKC"))) return "unsafe";
  const r = await run(
    `UPDATE question_deliveries SET status = 'answered', answer = ?, open_to_talk = ?, answered_at = ?
     WHERE question_id = ? AND user_id = ? AND status = 'pending'
       AND EXISTS (SELECT 1 FROM questions WHERE id = ? AND status = 'open')`,
    text,
    openToTalk ? 1 : 0,
    now(),
    questionId,
    userId,
    questionId,
  );
  if (r.changes) {
    logEvent("question.answered", { question: questionId, open: openToTalk });
    return true;
  }
  const exists = await one("SELECT 1 FROM question_deliveries WHERE question_id = ? AND user_id = ?", questionId, userId);
  return exists ? "closed" : "notFound";
}

export async function passQuestion(userId: string, questionId: string) {
  await run("UPDATE question_deliveries SET status = 'passed' WHERE question_id = ? AND user_id = ? AND status = 'pending'", questionId, userId);
}

export type TalkResult = { kind: "opened"; roomId: string } | { kind: "notAllowed" } | { kind: "unavailable" };

/**
 * 問いを出した人が「話してみる」を押す。答えた人がすでに同意（open_to_talk）しているので、ここで双方の同意がそろう。
 * 前提はすべて SQL の条件に入れ、1 つの原子的なバッチで「成立した配対 → 部屋 → 参加者 → 届けの記録」を作る。
 * すでに二人の部屋があれば、その部屋に案内する（重複して作らない）。
 */
export async function talkFromAnswer(askerId: string, questionId: string, answererId: string): Promise<TalkResult> {
  const d = await one<{ room_id: string | null; open_to_talk: number; status: string; owner: string; text: string }>(
    `SELECT d.room_id, d.open_to_talk, d.status, q.user_id AS owner, q.text FROM question_deliveries d
     JOIN questions q ON q.id = d.question_id WHERE d.question_id = ? AND d.user_id = ?`,
    questionId,
    answererId,
  );
  if (!d || d.owner !== askerId || d.status !== "answered" || !d.open_to_talk) return { kind: "notAllowed" };
  if (d.room_id) return { kind: "opened", roomId: d.room_id };

  const [low, high] = orderPair(askerId, answererId);
  const existing = await one<{ id: string; closed_at: number | null }>(
    "SELECT r.id, r.closed_at FROM rooms r JOIN matches m ON m.id = r.match_id WHERE m.user_low = ? AND m.user_high = ? AND m.status = 'mutual'",
    low,
    high,
  );
  // どちらかが「会話を終える」を選んだ二人を、問いで再びつなぎ直さない
  if (existing?.closed_at) return { kind: "unavailable" };
  if (existing) {
    await run("UPDATE question_deliveries SET room_id = ? WHERE question_id = ? AND user_id = ? AND room_id IS NULL", existing.id, questionId, answererId);
    return { kind: "opened", roomId: existing.id };
  }

  const asker = await getUser(askerId);
  const answerer = await getUser(answererId);
  if (!asker || !answerer || !isEligible(asker) || !isEligible(answerer)) return { kind: "unavailable" };
  const hard = checkHardConditions(asker, answerer);
  if (!hard.ok) return { kind: "unavailable" };

  const [A, B] = low === asker.id ? [asker, answerer] : [answerer, asker];
  const matchId = newId("m");
  const roomId = newId("r");
  const exists = "EXISTS (SELECT 1 FROM matches WHERE id = ?)";
  // 会話の最初の手がかり（AI ではなく、問いと答えから）
  const openerForAsker = `${answerer.nickname}さんの答えを読んで、もう少し聞いてみたくなったことは？`;
  const openerForAnswerer = `「${d.text}」という問いを、どうして聞いてみたくなったのか尋ねてみては？`;
  // 前提（双方が有効・答えた人が同意済み・問いの持ち主・見送り/成立済みでない）を 1 つの条件にまとめ、
  // 「同じ二人の保留中の AI 紹介を終える」→「成立した配対を作る」の両方に同じ条件をかける（部分ユニーク索引と衝突させない）
  const guard = `(SELECT current_version_id FROM users WHERE id = ? AND discovery_enabled = 1) = ?
           AND (SELECT current_version_id FROM users WHERE id = ? AND discovery_enabled = 1) = ?
           AND EXISTS (SELECT 1 FROM question_deliveries d JOIN questions q ON q.id = d.question_id
                       WHERE d.question_id = ? AND d.user_id = ? AND d.status = 'answered' AND d.open_to_talk = 1 AND q.user_id = ? AND q.status = 'open')
           AND NOT EXISTS (SELECT 1 FROM matches WHERE user_low = ? AND user_high = ? AND status IN ('mutual','declined'))`;
  const gp = [A.id, A.currentVersionId, B.id, B.currentVersionId, questionId, answererId, askerId, low, high];
  try {
    await batch([
      sql(
        `UPDATE matches SET status = 'invalidated', end_reason = 'opened_by_question', updated_at = ?
         WHERE user_low = ? AND user_high = ? AND status = 'pending' AND ${guard}`,
        now(),
        low,
        high,
        ...gp,
      ),
      sql(
        `INSERT INTO matches (id, user_low, user_high, version_low, version_high, intent, status, end_reason, provider, created_at, updated_at)
         SELECT ?, ?, ?, ?, ?, ?, 'mutual', 'question_exchange', 'question', ?, ? WHERE ${guard}`,
        matchId,
        A.id,
        B.id,
        A.currentVersionId,
        B.currentVersionId,
        hard.intent,
        now(),
        now(),
        ...gp,
      ),
      sql(`INSERT OR IGNORE INTO rooms (id, match_id, created_at, origin) SELECT ?, ?, ?, 'question' WHERE ${exists}`, roomId, matchId, now(), matchId),
      sql(`INSERT OR IGNORE INTO room_members (room_id, user_id, opener) SELECT ?, ?, ? WHERE ${exists}`, roomId, askerId, openerForAsker, matchId),
      sql(`INSERT OR IGNORE INTO room_members (room_id, user_id, opener) SELECT ?, ?, ? WHERE ${exists}`, roomId, answererId, openerForAnswerer, matchId),
      sql(
        `UPDATE question_deliveries SET room_id = ? WHERE question_id = ? AND user_id = ? AND room_id IS NULL AND ${exists}`,
        roomId,
        questionId,
        answererId,
        matchId,
      ),
    ]);
  } catch (e) {
    if (!isConstraintError(e)) throw e;
  }
  const after = await one<{ room_id: string | null }>("SELECT room_id FROM question_deliveries WHERE question_id = ? AND user_id = ?", questionId, answererId);
  if (after?.room_id) {
    logEvent("question.talk_opened", { question: questionId, room: after.room_id });
    return { kind: "opened", roomId: after.room_id };
  }
  return { kind: "unavailable" };
}
