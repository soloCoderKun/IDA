// public/ 的静态文件（打包在 Worker 里，见 scripts/static.mjs）。响应头与原来的 public/_headers 一致。
import { STATIC } from "./static.gen";

const TYPES: Record<string, string> = {
  html: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  mjs: "text/javascript; charset=utf-8",
  woff2: "font/woff2",
  wasm: "application/wasm",
  bcmap: "application/octet-stream",
  pfb: "application/octet-stream",
  ttf: "font/ttf",
  icc: "application/vnd.iccprofile",
  svg: "image/svg+xml",
};
const PAGE_CSP =
  "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; img-src 'self' blob: data:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
export const CONSOLE_CSP =
  "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; img-src 'self' blob: data:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'self' blob:; frame-src blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

function headersFor(path: string): Record<string, string> {
  const ext = path.slice(path.lastIndexOf(".") + 1);
  const base = { "Content-Type": TYPES[ext] ?? "application/octet-stream", "X-Content-Type-Options": "nosniff" };
  if (path.startsWith("/vendor/")) return { ...base, "Cache-Control": "public, max-age=86400" };
  if (path.startsWith("/fonts/"))
    return { ...base, "Cache-Control": "public, max-age=31536000, immutable", "Access-Control-Allow-Origin": "*" };
  if (path.startsWith("/shared/")) return { ...base, "Cache-Control": "no-cache" };
  // 签署页与测试台：不缓存，严格 CSP，不给搜索引擎
  return {
    ...base,
    "Cache-Control": "no-store",
    "Content-Security-Policy": path.startsWith("/console/") ? CONSOLE_CSP : PAGE_CSP,
    "Referrer-Policy": "no-referrer",
    "X-Frame-Options": "DENY",
    "X-Robots-Tag": "noindex, nofollow",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  };
}

/** 不在包里、放在 R2 static/ 下的文件（体积原因，见 scripts/static.mjs）。 */
export async function r2Static(bucket: R2Bucket, pathname: string): Promise<Response | null> {
  if (!/^\/vendor\/pdfjs\/standard_fonts\/[\w.-]+$/.test(pathname)) return null;
  const object = await bucket.get(`static${pathname}`);
  if (!object) return null;
  return new Response(object.body, { headers: headersFor(pathname) });
}

/** 找不到返回 null。目录（/sign、/sign/）给 index.html，不带斜杠的先跳转。 */
// 演示环境：签署页和测试台顶部加「演示版、无法律效力」的提示（文字由页面脚本按语言换）。
const DEMO_BANNER =
  '<p class="demo" role="note" data-t="demoNotice">デモ版です。この環境の署名・タイムスタンプはテスト用で、法的な効力はありません。</p>';

export function staticFile(pathname: string, method: string, demo = false): Response | null {
  if (method !== "GET" && method !== "HEAD") return null;
  if (STATIC[`${pathname}/index.html`]) return new Response(null, { status: 308, headers: { Location: `${pathname}/`, "Cache-Control": "no-store" } });
  const path = pathname.endsWith("/") ? `${pathname}index.html` : pathname;
  const body = STATIC[path];
  if (!body) return null;
  const out = typeof body === "string" && path.endsWith(".html") ? body.replace("<!--DEMO-->", demo ? DEMO_BANNER : "") : body;
  return new Response(method === "HEAD" ? null : out, { headers: headersFor(path) });
}
