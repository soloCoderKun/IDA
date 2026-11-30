import { NextResponse, type NextRequest } from "next/server";

// レイアウトが「いまのパス」と言語指定を知るための、軽い中継（DB には触れない）。
// ?lang=ja|en|zh が付いていたら、その言語を cookie（ida_lang）に覚える。
// 言語別の URL を持つ公開ページ（/about・/privacy・/terms）以外では、?lang= を外した URL に戻す。

const LOCALES = ["ja", "en", "zh"];
const LANG_URL_PAGES = ["/about", "/privacy", "/terms"];
const YEAR = 60 * 60 * 24 * 365;

export function middleware(req: NextRequest) {
  const lang = req.nextUrl.searchParams.get("lang");
  const valid = lang && LOCALES.includes(lang) ? lang : null;
  if (valid && !LANG_URL_PAGES.includes(req.nextUrl.pathname) && req.method === "GET") {
    const url = req.nextUrl.clone();
    url.searchParams.delete("lang");
    const res = NextResponse.redirect(url, 303);
    res.cookies.set("ida_lang", valid, { path: "/", maxAge: YEAR, sameSite: "lax" });
    return res;
  }
  const headers = new Headers(req.headers);
  headers.set("x-ida-path", req.nextUrl.pathname);
  headers.set("x-ida-lang", valid ?? "");
  const res = NextResponse.next({ request: { headers } });
  if (valid && req.cookies.get("ida_lang")?.value !== valid) res.cookies.set("ida_lang", valid, { path: "/", maxAge: YEAR, sameSite: "lax" });
  return res;
}

export const config = {
  matcher: ["/((?!_next/|api/|fonts/|icon|apple-touch-icon|manifest|robots.txt|sitemap.xml|favicon).*)"],
};
