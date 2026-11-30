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

// Cloudflare では waitUntil が応答後 ~30 秒で打ち切られるため、1 回の実行で試すのは 1 人まで
export const MAX_ATTEMPTS_PER_RUN = process.env.IDA_TARGET === "cloudflare" ? 1 : 3;
// 実行時間の上限に合わせる（途中で打ち切られても、ロックが長く残らない）
const LOCK_STALE_MS = 60 * 1000;
// 別の実行が直前に終わったばかりなら、重ねて実行しない
const RECENT_RUN_MS = 5_000;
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

/**
 * 候補の判定に必要なデータを、プール全体について数回のクエリでまとめて読む
 * （D1 無料枠の「1 リクエストあたりのクエリ数」を、メンバー数に比例させない）
 */
export interface PoolContext {
  users: User[];
  topics: Map<string, string[]>; // userId → 承認済みの話題
  withdrawn: Set<string>;
  busy: Set<string>; // 保留中の紹介がある人
  pairs: { low: string; high: string; status: string; vLow: string; vHigh: string }[];
}

export async function loadPoolContext(poolId: string): Promise<PoolContext> {
  const users = await listPoolUsers(poolId);
  const items = await all<{ user_id: string; text: string }>(
    `SELECT i.user_id, i.text FROM profile_items i JOIN users u ON u.current_version_id = i.version_id
     WHERE u.pool_id = ? AND i.kind = 'topic' ORDER BY i.position`,
    poolId,
  );
  const withdrawn = await all<{ user_id: string }>(
    "SELECT DISTINCT v.user_id FROM profile_versions v JOIN users u ON u.id = v.user_id WHERE u.pool_id = ? AND v.status = 'withdrawn'",
    poolId,
  );
  const pairs = await all<{ user_low: string; user_high: string; status: string; version_low: string; version_high: string }>(
    "SELECT m.user_low, m.user_high, m.status, m.version_low, m.version_high FROM matches m JOIN users u ON u.id = m.user_low WHERE u.pool_id = ?",
    poolId,
  );
  const topics = new Map<string, string[]>();
  for (const it of items) topics.set(it.user_id, [...(topics.get(it.user_id) ?? []), it.text]);
  return {
    users,
    topics,
    withdrawn: new Set(withdrawn.map((w) => w.user_id)),
    busy: new Set(pairs.filter((p) => p.status === "pending").flatMap((p) => [p.user_low, p.user_high])),
    pairs: pairs.map((p) => ({ low: p.user_low, high: p.user_high, status: p.status, vLow: p.version_low, vHigh: p.version_high })),
  };
}

function pairBlockedIn(ctx: PoolContext, a: User, b: User): boolean {
  const [low, high] = orderPair(a.id, b.id);
  const [vLow, vHigh] = low === a.id ? [a.currentVersionId, b.currentVersionId] : [b.currentVersionId, a.currentVersionId];
  return ctx.pairs.some(
    (r) =>
      r.low === low &&
      r.high === high &&
      (r.status === "pending" || r.status === "mutual" || r.status === "declined" || (r.vLow === vLow && r.vHigh === vHigh)),
  );
}

export function explainWith(ctx: PoolContext, viewer: User, other: User): Exclusion | null {
  if (viewer.id === other.id) return "self";
  if (!other.currentVersionId) return ctx.withdrawn.has(other.id) ? "withdrawn" : "noProfile";
  if (!other.discoveryEnabled) return "paused";
  const hard = checkHardConditions(viewer, other);
  if (!hard.ok) return hard.reason;
  if (pairBlockedIn(ctx, viewer, other)) return "already";
  if (ctx.busy.has(other.id)) return "busy";
  return null;
}

export async function explainCandidate(viewer: User, other: User): Promise<Exclusion | null> {
  return explainWith(await loadPoolContext(viewer.poolId), viewer, other);
}

/** 試す順に並べた候補 */
export function rankWith(ctx: PoolContext, viewer: User): User[] {
  const mine = ctx.topics.get(viewer.id) ?? [];
  return ctx.users
    .filter((o) => explainWith(ctx, viewer, o) === null)
    .map((o) => {
      const theirs = ctx.topics.get(o.id) ?? [];
      let score = 0;
      for (const m of mine) score += Math.max(0, ...theirs.map((t) => similarity(m, t)));
      return { o, score };
    })
    .sort((x, y) => y.score - x.score || (x.o.id < y.o.id ? -1 : 1))
    .map((x) => x.o);
}

export async function rankCandidates(viewer: User): Promise<User[]> {
  return rankWith(await loadPoolContext(viewer.poolId), viewer);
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

export async function runDiscovery(userId: string, ctx: { ip?: string | null } = {}): Promise<DiscoveryOutcome> {
  const token = await acquireLock(userId);
  if (token === null) return "locked";
  let outcome: DiscoveryOutcome = "empty";
  try {
    const initial = await getUser(userId);
    if (!initial || !isEligible(initial) || (await hasLiveMatch(initial.id))) {
      outcome = "skipped";
      return outcome;
    }
    if (initial.lastDiscoveryAt && now() - initial.lastDiscoveryAt < RECENT_RUN_MS) {
      // 別のリクエストがいま終えたばかり（同じ人に対して重ねてモデルを呼ばない）
      outcome = (initial.lastDiscoveryOutcome as DiscoveryOutcome) ?? "empty";
      return outcome;
    }
    const service = getModelService({ ...ctx, userId });
    const candidates = (await rankCandidates(initial)).slice(0, MAX_ATTEMPTS_PER_RUN);
    for (const listed of candidates) {
      // モデル呼び出しの間に状況が変わりうるので、毎回読み直してから相手の資料を送る
      await run("UPDATE discovery_locks SET acquired_at = ? WHERE user_id = ? AND token = ?", now(), userId, token);
      const ctx = await loadPoolContext(initial.poolId);
      const viewer = ctx.users.find((x) => x.id === userId);
      const cand = ctx.users.find((x) => x.id === listed.id);
      if (!viewer || !isEligible(viewer) || ctx.busy.has(viewer.id)) {
        outcome = "skipped";
        break;
      }
      if (!cand || explainWith(ctx, viewer, cand) !== null) continue;
      const [lowId] = orderPair(viewer.id, cand.id);
      const A = lowId === viewer.id ? viewer : cand;
      const B = lowId === viewer.id ? cand : viewer;
      const aItems = await getCurrentItems(A.id);
      const bItems = await getCurrentItems(B.id);
      const vA = A.currentVersionId!;
      const vB = B.currentVersionId!;
      let result;
      try {
        result = await runPrechat(
          service,
          { nickname: A.nickname, items: aItems, locale: A.locale },
          { nickname: B.nickname, items: bItems, locale: B.locale },
        );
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
 * 確定用の文を組み立てる。前提（双方が有効・バージョン不変・まだ組まれていない・抜粋が相手の承認済み項目）は
 * すべて最初の INSERT ... SELECT ... WHERE に埋め込む。後続の文はその行が存在するときだけ効く。
 * 1 人 1 件の保留はトリガー、同じ 2 人の重複は部分ユニークインデックスが保証する。
 */
export function matchStmts(
  a: User,
  b: User,
  vA: string,
  vB: string,
  intent: string,
  result: PrechatResult,
  provider: string,
  matchId = newId("m"),
): Stmt[] {
  const status = result.kind === "basis" ? "pending" : "no_basis";
  const itemOk = "EXISTS (SELECT 1 FROM profile_items WHERE id = ? AND user_id = ? AND version_id = ?)";
  const guard = `
    (SELECT current_version_id FROM users WHERE id = ? AND discovery_enabled = 1) = ?
    AND (SELECT current_version_id FROM users WHERE id = ? AND discovery_enabled = 1) = ?
    AND NOT EXISTS (
      SELECT 1 FROM matches WHERE user_low = ? AND user_high = ?
        AND (status IN ('pending','mutual','declined') OR (version_low = ? AND version_high = ?))
    )
    ${result.kind === "basis" ? `AND ${itemOk} AND ${itemOk}` : ""}`;
  const guardParams: (string | number | null)[] = [a.id, vA, b.id, vB, a.id, b.id, vA, vB];
  if (result.kind === "basis") guardParams.push(result.forA.excerptItemId, b.id, vB, result.forB.excerptItemId, a.id, vA);
  const stmts: Stmt[] = [
    sql(
      `INSERT INTO matches (id, user_low, user_high, version_low, version_high, intent, status, end_reason, provider, created_at, updated_at)
       SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE ${guard}`,
      matchId,
      a.id,
      b.id,
      vA,
      vB,
      intent,
      status,
      status === "no_basis" ? "ai_no_basis" : null,
      provider,
      now(),
      now(),
      ...guardParams,
    ),
  ];
  if (result.kind !== "basis") return stmts;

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
  return stmts;
}

/** モデル呼び出しの後で、1 つの原子的なバッチとして確定する */
export async function commitMatch(
  A: User,
  B: User,
  vA: string,
  vB: string,
  result: PrechatResult,
  provider: string,
): Promise<"pending" | "no_basis" | "stale"> {
  const hard = checkHardConditions(A, B);
  if (!hard.ok) return "stale";
  let res;
  try {
    res = await batch(matchStmts(A, B, vA, vB, hard.intent, result, provider));
  } catch (e) {
    if (isConstraintError(e)) return "stale"; // 同時実行で先を越された
    throw e;
  }
  if (!res[0].changes) return "stale";
  return result.kind === "basis" ? "pending" : "no_basis";
}
