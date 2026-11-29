import { NextResponse, type NextRequest } from "next/server";

// レイアウトが「いまのパス」と言語指定を知るための、軽い中継（DB には触れない）
export function middleware(req: NextRequest) {
  const headers = new Headers(req.headers);
  headers.set("x-ida-path", req.nextUrl.pathname);
  headers.set("x-ida-lang", req.nextUrl.searchParams.get("lang") ?? "");
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/((?!_next/|api/|icon|apple-touch-icon|manifest|robots.txt|sitemap.xml|favicon).*)"],
};
