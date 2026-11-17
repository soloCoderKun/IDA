import { all, batch, isConstraintError, newId, now, one, run, sql, type Stmt } from "./db.ts";
import { logEvent } from "./log.ts";

export type ItemKind = "topic" | "interests" | "about";

export interface DraftItem {
  kind: ItemKind;
  text: string;
}

export interface ProfileItem {
  id: string;
  versionId: string;
  userId: string;
  kind: ItemKind;
  position: number;
  text: string;
}

export const MAX_ITEM_LEN = 200;
export const MIN_TOPICS = 2;
export const MAX_TOPICS = 3;
/** 話題は「いま」話したいこと。これより古くなったら更新を促す */
export const TOPIC_FRESH_DAYS = 30;

export const CONSENT_SCOPE = "v1:background_matching+ai_prechat+excerpt_to_candidate";

/** 入力を正規化して検証する。返り値はエラーコード（なければ null） */
export function normalizeDraft(items: DraftItem[]): { items: DraftItem[]; error: null | "minTopics" | "tooLong" } {
  const clean = items
    .map((i) => ({ kind: i.kind, text: (i.text ?? "").normalize("NFKC").replace(/\s+/g, " ").trim() }))
    .filter((i) => i.text.length > 0 && ["topic", "interests", "about"].includes(i.kind));
  const topics = clean.filter((i) => i.kind === "topic").slice(0, MAX_TOPICS);
  const extras = ["interests", "about"]
    .map((k) => clean.find((i) => i.kind === k))
    .filter((i): i is DraftItem => !!i);
  const result = [...topics, ...extras];
  if (result.some((i) => i.text.length > MAX_ITEM_LEN)) return { items: result, error: "tooLong" };
  if (topics.length < MIN_TOPICS) return { items: result, error: "minTopics" };
  return { items: result, error: null };
}

export async function saveDraft(userId: string, items: DraftItem[]) {
  await run(
    `INSERT INTO profile_drafts (user_id, items_json, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET items_json = excluded.items_json, updated_at = excluded.updated_at`,
    userId,
    JSON.stringify(items),
    now(),
  );
}

export async function getDraft(userId: string): Promise<DraftItem[] | null> {
  const r = await one<{ items_json: string }>("SELECT items_json FROM profile_drafts WHERE user_id = ?", userId);
  return r ? (JSON.parse(r.items_json) as DraftItem[]) : null;
}

export async function clearDraft(userId: string) {
  await run("DELETE FROM profile_drafts WHERE user_id = ?", userId);
}

function rowToItem(r: Record<string, unknown>): ProfileItem {
  return {
    id: r.id as string,
    versionId: r.version_id as string,
    userId: r.user_id as string,
    kind: r.kind as ItemKind,
    position: r.position as number,
    text: r.text as string,
  };
}

export async function getVersionItems(versionId: string): Promise<ProfileItem[]> {
  return (await all("SELECT * FROM profile_items WHERE version_id = ? ORDER BY position", versionId)).map(rowToItem);
}

export async function getCurrentItems(userId: string): Promise<ProfileItem[]> {
  const u = await one<{ current_version_id: string | null }>("SELECT current_version_id FROM users WHERE id = ?", userId);
  return u?.current_version_id ? getVersionItems(u.current_version_id) : [];
}

/** 承認済みの話題が何日前のものか（未承認なら null） */
export async function currentVersionAgeDays(userId: string): Promise<number | null> {
  const r = await one<{ approved_at: number }>(
    "SELECT v.approved_at FROM users u JOIN profile_versions v ON v.id = u.current_version_id WHERE u.id = ?",
    userId,
  );
  return r ? Math.floor((now() - r.approved_at) / 86_400_000) : null;
}

/**
 * まだ完了していない（pending の）配対をすべて失効させる文。
 * 自分の操作で終わった紹介について、自分に「終了しました」とは知らせない。
 */
export function invalidatePendingStmts(userId: string, reason: string): Stmt[] {
  const mine = "SELECT id FROM matches WHERE status = 'pending' AND (user_low = ? OR user_high = ?)";
  return [
    sql(`UPDATE match_sides SET notice_seen = 1 WHERE user_id = ? AND match_id IN (${mine})`, userId, userId, userId),
    sql(
      "UPDATE matches SET status = 'invalidated', end_reason = ?, updated_at = ? WHERE status = 'pending' AND (user_low = ? OR user_high = ?)",
      reason,
      now(),
      userId,
      userId,
    ),
  ];
}

/** 下書きを承認して新しいバージョンにし、紹介を有効にする */
export async function approveDraft(userId: string): Promise<{ versionId: string } | { error: "noDraft" | "minTopics" | "tooLong" }> {
  const draft = await getDraft(userId);
  if (!draft) return { error: "noDraft" };
  const { items, error } = normalizeDraft(draft);
  if (error) return { error };

  // 内容が承認済みのものと同じなら新しいバージョンは作らない（再承認による再抽選を防ぐ）
  const cur = await one<{ current_version_id: string | null; discovery_enabled: number }>(
    "SELECT current_version_id, discovery_enabled FROM users WHERE id = ?",
    userId,
  );
  if (cur?.current_version_id) {
    const existing = (await getVersionItems(cur.current_version_id)).map((i) => `${i.kind}:${i.text}`);
    const next = items.map((i) => `${i.kind}:${i.text}`);
    if (existing.length === next.length && existing.every((x, i) => x === next[i])) {
      if (!cur.discovery_enabled) await setDiscovery(userId, true);
      return { versionId: cur.current_version_id };
    }
  }

  const versionId = newId("pv");
  // 1 つのバッチ（原子的）で：旧版を終了 → 新版（番号は SQL で採番）と項目を作成 → 保留中の紹介を失効 → 紹介を有効化
  try {
    await batch([
      sql("UPDATE profile_versions SET status = 'superseded', ended_at = ? WHERE user_id = ? AND status = 'approved'", now(), userId),
      sql(
        `INSERT INTO profile_versions (id, user_id, version, status, consent_scope, approved_at)
         SELECT ?, ?, COALESCE(MAX(version), 0) + 1, 'approved', ?, ? FROM profile_versions WHERE user_id = ?`,
        versionId,
        userId,
        CONSENT_SCOPE,
        now(),
        userId,
      ),
      ...items.map((item, position) =>
        sql(
          "INSERT INTO profile_items (id, version_id, user_id, kind, position, text) VALUES (?, ?, ?, ?, ?, ?)",
          newId("it"),
          versionId,
          userId,
          item.kind,
          position,
          item.text,
        ),
      ),
      ...invalidatePendingStmts(userId, "profile_updated"),
      sql(
        "UPDATE users SET current_version_id = ?, discovery_enabled = 1, last_discovery_at = 0, last_discovery_outcome = NULL WHERE id = ?",
        versionId,
        userId,
      ),
    ]);
  } catch (e) {
    // 二重送信などで同時に承認された：先に確定した方を正とする
    if (!isConstraintError(e)) throw e;
    const cur2 = await one<{ current_version_id: string | null }>("SELECT current_version_id FROM users WHERE id = ?", userId);
    if (cur2?.current_version_id) return { versionId: cur2.current_version_id };
    throw e;
  }
  logEvent("profile.approved", { user: userId });
  return { versionId };
}

export async function withdrawProfile(userId: string) {
  // 成立していない紹介に残る、このユーザーの文章の写しも消す（成立済みの会話はそのまま）
  const ended = "SELECT id FROM matches WHERE status != 'mutual' AND status != 'pending' AND (user_low = ? OR user_high = ?)";
  const pending = "SELECT id FROM matches WHERE status = 'pending' AND (user_low = ? OR user_high = ?)";
  await batch([
    sql("UPDATE profile_versions SET status = 'withdrawn', ended_at = ? WHERE user_id = ? AND status = 'approved'", now(), userId),
    sql("UPDATE users SET current_version_id = NULL, discovery_enabled = 0 WHERE id = ?", userId),
    sql(`DELETE FROM prechat_messages WHERE match_id IN (${pending})`, userId, userId),
    sql(`UPDATE match_sides SET excerpt_text = '', connection = '', opener = '' WHERE match_id IN (${pending})`, userId, userId),
    ...invalidatePendingStmts(userId, "profile_withdrawn"),
    sql(`DELETE FROM prechat_messages WHERE match_id IN (${ended})`, userId, userId),
    sql(`UPDATE match_sides SET excerpt_text = '', connection = '', opener = '' WHERE match_id IN (${ended})`, userId, userId),
    sql("DELETE FROM profile_drafts WHERE user_id = ?", userId),
    // 公開中の問いも閉じ、まだ使われていない自分の答えは消す（会話になったものは残す）
    sql("UPDATE questions SET status = 'closed', closed_at = ? WHERE user_id = ? AND status = 'open'", now(), userId),
    sql("UPDATE question_deliveries SET answer = NULL, status = 'passed' WHERE user_id = ? AND room_id IS NULL", userId),
  ]);
  logEvent("profile.withdrawn", { user: userId });
}

export async function setDiscovery(userId: string, enabled: boolean) {
  // 前提は UPDATE の条件に入れる（取り下げと同時に再開されても、版のない「有効」状態にしない）
  const [changed] = await batch([
    sql(
      "UPDATE users SET discovery_enabled = ?, last_discovery_at = 0 WHERE id = ? AND discovery_enabled != ? AND (? = 0 OR current_version_id IS NOT NULL)",
      enabled ? 1 : 0,
      userId,
      enabled ? 1 : 0,
      enabled ? 1 : 0,
    ),
    ...(enabled ? [] : invalidatePendingStmts(userId, "discovery_paused")),
  ]);
  if (changed.changes) logEvent(enabled ? "discovery.resumed" : "discovery.paused", { user: userId });
}
