// Per-IP daily limits stored in D1. We never store the IP: only a salted SHA-256
// of (day, scope, ip). The day is part of the hash, so keys cannot be linked across days.
import { LIMITS } from "./config.js";

export const today = (now = new Date()) => now.toISOString().slice(0, 10);

export async function sha256hex(text, bytes = 32) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].slice(0, bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const hashKey = (salt, day, scope, ip) => sha256hex(`${salt}|${day}|${scope}|${ip}`, 16);

/** Count one use. Returns { ok, count, limit }. Without a database it always allows. */
export async function hit(db, { salt, scope, ip, limit = LIMITS[scope] ?? 10, now = new Date() }) {
  if (!db) return { ok: true, count: 0, limit };
  const day = today(now);
  const key = await hashKey(salt, day, scope, ip);
  const row = await db
    .prepare("INSERT INTO usage (key, day, count) VALUES (?, ?, 1) ON CONFLICT (key, day) DO UPDATE SET count = count + 1 RETURNING count")
    .bind(key, day).first();
  const count = row?.count ?? 1;
  return { ok: count <= limit, count, limit };
}

/** Drop old counters and pages unused for 12 months (see the privacy policy). Run occasionally. */
export async function prune(db, now = new Date()) {
  if (!db) return;
  const y = today(new Date(now.getTime() - 86400000));
  await db.batch([
    db.prepare("DELETE FROM usage WHERE day < ?").bind(y),
    db.prepare("DELETE FROM ratings WHERE profile_id IN (SELECT id FROM profiles WHERE last_seen < datetime('now', '-12 months'))"),
    db.prepare("DELETE FROM profiles WHERE last_seen < datetime('now', '-12 months')"),
  ]);
}
