import { all, batch, newId, now, one, run, sql } from "./db.ts";
import { getUser, type Intent, type User } from "./users.ts";
import { isEligible, isSearching, runDiscovery } from "./discovery.ts";
import { logEvent } from "./log.ts";

export interface IntroCard {
  matchId: string;
  otherNickname: string;
  otherIsFictional: boolean;
  intent: Intent;
  connection: string;
  excerpt: string;
  opener: string;
  myDecision: "undecided" | "yes" | "skip";
}

export type IntroState =
  | { kind: "needsProfile" }
  | { kind: "paused" }
  | { kind: "searching"; notice?: "ended" }
  | { kind: "empty"; notice?: "ended" }
  | { kind: "unavailable" }
  | { kind: "card"; card: IntroCard }
  | { kind: "waiting"; card: IntroCard };

interface MatchRow {
  id: string;
  user_low: string;
  user_high: string;
  version_low: string;
  version_high: string;
  intent: Intent;
  status: string;
}

const REDISCOVER_AFTER_MS = 15_000;
const UNAVAILABLE_BACKOFF_MS = 120_000;

async function liveMatchFor(userId: string) {
  return one<MatchRow>(
    "SELECT * FROM matches WHERE status = 'pending' AND (user_low = ? OR user_high = ?) ORDER BY created_at DESC LIMIT 1",
    userId,
    userId,
  );
}

/** 生成時の双方の資料バージョンが、いまも有効か */
async function isFresh(m: MatchRow): Promise<boolean> {
  const low = await getUser(m.user_low);
  const high = await getUser(m.user_high);
  return (
    !!low &&
    !!high &&
    isEligible(low) &&
    isEligible(high) &&
    low.currentVersionId === m.version_low &&
    high.currentVersionId === m.version_high
  );
}

async function invalidate(matchId: string, reason: string) {
  await run(
    "UPDATE matches SET status = 'invalidated', end_reason = ?, updated_at = ? WHERE id = ? AND status = 'pending'",
    reason,
    now(),
    matchId,
  );
}

async function cardFor(m: MatchRow, userId: string): Promise<IntroCard | null> {
  const side = await one<Record<string, string | number>>(
    "SELECT * FROM match_sides WHERE match_id = ? AND user_id = ?",
    m.id,
    userId,
  );
  if (!side) return null;
  const other = (await getUser(side.other_user_id as string))!;
  return {
    matchId: m.id,
    otherNickname: other.nickname,
    otherIsFictional: other.isFictional,
    intent: m.intent,
    connection: side.connection as string,
    excerpt: side.excerpt_text as string,
    opener: side.opener as string,
    myDecision: side.decision as IntroCard["myDecision"],
  };
}

/**
 * 前回の紹介が自分以外の理由で終わったことを一度だけ伝える。
 * 相手の見送り・お休み・取り下げ・内容更新のどれなのかは区別しない（相手の選択は私的なもの）。
 */
async function takeNotice(userId: string): Promise<"ended" | undefined> {
  const row = await one(
    `SELECT s.match_id FROM match_sides s JOIN matches m ON m.id = s.match_id
     WHERE s.user_id = ? AND s.notice_seen = 0 AND m.status IN ('invalidated','declined') LIMIT 1`,
    userId,
  );
  if (!row) return undefined;
  await run("UPDATE match_sides SET notice_seen = 1 WHERE user_id = ? AND notice_seen = 0", userId);
  return "ended";
}

/** 発見処理を背景で走らせる関数。Next の after()（Cloudflare では waitUntil）を渡す */
export type Defer = (task: () => Promise<unknown>) => void;

const defaultDefer: Defer = (task) => {
  void task().catch(() => undefined);
};

export function kickDiscovery(userId: string, defer: Defer = defaultDefer, ip?: string | null) {
  // レスポンスを待たせない。失敗しても次のポーリングで再試行される。
  defer(() =>
    runDiscovery(userId, { ip }).catch((e) =>
      logEvent("discovery.error", { user: userId, error: String((e as Error)?.message ?? e).slice(0, 40) }),
    ),
  );
}

export async function getIntroState(user: User, opts: { kick?: boolean; defer?: Defer; ip?: string | null } = {}): Promise<IntroState> {
  if (!user.currentVersionId) return { kind: "needsProfile" };
  if (!user.discoveryEnabled) return { kind: "paused" };

  const m = await liveMatchFor(user.id);
  if (m) {
    if (!(await isFresh(m))) {
      await invalidate(m.id, "stale_on_read");
    } else {
      const card = await cardFor(m, user.id);
      if (card) return card.myDecision === "yes" ? { kind: "waiting", card } : { kind: "card", card };
    }
  }

  const notice = await takeNotice(user.id);
  if (await isSearching(user.id)) return { kind: "searching", notice };
  const fresh = (await getUser(user.id))!;
  const wait = fresh.lastDiscoveryOutcome === "unavailable" ? UNAVAILABLE_BACKOFF_MS : REDISCOVER_AFTER_MS;
  const due = now() - fresh.lastDiscoveryAt > wait;
  if (fresh.lastDiscoveryOutcome === "unavailable" && !due) return { kind: "unavailable" };
  if (due && opts.kick !== false) {
    kickDiscovery(user.id, opts.defer, opts.ip);
    return { kind: "searching", notice };
  }
  return { kind: "empty", notice };
}

export type DecideResult =
  | { kind: "notFound" }
  | { kind: "gone" }
  | { kind: "skipped" }
  | { kind: "waiting" }
  | { kind: "opened"; roomId: string };

async function roomOf(matchId: string) {
  return (await one<{ id: string }>("SELECT id FROM rooms WHERE match_id = ?", matchId))?.id;
}

/**
 * 「話してみたい」「今回は見送る」。片方の選択は相手に伝えない。
 * 二人とも「話してみたい」のときだけ部屋を 1 つだけ作る。
 * 各文は条件付きなので、重複・再試行・同時操作でも部屋は 1 つ（rooms.match_id UNIQUE）。
 */
export async function decide(userId: string, matchId: string, decision: "yes" | "skip"): Promise<DecideResult> {
  const result = await decideInner(userId, matchId, decision);
  logEvent("match.decide", { match: matchId, decision, result: result.kind });
  return result;
}

async function decideInner(userId: string, matchId: string, decision: "yes" | "skip"): Promise<DecideResult> {
  const side = await one<{ decision: string }>("SELECT decision FROM match_sides WHERE match_id = ? AND user_id = ?", matchId, userId);
  if (!side) return { kind: "notFound" }; // 第三者には存在も教えない
  const m = (await one<MatchRow>("SELECT * FROM matches WHERE id = ?", matchId))!;

  if (decision === "skip") {
    // 見送りは確定的に記録する。直前に相手の都合で失効していても declined に上書きし、
    // 同じ二人が後で再び組まれないようにする（成立済みの会話は変えない）
    const live = "EXISTS (SELECT 1 FROM matches WHERE id = ? AND status IN ('pending','invalidated'))";
    const [, ended] = await batch([
      sql(
        `UPDATE match_sides SET decision = 'skip', decided_at = ?, notice_seen = 1 WHERE match_id = ? AND user_id = ? AND ${live}`,
        now(),
        matchId,
        userId,
        matchId,
      ),
      sql(
        "UPDATE matches SET status = 'declined', end_reason = 'skipped', updated_at = ? WHERE id = ? AND status IN ('pending','invalidated')",
        now(),
        matchId,
      ),
      sql("UPDATE users SET last_discovery_at = 0 WHERE id IN (?, ?)", m.user_low, m.user_high),
    ]);
    if (ended.changes) return { kind: "skipped" };
    const roomId = m.status === "mutual" ? await roomOf(matchId) : undefined;
    return roomId ? { kind: "opened", roomId } : { kind: "gone" };
  }

  if (m.status === "mutual") {
    const roomId = await roomOf(matchId);
    return roomId ? { kind: "opened", roomId } : { kind: "gone" };
  }
  if (m.status !== "pending") return { kind: "gone" };
  if (!(await isFresh(m))) {
    await invalidate(m.id, "stale_on_decide");
    return { kind: "gone" };
  }

  // 自分の同意 → （二人そろえば）mutual → 部屋（1 つだけ）→ 参加者 を 1 つの原子的なバッチで。
  // 途中で処理が落ちても「両方 yes なのに部屋がない」状態は残らない。各文は条件付き・冪等。
  // pending である限り双方の資料は有効（失効させる操作は同じバッチで pending を外すため）。
  const roomId = newId("r");
  await batch([
    sql(
      `UPDATE match_sides SET decision = 'yes', decided_at = ?
       WHERE match_id = ? AND user_id = ? AND decision = 'undecided'
         AND EXISTS (SELECT 1 FROM matches WHERE id = ? AND status = 'pending')`,
      now(),
      matchId,
      userId,
      matchId,
    ),
    sql(
      `UPDATE matches SET status = 'mutual', updated_at = ?
       WHERE id = ? AND status = 'pending' AND (SELECT COUNT(*) FROM match_sides WHERE match_id = ? AND decision = 'yes') = 2`,
      now(),
      matchId,
      matchId,
    ),
    sql(
      "INSERT OR IGNORE INTO rooms (id, match_id, created_at) SELECT ?, ?, ? WHERE EXISTS (SELECT 1 FROM matches WHERE id = ? AND status = 'mutual')",
      roomId,
      matchId,
      now(),
      matchId,
    ),
    sql(
      `INSERT OR IGNORE INTO room_members (room_id, user_id, opener)
       SELECT r.id, s.user_id, s.opener FROM rooms r JOIN match_sides s ON s.match_id = r.match_id WHERE r.match_id = ?`,
      matchId,
    ),
    sql(
      "UPDATE users SET last_discovery_at = 0 WHERE id IN (?, ?) AND EXISTS (SELECT 1 FROM rooms WHERE match_id = ?)",
      m.user_low,
      m.user_high,
      matchId,
    ),
  ]);
  const after = await one<{ status: string }>("SELECT status FROM matches WHERE id = ?", matchId);
  if (after?.status === "mutual") {
    const room = await roomOf(matchId);
    return room ? { kind: "opened", roomId: room } : { kind: "gone" };
  }
  return after?.status === "pending" ? { kind: "waiting" } : { kind: "gone" };
}

/** 双方の同意後、まだ開いていない部屋（紹介ページで案内する） */
export async function unopenedRooms(userId: string): Promise<{ roomId: string; otherNickname: string }[]> {
  const rows = await all<{ room_id: string; nickname: string }>(
    `SELECT rm.room_id, u.nickname FROM room_members rm
     JOIN rooms r ON r.id = rm.room_id
     JOIN room_members o ON o.room_id = rm.room_id AND o.user_id != rm.user_id
     JOIN users u ON u.id = o.user_id
     WHERE rm.user_id = ? AND rm.last_read_id = 0 AND r.closed_at IS NULL`,
    userId,
  );
  return rows.map((r) => ({ roomId: r.room_id, otherNickname: r.nickname }));
}
