import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import { one, run, now } from "./db.ts";
import { getUser, type User } from "./users.ts";
import { TERMS_VERSION } from "./i18n/legal.ts";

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

/**
 * サーバーアクション用。セッションが切れていたら（例：デモデータのリセットで消えた）
 * 例外で落とさず、ログインし直す画面へ案内する。
 */
export async function requireUser(): Promise<User> {
  const u = await currentUser();
  if (!u) {
    const demo = process.env.IDA_DEMO_MODE !== "off";
    redirect(demo ? "/demo?expired=1" : "/join?error=session");
  }
  // 同意前は、AI への送信を含む操作をさせない
  if (!u.isFictional && u.termsVersion !== TERMS_VERSION) redirect("/consent");
  return u;
}
