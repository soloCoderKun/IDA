import { all, newId, now, one, run, tx } from "./db.ts";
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
  | { kind: "searching"; notice?: "ended" | "skipped" }
  | { kind: "empty"; notice?: "ended" | "skipped" }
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

function liveMatchFor(userId: string): MatchRow | undefined {
  return one<MatchRow>(
    "SELECT * FROM matches WHERE status = 'pending' AND (user_low = ? OR user_high = ?) ORDER BY created_at DESC LIMIT 1",
    userId,
    userId,
  );
}

/** 生成時の双方の資料バージョンが、いまも有効か */
function isFresh(m: MatchRow): boolean {
  const low = getUser(m.user_low);
  const high = getUser(m.user_high);
  return (
    !!low &&
    !!high &&
    isEligible(low) &&
    isEligible(high) &&
    low.currentVersionId === m.version_low &&
    high.currentVersionId === m.version_high
  );
}

function invalidate(matchId: string, reason: string) {
  run(
    "UPDATE matches SET status = 'invalidated', end_reason = ?, updated_at = ? WHERE id = ? AND status = 'pending'",
    reason,
    now(),
    matchId,
  );
}

function cardFor(m: MatchRow, userId: string): IntroCard | null {
  const side = one<Record<string, string | number>>(
    "SELECT * FROM match_sides WHERE match_id = ? AND user_id = ?",
    m.id,
    userId,
  );
  if (!side) return null;
  const other = getUser(side.other_user_id as string)!;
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

/** 前回の紹介が（自分以外の理由で）終わったことを一度だけ伝える */
function takeNotice(userId: string): "ended" | undefined {
  const row = one<{ match_id: string }>(
    `SELECT s.match_id FROM match_sides s JOIN matches m ON m.id = s.match_id
     WHERE s.user_id = ? AND s.notice_seen = 0 AND m.status IN ('invalidated','declined')
     ORDER BY m.updated_at DESC LIMIT 1`,
    userId,
  );
  if (!row) return undefined;
  run("UPDATE match_sides SET notice_seen = 1 WHERE user_id = ? AND notice_seen = 0", userId);
  return "ended";
}

export function kickDiscovery(userId: string) {
  // レスポンスを待たせない。失敗しても次のポーリングで再試行される。
  void runDiscovery(userId).catch((e) => logEvent("discovery.error", { user: userId, error: String(e?.message ?? e).slice(0, 40) }));
}

export function getIntroState(user: User, opts: { kick?: boolean } = { kick: true }): IntroState {
  if (!user.currentVersionId) return { kind: "needsProfile" };
  if (!user.discoveryEnabled) return { kind: "paused" };

  const m = liveMatchFor(user.id);
  if (m) {
    if (!isFresh(m)) {
      invalidate(m.id, "stale_on_read");
    } else {
      const card = cardFor(m, user.id);
      if (card) return card.myDecision === "yes" ? { kind: "waiting", card } : { kind: "card", card };
    }
  }

  const notice = takeNotice(user.id);
  if (isSearching(user.id)) return { kind: "searching", notice };
  const fresh = getUser(user.id)!;
  const wait = fresh.lastDiscoveryOutcome === "unavailable" ? UNAVAILABLE_BACKOFF_MS : REDISCOVER_AFTER_MS;
  const due = now() - fresh.lastDiscoveryAt > wait;
  if (fresh.lastDiscoveryOutcome === "unavailable" && !due) return { kind: "unavailable" };
  if (due && opts.kick !== false) {
    kickDiscovery(user.id);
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

/**
 * 「話してみたい」「今回は見送る」。片方の選択は相手に伝えない。
 * 二人とも「話してみたい」のときだけ、部屋を 1 つだけ作る（重複・同時操作でも 1 つ）。
 */
export function decide(userId: string, matchId: string, decision: "yes" | "skip"): DecideResult {
  const result = tx((): DecideResult => {
    const side = one<{ decision: string; other_user_id: string; opener: string }>(
      "SELECT decision, other_user_id, opener FROM match_sides WHERE match_id = ? AND user_id = ?",
      matchId,
      userId,
    );
    if (!side) return { kind: "notFound" }; // 第三者には存在も教えない
    const m = one<MatchRow>("SELECT * FROM matches WHERE id = ?", matchId)!;
    if (m.status === "mutual") {
      const room = one<{ id: string }>("SELECT id FROM rooms WHERE match_id = ?", matchId);
      return room ? { kind: "opened", roomId: room.id } : { kind: "gone" };
    }
    if (m.status !== "pending") return { kind: "gone" };
    if (!isFresh(m)) {
      invalidate(m.id, "stale_on_decide");
      return { kind: "gone" };
    }

    if (decision === "skip") {
      run("UPDATE match_sides SET decision = 'skip', decided_at = ?, notice_seen = 1 WHERE match_id = ? AND user_id = ?", now(), matchId, userId);
      run("UPDATE matches SET status = 'declined', end_reason = 'skipped', updated_at = ? WHERE id = ?", now(), matchId);
      run("UPDATE users SET last_discovery_at = 0 WHERE id IN (?, ?)", m.user_low, m.user_high);
      return { kind: "skipped" };
    }

    if (side.decision !== "yes") {
      run("UPDATE match_sides SET decision = 'yes', decided_at = ? WHERE match_id = ? AND user_id = ?", now(), matchId, userId);
    }
    const other = one<{ decision: string; opener: string }>(
      "SELECT decision, opener FROM match_sides WHERE match_id = ? AND user_id = ?",
      matchId,
      side.other_user_id,
    )!;
    if (other.decision !== "yes") return { kind: "waiting" };

    run("UPDATE matches SET status = 'mutual', updated_at = ? WHERE id = ?", now(), matchId);
    const roomId = newId("r");
    run("INSERT OR IGNORE INTO rooms (id, match_id, created_at) VALUES (?, ?, ?)", roomId, matchId, now());
    const room = one<{ id: string }>("SELECT id FROM rooms WHERE match_id = ?", matchId)!;
    run("INSERT OR IGNORE INTO room_members (room_id, user_id, opener) VALUES (?, ?, ?)", room.id, userId, side.opener);
    run("INSERT OR IGNORE INTO room_members (room_id, user_id, opener) VALUES (?, ?, ?)", room.id, side.other_user_id, other.opener);
    run("UPDATE users SET last_discovery_at = 0 WHERE id IN (?, ?)", m.user_low, m.user_high);
    return { kind: "opened", roomId: room.id };
  });
  logEvent("match.decide", { match: matchId, decision, result: result.kind });
  return result;
}

/** 双方の同意後、まだ開いていない部屋（紹介ページで案内する） */
export function unopenedRooms(userId: string): { roomId: string; otherNickname: string }[] {
  return all<{ room_id: string; nickname: string }>(
    `SELECT rm.room_id, u.nickname FROM room_members rm
     JOIN room_members o ON o.room_id = rm.room_id AND o.user_id != rm.user_id
     JOIN users u ON u.id = o.user_id
     WHERE rm.user_id = ? AND rm.last_read_id = 0`,
    userId,
  ).map((r) => ({ roomId: r.room_id, otherNickname: r.nickname }));
}
