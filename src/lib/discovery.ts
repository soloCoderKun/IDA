import { all, batch, isConstraintError, newId, now, one, run, sql, type Stmt } from "./db.ts";
import { checkHardConditions, similarity } from "./conditions.ts";
import { getCurrentItems } from "./profile.ts";
import { getUser, listPoolUsers, type User } from "./users.ts";
import { getModelService, ModelUnavailableError } from "./ai/index.ts";
import { runPrechat } from "./ai/prechat.ts";
import { logEvent } from "./log.ts";

// 自動発見：
// 1. 推薦を有効にしているメンバーだけを対象に、双方の硬い条件をプログラムで判定
// 2. 話題の近さで試す順番を決める（似た経験・補い合う経験・聞いてみたい違いは AI の下見で判断）
// 3. 下見の会話 → 構造検証 → 前提を SQL の条件に埋め込んだ 1 つのバッチで確定
//
// 発見処理は EigenFlux の discovery 文書を参考にした独立実装（硬い条件が先、失敗は負例にしない、
// 依存の失敗は明示的な理由として返す）。テストデータはすべて IDA 内にある。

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

export async function hasLiveMatch(userId: string): Promise<boolean> {
  return !!(await one(
    "SELECT 1 FROM matches WHERE status = 'pending' AND (user_low = ? OR user_high = ?) LIMIT 1",
    userId,
    userId,
  ));
}

export const orderPair = (x: string, y: string): [string, string] => (x < y ? [x, y] : [y, x]);

/** この 2 人をもう一度組み合わせてよいか（過去の配対の結果を参照） */
export async function pairBlocked(a: User, b: User): Promise<boolean> {
  const [low, high] = orderPair(a.id, b.id);
  const rows = await all<{ status: string; version_low: string; version_high: string }>(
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

export async function explainCandidate(viewer: User, other: User): Promise<Exclusion | null> {
  if (viewer.id === other.id) return "self";
  if (!other.currentVersionId) {
    const withdrawn = await one("SELECT 1 FROM profile_versions WHERE user_id = ? AND status = 'withdrawn'", other.id);
    return withdrawn ? "withdrawn" : "noProfile";
  }
  if (!other.discoveryEnabled) return "paused";
  const hard = checkHardConditions(viewer, other);
  if (!hard.ok) return hard.reason;
  if (await pairBlocked(viewer, other)) return "already";
  if (await hasLiveMatch(other.id)) return "busy";
  return null;
}

async function topicText(userId: string) {
  return (await getCurrentItems(userId)).filter((i) => i.kind === "topic").map((i) => i.text);
}

/** 試す順に並べた候補 */
export async function rankCandidates(viewer: User): Promise<User[]> {
  const mine = await topicText(viewer.id);
  const scored: { o: User; score: number }[] = [];
  for (const o of await listPoolUsers(viewer.poolId)) {
    if ((await explainCandidate(viewer, o)) !== null) continue;
    const theirs = await topicText(o.id);
    let score = 0;
    for (const m of mine) score += Math.max(0, ...theirs.map((t) => similarity(m, t)));
    scored.push({ o, score });
  }
  return scored.sort((x, y) => y.score - x.score || (x.o.id < y.o.id ? -1 : 1)).map((x) => x.o);
}

/** 期限切れでなければ取得できない。1 文の条件付き UPSERT なので原子的 */
async function acquireLock(userId: string): Promise<string | null> {
  const token = newId("lk");
  const t = now();
  const r = await run(
    `INSERT INTO discovery_locks (user_id, acquired_at, token) VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET acquired_at = excluded.acquired_at, token = excluded.token
     WHERE discovery_locks.acquired_at < ?`,
    userId,
    t,
    token,
    t - LOCK_STALE_MS,
  );
  return r.changes ? token : null;
}

export async function isSearching(userId: string): Promise<boolean> {
  const row = await one<{ acquired_at: number }>("SELECT acquired_at FROM discovery_locks WHERE user_id = ?", userId);
  return !!row && now() - row.acquired_at < LOCK_STALE_MS;
}

export type DiscoveryOutcome = "matched" | "empty" | "unavailable" | "skipped" | "locked";

export async function runDiscovery(userId: string): Promise<DiscoveryOutcome> {
  const token = await acquireLock(userId);
  if (token === null) return "locked";
  let outcome: DiscoveryOutcome = "empty";
  try {
    const initial = await getUser(userId);
    if (!initial || !isEligible(initial) || (await hasLiveMatch(initial.id))) {
      outcome = "skipped";
      return outcome;
    }
    const service = getModelService();
    const candidates = (await rankCandidates(initial)).slice(0, MAX_ATTEMPTS_PER_RUN);
    for (const listed of candidates) {
      // モデル呼び出しの間に状況が変わりうるので、毎回読み直してから相手の資料を送る
      const viewer = await getUser(userId);
      const cand = await getUser(listed.id);
      if (!viewer || !isEligible(viewer) || (await hasLiveMatch(viewer.id))) {
        outcome = "skipped";
        break;
      }
      if (!cand || (await explainCandidate(viewer, cand)) !== null) continue;
      const [lowId] = orderPair(viewer.id, cand.id);
      const A = lowId === viewer.id ? viewer : cand;
      const B = lowId === viewer.id ? cand : viewer;
      const aItems = await getCurrentItems(A.id);
      const bItems = await getCurrentItems(B.id);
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
            await recordPairFailure(A, B, vA, vB, service.name, `model_${e.code}`);
            continue;
          }
          outcome = "unavailable";
          break;
        }
        throw e;
      }
      const committed = await commitMatch(A, B, vA, vB, result, service.name);
      logEvent("discovery.attempt", { user: viewer.id, result: committed });
      if (committed === "pending") {
        outcome = "matched";
        break;
      }
    }
    return outcome;
  } finally {
    // 自分のロックのときだけ結果を書き、解放する（期限切れ後に別の実行が始まっていたら触らない）
    await batch([
      sql(
        `UPDATE users SET last_discovery_at = ?, last_discovery_outcome = ?
         WHERE id = ? AND EXISTS (SELECT 1 FROM discovery_locks WHERE user_id = ? AND token = ?)`,
        now(),
        outcome,
        userId,
        userId,
        token,
      ),
      sql("DELETE FROM discovery_locks WHERE user_id = ? AND token = ?", userId, token),
    ]);
  }
}

async function recordPairFailure(A: User, B: User, vA: string, vB: string, provider: string, reason: string) {
  await run(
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
 * モデル呼び出しの後で確定する。前提（双方が有効・バージョン不変・まだ組まれていない）は
 * INSERT ... SELECT ... WHERE に埋め込み、1 つのバッチで原子的に実行する。
 * 1 人 1 件の保留はトリガー、同じ 2 人の重複は部分ユニークインデックスが保証する。
 */
export async function commitMatch(
  A: User,
  B: User,
  vA: string,
  vB: string,
  result: PrechatResult,
  provider: string,
): Promise<"pending" | "no_basis" | "stale"> {
  const a = await getUser(A.id);
  const b = await getUser(B.id);
  if (!a || !b) return "stale";
  const hard = checkHardConditions(a, b);
  if (!hard.ok) return "stale";

  const matchId = newId("m");
  const status = result.kind === "basis" ? "pending" : "no_basis";
  const guard = `
    (SELECT current_version_id FROM users WHERE id = ? AND discovery_enabled = 1) = ?
    AND (SELECT current_version_id FROM users WHERE id = ? AND discovery_enabled = 1) = ?
    AND NOT EXISTS (
      SELECT 1 FROM matches WHERE user_low = ? AND user_high = ?
        AND (status IN ('pending','mutual','declined') OR (version_low = ? AND version_high = ?))
    )`;
  const stmts: Stmt[] = [
    sql(
      `INSERT INTO matches (id, user_low, user_high, version_low, version_high, intent, status, end_reason, provider, created_at, updated_at)
       SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE ${guard}`,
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
      a.id,
      vA,
      b.id,
      vB,
      a.id,
      b.id,
      vA,
      vB,
    ),
  ];

  if (result.kind === "basis") {
    const exists = "EXISTS (SELECT 1 FROM matches WHERE id = ?)";
    // 下見の会話は紹介が成立したときだけ保存する
    result.transcript.forEach((l, seq) =>
      stmts.push(
        sql(
          `INSERT INTO prechat_messages (match_id, seq, round, speaker_user_id, text, cites) SELECT ?, ?, ?, ?, ?, ? WHERE ${exists}`,
          matchId,
          seq,
          l.round,
          l.speaker === "A" ? a.id : b.id,
          l.text,
          JSON.stringify(l.citeItemIds),
          matchId,
        ),
      ),
    );
    // 抜粋の本文は、相手の「生成時点で承認済み」の項目から SQL で直接写す（モデルの文章は使わない）
    const side = (viewer: User, other: User, otherVersion: string, card: typeof result.forA) =>
      sql(
        `INSERT INTO match_sides (match_id, user_id, other_user_id, connection, excerpt_item_id, excerpt_text, opener, reason_item_ids)
         SELECT ?, ?, ?, ?, id, text, ?, ? FROM profile_items
         WHERE id = ? AND user_id = ? AND version_id = ? AND ${exists}`,
        matchId,
        viewer.id,
        other.id,
        card.connection,
        card.opener,
        JSON.stringify(card.reasonItemIds),
        card.excerptItemId,
        other.id,
        otherVersion,
        matchId,
      );
    stmts.push(side(a, b, vB, result.forA), side(b, a, vA, result.forB));
  }

  let res;
  try {
    res = await batch(stmts);
  } catch (e) {
    if (isConstraintError(e)) return "stale"; // 同時実行で先を越された
    throw e;
  }
  if (!res[0].changes) return "stale";
  if (status === "pending") {
    const sides = res.slice(-2);
    if (sides.some((s) => !s.changes)) {
      // 抜粋が追跡できない（ここには来ないはず）→ 紹介として成立させない
      await run("UPDATE matches SET status = 'invalidated', end_reason = 'excerpt_not_traceable' WHERE id = ?", matchId);
      return "stale";
    }
  }
  return status;
}
