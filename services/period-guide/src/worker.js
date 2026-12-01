// 只做三件事：转发静态文件、加安全响应头、预览站 noindex。不读写任何用户数据。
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const preview = env.ENVIRONMENT !== "production";
    if (url.pathname === "/robots.txt") {
      const body = preview ? "User-agent: *\nDisallow: /\n" : "User-agent: *\nAllow: /\n";
      return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
    }
    const res = await env.ASSETS.fetch(request);
    const out = new Response(res.body, res);
    const h = out.headers;
    h.set("Content-Security-Policy", CSP);
    h.set("X-Content-Type-Options", "nosniff");
    h.set("Referrer-Policy", "strict-origin-when-cross-origin");
    h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), interest-cohort=()");
    if (preview) h.set("X-Robots-Tag", "noindex, nofollow");
    if (/^\/fonts\/.+\.woff2$/.test(url.pathname)) h.set("Cache-Control", "public, max-age=31536000, immutable");
    return out;
  },
};
