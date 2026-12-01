// 只做三件事：返回打包进来的静态文件（public/）、加安全响应头、预览站 noindex。不读写任何用户数据。
import { FILES } from "./assets.gen.js";

const CSP = [
  "default-src 'self'",
  "script-src 'self' https://static.cloudflareinsights.com",
  "connect-src 'self' https://cloudflareinsights.com",
  "img-src 'self' data: blob:",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ");

const cache = new Map();
function body(path) {
  const f = FILES[path];
  if (!f) return null;
  if (!f.bin) return f.body;
  if (!cache.has(path)) cache.set(path, Uint8Array.from(atob(f.body), (c) => c.charCodeAt(0)));
  return cache.get(path);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const preview = env.ENVIRONMENT !== "production";
    const headers = new Headers({
      "Content-Security-Policy": CSP,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",
    });
    if (preview) headers.set("X-Robots-Tag", "noindex, nofollow");
    if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method Not Allowed", { status: 405, headers });
    if (url.pathname === "/robots.txt") {
      headers.set("Content-Type", "text/plain; charset=utf-8");
      return new Response(preview ? "User-agent: *\nDisallow: /\n" : "User-agent: *\nAllow: /\n", { headers });
    }
    let path = url.pathname === "/" || url.pathname === "/index.html" ? "/index.html" : url.pathname;
    let status = 200;
    if (!FILES[path]) { path = "/404.html"; status = 404; }
    const f = FILES[path];
    headers.set("Content-Type", f.type);
    headers.set("Cache-Control", path.startsWith("/fonts/") && path.endsWith(".woff2") ? "public, max-age=31536000, immutable" : "public, max-age=300");
    return new Response(request.method === "HEAD" ? null : body(path), { status, headers });
  },
};
