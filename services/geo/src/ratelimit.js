// Per-IP daily limits stored in D1. We never store the IP: only a salted SHA-256
// of (day, scope, ip). The day is part of the hash, so keys cannot be linked across days.

export const LIMITS = { report: 10, lead: 5 };

export const today = (now = new Date()) => now.toISOString().slice(0, 10);

export async function hashKey(salt, day, scope, ip) {
  const data = new TextEncoder().encode(`${salt}|${day}|${scope}|${ip}`);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(buf)].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Count one use. Returns { ok, count, limit }. Without a database (local dev without D1) it always allows.
 * `peek: true` checks without counting.
 */
export async function hit(db, { salt, scope, ip, limit = LIMITS[scope] ?? 10, now = new Date(), peek = false }) {
  if (!db) return { ok: true, count: 0, limit };
  const day = today(now);
  const key = await hashKey(salt, day, scope, ip);
  if (peek) {
    const row = await db.prepare("SELECT count FROM usage WHERE key = ? AND day = ?").bind(key, day).first();
    const count = row?.count ?? 0;
    return { ok: count < limit, count, limit };
  }
  const row = await db
    .prepare("INSERT INTO usage (key, day, count) VALUES (?, ?, 1) ON CONFLICT (key, day) DO UPDATE SET count = count + 1 RETURNING count")
    .bind(key, day).first();
  const count = row?.count ?? 1;
  return { ok: count <= limit, count, limit };
}

/** Drop counters older than yesterday. Cheap; run occasionally via waitUntil. */
export async function prune(db, now = new Date()) {
  if (!db) return;
  const y = today(new Date(now.getTime() - 86400000));
  await db.prepare("DELETE FROM usage WHERE day < ?").bind(y).run();
  // Report records are kept at most 12 months (see the privacy policy).
  await db.prepare("DELETE FROM reports WHERE created_at < datetime('now', '-12 months')").run();
}
