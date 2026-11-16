import { cookies } from "next/headers";
import { createHash, randomBytes } from "node:crypto";
import { one, run, now } from "./db.ts";
import { getUser, type User } from "./users.ts";

const COOKIE = "ida_session";
const TTL_MS = 1000 * 60 * 60 * 24 * 30;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSessionToken(userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await run(
    "INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
    hash(token),
    userId,
    now(),
    now() + TTL_MS,
  );
  return token;
}

export async function startSession(userId: string) {
  const token = await createSessionToken(userId);
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.IDA_INSECURE_COOKIE !== "1",
    path: "/",
    maxAge: TTL_MS / 1000,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await run("DELETE FROM sessions WHERE token_hash = ?", hash(token));
  jar.delete(COOKIE);
}

export async function userFromToken(token: string | undefined): Promise<User | null> {
  if (!token) return null;
  const s = await one<{ user_id: string; expires_at: number }>(
    "SELECT user_id, expires_at FROM sessions WHERE token_hash = ?",
    hash(token),
  );
  if (!s || s.expires_at < now()) return null;
  return (await getUser(s.user_id)) ?? null;
}

/** 現在のログインユーザー（なければ null） */
export async function currentUser(): Promise<User | null> {
  const jar = await cookies();
  return userFromToken(jar.get(COOKIE)?.value);
}

export class AuthError extends Error {
  constructor() {
    super("unauthorized");
  }
}

export async function requireUser(): Promise<User> {
  const u = await currentUser();
  if (!u) throw new AuthError();
  return u;
}
