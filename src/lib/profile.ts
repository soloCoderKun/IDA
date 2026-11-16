import { all, newId, now, one, run, tx } from "./db.ts";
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

export function saveDraft(userId: string, items: DraftItem[]) {
  run(
    `INSERT INTO profile_drafts (user_id, items_json, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET items_json = excluded.items_json, updated_at = excluded.updated_at`,
    userId,
    JSON.stringify(items),
    now(),
  );
}

export function getDraft(userId: string): DraftItem[] | null {
  const r = one<{ items_json: string }>("SELECT items_json FROM profile_drafts WHERE user_id = ?", userId);
  return r ? (JSON.parse(r.items_json) as DraftItem[]) : null;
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

export function getVersionItems(versionId: string): ProfileItem[] {
  return all("SELECT * FROM profile_items WHERE version_id = ? ORDER BY position", versionId).map(rowToItem);
}

export function getItem(itemId: string): ProfileItem | undefined {
  const r = one("SELECT * FROM profile_items WHERE id = ?", itemId);
  return r ? rowToItem(r) : undefined;
}

export function getCurrentItems(userId: string): ProfileItem[] {
  const u = one<{ current_version_id: string | null }>("SELECT current_version_id FROM users WHERE id = ?", userId);
  return u?.current_version_id ? getVersionItems(u.current_version_id) : [];
}

/**
 * まだ完了していない（pending の）配対をすべて失効させる。
 * 呼び出し側のトランザクション内で使う。
 */
export function invalidatePendingFor(userId: string, reason: string): number {
  // 自分の操作で終わった紹介について、自分に「終了しました」と知らせる必要はない
  run(
    `UPDATE match_sides SET notice_seen = 1 WHERE user_id = ? AND match_id IN
       (SELECT id FROM matches WHERE status = 'pending' AND (user_low = ? OR user_high = ?))`,
    userId,
    userId,
    userId,
  );
  const rows = all<{ id: string }>(
    "SELECT id FROM matches WHERE status = 'pending' AND (user_low = ? OR user_high = ?)",
    userId,
    userId,
  );
  for (const r of rows) {
    run("UPDATE matches SET status = 'invalidated', end_reason = ?, updated_at = ? WHERE id = ?", reason, now(), r.id);
  }
  if (rows.length) logEvent("match.invalidated", { count: rows.length, reason });
  return rows.length;
}

/** 下書きを承認して新しいバージョンにし、紹介を有効にする */
export function approveDraft(userId: string): { versionId: string } | { error: "noDraft" | "minTopics" | "tooLong" } {
  const draft = getDraft(userId);
  if (!draft) return { error: "noDraft" };
  const { items, error } = normalizeDraft(draft);
  if (error) return { error };
  // 内容が承認済みのものと同じなら新しいバージョンは作らない（再承認による再抽選を防ぐ）
  const cur = one<{ current_version_id: string | null; discovery_enabled: number }>(
    "SELECT current_version_id, discovery_enabled FROM users WHERE id = ?",
    userId,
  );
  if (cur?.current_version_id) {
    const existing = getVersionItems(cur.current_version_id).map((i) => `${i.kind}:${i.text}`);
    const next = items.map((i) => `${i.kind}:${i.text}`);
    if (existing.length === next.length && existing.every((x, i) => x === next[i])) {
      if (!cur.discovery_enabled) setDiscovery(userId, true);
      return { versionId: cur.current_version_id };
    }
  }
  return tx(() => {
    const prev = one<{ v: number | null }>("SELECT MAX(version) AS v FROM profile_versions WHERE user_id = ?", userId);
    const version = (prev?.v ?? 0) + 1;
    const versionId = newId("pv");
    run(
      "UPDATE profile_versions SET status = 'superseded', ended_at = ? WHERE user_id = ? AND status = 'approved'",
      now(),
      userId,
    );
    run(
      "INSERT INTO profile_versions (id, user_id, version, status, consent_scope, approved_at) VALUES (?, ?, ?, 'approved', ?, ?)",
      versionId,
      userId,
      version,
      CONSENT_SCOPE,
      now(),
    );
    items.forEach((item, position) => {
      run(
        "INSERT INTO profile_items (id, version_id, user_id, kind, position, text) VALUES (?, ?, ?, ?, ?, ?)",
        newId("it"),
        versionId,
        userId,
        item.kind,
        position,
        item.text,
      );
    });
    invalidatePendingFor(userId, "profile_updated");
    run(
      "UPDATE users SET current_version_id = ?, discovery_enabled = 1, last_discovery_at = 0, last_discovery_outcome = NULL WHERE id = ?",
      versionId,
      userId,
    );
    logEvent("profile.approved", { user: userId, version });
    return { versionId };
  });
}

export function withdrawProfile(userId: string) {
  tx(() => {
    run(
      "UPDATE profile_versions SET status = 'withdrawn', ended_at = ? WHERE user_id = ? AND status = 'approved'",
      now(),
      userId,
    );
    run("UPDATE users SET current_version_id = NULL, discovery_enabled = 0 WHERE id = ?", userId);
    invalidatePendingFor(userId, "profile_withdrawn");
    // 成立していない紹介に残る、このユーザーの文章の写しを消す（成立済みの会話はそのまま）
    const ended = `SELECT id FROM matches WHERE status != 'mutual' AND (user_low = ? OR user_high = ?)`;
    run(`DELETE FROM prechat_messages WHERE match_id IN (${ended})`, userId, userId);
    run(`UPDATE match_sides SET excerpt_text = '', connection = '', opener = '' WHERE match_id IN (${ended})`, userId, userId);
    run("DELETE FROM profile_drafts WHERE user_id = ?", userId);
  });
  logEvent("profile.withdrawn", { user: userId });
}

export function setDiscovery(userId: string, enabled: boolean) {
  const cur = one<{ discovery_enabled: number }>("SELECT discovery_enabled FROM users WHERE id = ?", userId);
  if (cur && cur.discovery_enabled === (enabled ? 1 : 0)) return; // 変化なしならスロットルも触らない
  tx(() => {
    run(
      "UPDATE users SET discovery_enabled = ?, last_discovery_at = 0 WHERE id = ? AND (? = 0 OR current_version_id IS NOT NULL)",
      enabled ? 1 : 0,
      userId,
      enabled ? 1 : 0,
    );
    if (!enabled) invalidatePendingFor(userId, "discovery_paused");
  });
  logEvent(enabled ? "discovery.resumed" : "discovery.paused", { user: userId });
}
