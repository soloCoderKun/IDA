import { all, newId, now, one, run, tx } from "./db.ts";
import { checkHardConditions, similarity } from "./conditions.ts";
import { getCurrentItems } from "./profile.ts";
import { getUser, listPoolUsers, type User } from "./users.ts";
import { getModelService, ModelUnavailableError } from "./ai/index.ts";
import { runPrechat } from "./ai/prechat.ts";
import { logEvent } from "./log.ts";

// 自動発見：
// 1. 推薦を有効にしているメンバーだけを対象に、双方の硬い条件をプログラムで判定
// 2. 話題の近さで試す順番を決める（似た経験・補い合う経験は AI の下見で判断）
// 3. 下見の会話 → 構造検証 → トランザクション内で再検証して 1 件だけ確定

export const MAX_ATTEMPTS_PER_RUN = 3;
const LOCK_STALE_MS = 10 * 60 * 1000;
// 同じ入力では毎回失敗しそうな出力エラー（この組み合わせは記録して次の候補へ）
const CONTENT_ERRORS = new Set(["invalid_output", "refusal", "max_tokens"]);

export type Exclusion =
  | "self"
  | "noProfile"
  | "paused"
  | "withdrawn"
  | "intent"
  | "age"
  | "gender"
  | "pool"
  | "busy"
  | "already";

export function isEligible(u: User) {
  return !!u.currentVersionId && u.discoveryEnabled;
}

export function hasLiveMatch(userId: string): boolean {
  return !!one(
    "SELECT 1 FROM matches WHERE status = 'pending' AND (user_low = ? OR user_high = ?) LIMIT 1",
    userId,
    userId,
  );
}

export const orderPair = (x: string, y: string): [string, string] => (x < y ? [x, y] : [y, x]);

/** この 2 人をもう一度組み合わせてよいか（過去の配対の結果を参照） */
export function pairBlocked(a: User, b: User): boolean {
  const [low, high] = orderPair(a.id, b.id);
  const rows = all<{ status: string; version_low: string; version_high: string }>(
    "SELECT status, version_low, version_high FROM matches WHERE user_low = ? AND user_high = ?",
    low,
    high,
  );
  const [vLow, vHigh] = low === a.id ? [a.currentVersionId, b.currentVersionId] : [b.currentVersionId, a.currentVersionId];
  return rows.some((r) => {
    if (r.status === "pending" || r.status === "mutual" || r.status === "declined") return true;
    // 根拠不足・失効は、どちらかが内容を更新したら再挑戦できる
    return r.version_low === vLow && r.version_high === vHigh;
  });
}

export function explainCandidate(viewer: User, other: User): Exclusion | null {
  if (viewer.id === other.id) return "self";
  if (!other.currentVersionId) {
    const withdrawn = one("SELECT 1 FROM profile_versions WHERE user_id = ? AND status = 'withdrawn'", other.id);
    return withdrawn ? "withdrawn" : "noProfile";
  }
  if (!other.discoveryEnabled) return "paused";
  const hard = checkHardConditions(viewer, other);
  if (!hard.ok) return hard.reason;
  if (pairBlocked(viewer, other)) return "already";
  if (hasLiveMatch(other.id)) return "busy";
  return null;
}

function topicText(userId: string) {
  return getCurrentItems(userId)
    .filter((i) => i.kind === "topic")
    .map((i) => i.text);
}

/** 試す順に並べた候補 */
export function rankCandidates(viewer: User): User[] {
  const mine = topicText(viewer.id);
  return listPoolUsers(viewer.poolId)
    .filter((o) => explainCandidate(viewer, o) === null)
    .map((o) => {
      const theirs = topicText(o.id);
      let score = 0;
      for (const m of mine) score += Math.max(0, ...theirs.map((t) => similarity(m, t)));
      return { o, score };
    })
    .sort((x, y) => y.score - x.score || (x.o.id < y.o.id ? -1 : 1))
    .map((x) => x.o);
}

let lockSeq = 0;

/** 取得できたらロックのトークン（acquired_at）を返す */
function acquireLock(userId: string): number | null {
  return tx(() => {
    const row = one<{ acquired_at: number }>("SELECT acquired_at FROM discovery_locks WHERE user_id = ?", userId);
    if (row && now() - row.acquired_at < LOCK_STALE_MS) return null;
    // 同じミリ秒でも衝突しないよう、小数部で区別する
    const token = now() + (++lockSeq % 1000) / 1000;
    run(
      "INSERT INTO discovery_locks (user_id, acquired_at) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET acquired_at = excluded.acquired_at",
      userId,
      token,
    );
    return token;
  });
}

function ownsLock(userId: string, token: number) {
  return !!one("SELECT 1 FROM discovery_locks WHERE user_id = ? AND acquired_at = ?", userId, token);
}

export function isSearching(userId: string): boolean {
  const row = one<{ acquired_at: number }>("SELECT acquired_at FROM discovery_locks WHERE user_id = ?", userId);
  return !!row && now() - row.acquired_at < LOCK_STALE_MS;
}

export type DiscoveryOutcome = "matched" | "empty" | "unavailable" | "skipped" | "locked";

export async function runDiscovery(userId: string): Promise<DiscoveryOutcome> {
  const token = acquireLock(userId);
  if (token === null) return "locked";
  let outcome: DiscoveryOutcome = "empty";
  try {
    const initial = getUser(userId);
    if (!initial || !isEligible(initial) || hasLiveMatch(initial.id)) {
      outcome = "skipped";
      return outcome;
    }
    const service = getModelService();
    const candidates = rankCandidates(initial).slice(0, MAX_ATTEMPTS_PER_RUN);
    for (const listed of candidates) {
      // モデル呼び出しの間に状況が変わりうるので、毎回読み直してから相手の資料を送る
      const viewer = getUser(userId);
      const cand = getUser(listed.id);
      if (!viewer || !isEligible(viewer) || hasLiveMatch(viewer.id)) {
        outcome = "skipped";
        break;
      }
      if (!cand || explainCandidate(viewer, cand) !== null) continue;
      const [lowId] = orderPair(viewer.id, cand.id);
      const A = lowId === viewer.id ? viewer : cand;
      const B = lowId === viewer.id ? cand : viewer;
      const aItems = getCurrentItems(A.id);
      const bItems = getCurrentItems(B.id);
      const vA = A.currentVersionId!;
      const vB = B.currentVersionId!;
      let result;
      try {
        result = await runPrechat(service, { nickname: A.nickname, items: aItems }, { nickname: B.nickname, items: bItems });
      } catch (e) {
        if (e instanceof ModelUnavailableError) {
          logEvent("discovery.model_unavailable", { user: viewer.id, code: e.code, provider: service.name });
          if (CONTENT_ERRORS.has(e.code)) {
            // この組み合わせ（このバージョン同士）は再試行しない
            recordPairFailure(A, B, vA, vB, service.name, `model_${e.code}`);
            continue;
          }
          outcome = "unavailable";
          break;
        }
        throw e;
      }
      const committed = commitMatch(A, B, vA, vB, result, service.name);
      logEvent("discovery.attempt", { user: viewer.id, result: committed });
      if (committed === "pending") {
        outcome = "matched";
        break;
      }
    }
    return outcome;
  } finally {
    // 自分のロックのときだけ結果を書き、解放する（期限切れ後に別の実行が始まっていたら触らない）
    tx(() => {
      if (!ownsLock(userId, token)) return;
      run(
        "UPDATE users SET last_discovery_at = ?, last_discovery_outcome = ? WHERE id = ?",
        now(),
        outcome,
        userId,
      );
      run("DELETE FROM discovery_locks WHERE user_id = ? AND acquired_at = ?", userId, token);
    });
  }
}

function recordPairFailure(A: User, B: User, vA: string, vB: string, provider: string, reason: string) {
  run(
    `INSERT INTO matches (id, user_low, user_high, version_low, version_high, intent, status, end_reason, provider, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 'no_basis', ?, ?, ?, ?)`,
    newId("m"),
    A.id,
    B.id,
    vA,
    vB,
    A.intents[0] ?? "friend",
    reason,
    provider,
    now(),
    now(),
  );
}

type PrechatResult = Awaited<ReturnType<typeof runPrechat>>;

/**
 * モデル呼び出しの後、トランザクションの中で前提を再確認してから確定する。
 * 下見の最中にどちらかが内容を変えた・お休みした・別の紹介が決まった場合は捨てる。
 */
export function commitMatch(
  A: User,
  B: User,
  vA: string,
  vB: string,
  result: PrechatResult,
  provider: string,
): "pending" | "no_basis" | "stale" {
  return tx(() => {
    const a = getUser(A.id);
    const b = getUser(B.id);
    if (!a || !b || !isEligible(a) || !isEligible(b)) return "stale";
    if (a.currentVersionId !== vA || b.currentVersionId !== vB) return "stale";
    const hard = checkHardConditions(a, b);
    if (!hard.ok) return "stale";
    if (pairBlocked(a, b)) return "stale"; // 見送り済み・成立済み・同条件で試行済み
    if (result.kind === "basis" && (hasLiveMatch(a.id) || hasLiveMatch(b.id))) return "stale";

    const matchId = newId("m");
    const status = result.kind === "basis" ? "pending" : "no_basis";
    run(
      `INSERT INTO matches (id, user_low, user_high, version_low, version_high, intent, status, end_reason, provider, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      matchId,
      a.id,
      b.id,
      vA,
      vB,
      hard.intent,
      status,
      status === "no_basis" ? "ai_no_basis" : null,
      provider,
      now(),
      now(),
    );
    // 下見の会話は紹介が成立したときだけ保存する（根拠不足のときは残さない）
    if (result.kind === "basis") result.transcript.forEach((l, seq) => {
      run(
        "INSERT INTO prechat_messages (match_id, seq, round, speaker_user_id, text, cites) VALUES (?, ?, ?, ?, ?, ?)",
        matchId,
        seq,
        l.round,
        l.speaker === "A" ? a.id : b.id,
        l.text,
        JSON.stringify(l.citeItemIds),
      );
    });
    if (result.kind === "basis") {
      const insertSide = (viewer: User, other: User, card: typeof result.forA) => {
        const excerpt = one<{ text: string; user_id: string; version_id: string }>(
          "SELECT text, user_id, version_id FROM profile_items WHERE id = ?",
          card.excerptItemId,
        );
        // 抜粋は必ず相手の「その時点で承認済み」の項目から
        if (!excerpt || excerpt.user_id !== other.id || excerpt.version_id !== other.currentVersionId) {
          throw new Error("excerpt_not_traceable");
        }
        run(
          `INSERT INTO match_sides (match_id, user_id, other_user_id, connection, excerpt_item_id, excerpt_text, opener, reason_item_ids)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          matchId,
          viewer.id,
          other.id,
          card.connection,
          card.excerptItemId,
          excerpt.text,
          card.opener,
          JSON.stringify(card.reasonItemIds),
        );
      };
      insertSide(a, b, result.forA);
      insertSide(b, a, result.forB);
    }
    return status as "pending" | "no_basis";
  });
}
