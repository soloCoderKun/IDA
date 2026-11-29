import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { userFromToken } from "./auth.ts";
import type { User } from "./users.ts";

export const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "cache-control": "no-store" } });

/** API 用：セッションのユーザー。未ログインは null */
export async function apiUser(): Promise<User | null> {
  const jar = await cookies();
  return userFromToken(jar.get("ida_session")?.value);
}

/** 状態を変える API は同一オリジンからのみ受け付ける（CSRF 対策） */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return req.headers.get("sec-fetch-site") === "same-origin";
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}

/** 利用者の IP（Cloudflare では cf-connecting-ip）。利用額の上限を IP ごとに数えるためだけに使う */
export function clientIp(h: Headers): string | null {
  return h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? null;
}
