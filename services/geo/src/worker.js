// Attention Alpha GEO — free AI-search visibility report.
// Routes: /, /ja, /zh (landing) · {lang}/report?url= (report) · POST /contact (lead form)
//         /robots.txt /llms.txt /sitemap.xml /favicon.svg /healthz
import { EmailMessage } from "cloudflare:email";
import { analyze } from "./analyze.js";
import { buildLeadMail } from "./mail.js";
import { checkUrl, normalizeInput } from "./ssrf.js";
import { hit, prune } from "./ratelimit.js";
import { FONT_FILES, FONT_CSS } from "./fonts/index.js";
import { UI, LANGS } from "./i18n.js";
import { PLAN_IDS } from "./i18n-sales.js";
import { renderHome, renderReport, renderMessage, renderPrivacy, renderContact, FAVICON, esc, prefix } from "./page.js";

const CACHE_TTL = 3600; // seconds a computed report is reused (no page content, just the result)
const ANALYZE_DEADLINE = 25000;

const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self' https://cloudflareinsights.com; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";

function headers(env, type, extra = {}) {
  return {
    "content-type": type,
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
    "x-frame-options": "DENY",
    "content-security-policy": CSP,
    "permissions-policy": "camera=(), microphone=(), geolocation=()",
    ...(env.ENVIRONMENT === "preview" ? { "x-robots-tag": "noindex, nofollow" } : {}),
    ...extra,
  };
}
const html = (env, body, status = 200, extra = {}) => new Response(body, { status, headers: headers(env, "text/html; charset=utf-8", { "cache-control": "no-store", ...extra }) });

function negotiate(request) {
  const c = /(?:^|;\s*)geo_lang=(en|ja|zh)/.exec(request.headers.get("cookie") || "");
  if (c) return c[1];
  const first = (request.headers.get("accept-language") || "").toLowerCase().split(",")[0].trim();
  if (first.startsWith("ja")) return "ja";
  if (first.startsWith("zh")) return "zh";
  return "en";
}
const langCookie = (lang) => `geo_lang=${lang}; Path=/; Max-Age=31536000; SameSite=Lax; Secure`;

function errorText(lang, e) {
  const t = UI[lang].err;
  let code = e?.code && t[e.code] ? e.code : "generic";
  if (code === "status" && [401, 403, 429, 503].includes(Number(e.detail))) code = "refused";
  return t[code].replace("{status}", esc(e?.detail ?? "")).replace("{type}", esc(e?.detail ?? ""));
}

async function getReport(request, env, ctx, lang, rawUrl, origin) {
  const allowLocal = env.ALLOW_LOCAL_TARGETS === "1"; // e2e tests only; never set in wrangler.jsonc
  const input = normalizeInput(rawUrl);
  const check = checkUrl(input, { allowLocal });
  if (!check.ok) throw Object.assign(new Error("x"), { code: check.reason === "invalid" ? "invalid" : "blocked", http: 400 });
  const target = check.url.href;

  const cache = globalThis.caches?.default;
  const cacheKey = new Request(`${origin}/__cache/v3?u=${encodeURIComponent(target)}`);
  if (cache && !allowLocal) {
    const hitRes = await cache.match(cacheKey);
    if (hitRes) return { result: await hitRes.json(), cached: true };
  }

  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const rl = await hit(env.DB, { salt: env.RL_SALT || "dev-salt", scope: "report", ip });
  if (!rl.ok) throw Object.assign(new Error("rate"), { code: "rate", http: 429 });

  const result = await Promise.race([
    analyze(target, { allowLocal }),
    new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error("deadline"), { code: "timeout" })), ANALYZE_DEADLINE)),
  ]);
  if (cache && !allowLocal) {
    ctx.waitUntil(cache.put(cacheKey, new Response(JSON.stringify(result), { headers: { "content-type": "application/json", "cache-control": `max-age=${CACHE_TTL}` } })));
  }
  if (env.DB) {
    ctx.waitUntil(env.DB.prepare("INSERT INTO reports (domain, score, lang) VALUES (?, ?, ?)").bind(result.page.host, result.score.total, lang).run().catch(() => {}));
    if (Math.random() < 0.05) ctx.waitUntil(prune(env.DB).catch(() => {}));
  }
  return { result, cached: false };
}

const EMAIL_RE = /^[^\s@<>()\[\],;:"]{1,64}@[^\s@<>()\[\],;:"]+\.[a-z]{2,}$/i;
const clip = (v, n) => String(v ?? "").replace(/\u0000/g, "").trim().slice(0, n);

async function handleContact(request, env, ctx) {
  const wantsJson = (request.headers.get("accept") || "").includes("application/json");
  const url = new URL(request.url);
  const originHdr = request.headers.get("origin");
  let form;
  try { form = await request.formData(); } catch { form = new FormData(); }
  const lang = LANGS.includes(form.get("lang")) ? form.get("lang") : negotiate(request);
  const t = UI[lang];
  const reply = (ok, message, status = 200) => wantsJson
    ? new Response(JSON.stringify({ ok, message }), { status, headers: headers(env, "application/json; charset=utf-8", { "cache-control": "no-store" }) })
    : html(env, renderMessage(lang, { origin: url.origin, title: ok ? t.sentTitle : "—", text: message }), status);

  if (originHdr && new URL(originHdr).host !== url.host) return reply(false, t.err.generic, 403);
  if (clip(form.get("fax"), 10)) return reply(true, t.sent); // honeypot: pretend success
  const lead = {
    name: clip(form.get("name"), 100),
    email: clip(form.get("email"), 200),
    company: clip(form.get("company"), 150),
    website: clip(form.get("website"), 300),
    message: clip(form.get("message"), 3000),
    score: Number.parseInt(form.get("score"), 10),
    plans: [...new Set(form.getAll("plans").map(String))].filter((p) => PLAN_IDS.includes(p)).join(","),
    time: clip(form.get("time"), 200),
  };
  if (!lead.name || !EMAIL_RE.test(lead.email)) return reply(false, t.err.lead_invalid, 400);
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const rl = await hit(env.DB, { salt: env.RL_SALT || "dev-salt", scope: "lead", ip });
  if (!rl.ok) return reply(false, t.err.lead_rate, 429);
  if (!env.DB) return reply(false, t.err.generic, 500);
  const row = await env.DB.prepare("INSERT INTO leads (name, email, company, website, message, lang, score, plans, preferred_time) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id")
    .bind(lead.name, lead.email, lead.company || null, lead.website || null, lead.message || null, lang, Number.isFinite(lead.score) ? lead.score : null, lead.plans || null, lead.time || null).first();
  // Notify by email in the background. D1 is the source of truth; a failed send never fails the submission.
  ctx.waitUntil(notifyLead(env, { ...lead, id: row?.id, lang }));
  return reply(true, t.sent);
}

async function notifyLead(env, lead) {
  if (!env.MAIL) return; // no binding (local dev): leave mail_ok NULL
  let ok = 1, error = null;
  try {
    const m = buildLeadMail(lead, { env: env.ENVIRONMENT });
    await env.MAIL.send(new EmailMessage(m.from, m.to, m.raw));
  } catch (e) {
    ok = 0; error = String(e?.message || e).slice(0, 500);
    console.error("lead mail failed", lead.id, error);
  }
  try { await env.DB.prepare("UPDATE leads SET mail_ok = ?, mail_error = ? WHERE id = ?").bind(ok, error, lead.id).run(); } catch {}
}

function siteFiles(path, origin, env) {
  const text = (body, type = "text/plain; charset=utf-8") => new Response(body, { headers: headers(env, type, { "cache-control": "public, max-age=3600" }) });
  if (path === "/robots.txt") {
    if (env.ENVIRONMENT === "preview") return text("User-agent: *\nDisallow: /\n");
    return text(`# Attention Alpha GEO\nUser-agent: *\nAllow: /\nDisallow: /report\nDisallow: /ja/report\nDisallow: /zh/report\n\nSitemap: ${origin}/sitemap.xml\n`);
  }
  if (path === "/sitemap.xml") {
    const urls = ["", "/contact", "/privacy"].flatMap((pg) => LANGS.map((cur) => `<url><loc>${origin}${prefix(cur) + pg || "/"}</loc>${LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l === "zh" ? "zh-Hans" : l}" href="${origin}${prefix(l) + pg || "/"}"/>`).join("")}</url>`)).join("");
    return text(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls}</urlset>\n`, "application/xml; charset=utf-8");
  }
  if (path === "/llms.txt") {
    return text(`# Attention Alpha GEO\n\n> A free, rule-based report on how visible a website is to AI search engines (ChatGPT, Claude, Perplexity, Google AI). Made by Attention Alpha, an AI lab and studio in Tokyo.\n\n## Pages\n- [GEO report (English)](${origin}/): enter a URL, get a score out of 100 and fixes\n- [GEO 診断（日本語）](${origin}/ja): 日本語版\n- [GEO 报告（中文）](${origin}/zh): 中文版\n\n## About\n- [Attention Alpha](https://attention-alpha.com/): the company behind this tool, including SEO & GEO studio services\n`, "text/markdown; charset=utf-8");
  }
  if (path.startsWith("/fonts/")) {
    const name = path.slice(7);
    const immutable = { "cache-control": "public, max-age=31536000, immutable", "access-control-allow-origin": "*" };
    if (FONT_CSS[name]) return new Response(FONT_CSS[name], { headers: headers(env, "text/css; charset=utf-8", immutable) });
    if (FONT_FILES[name]) return new Response(FONT_FILES[name], { headers: headers(env, "font/woff2", immutable) });
  }
  if (path === "/favicon.svg") return new Response(FAVICON, { headers: headers(env, "image/svg+xml", { "cache-control": "public, max-age=86400" }) });
  if (path === "/healthz") return text("ok");
  return null;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = url.origin;
    let path = url.pathname.replace(/\/+$/, "") || "/";

    if (request.method === "POST" && path === "/contact") return handleContact(request, env, ctx);
    if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405, headers: { allow: "GET, HEAD, POST" } });

    const file = siteFiles(path, origin, env);
    if (file) return file;

    // Language: path (/en, /ja, /zh) > ?lang= > geo_lang cookie > Accept-Language.
    // An explicit choice (path or ?lang=) is remembered in the cookie for a year. /en is served directly
    // (no redirect) with its canonical pointing at the unprefixed URL.
    let lang = "en", extra = {};
    const m = /^\/(en|ja|zh)(\/.*)?$/.exec(path);
    const q = url.searchParams.get("lang");
    if (m) { lang = m[1]; path = m[2] || "/"; extra = { "set-cookie": langCookie(lang) }; }
    else if (LANGS.includes(q)) { lang = q; extra = { "set-cookie": langCookie(lang) }; }
    else {
      const pref = negotiate(request);
      if (pref !== "en" && (path === "/" || path === "/report" || path === "/privacy" || path === "/contact")) {
        return new Response(null, { status: 302, headers: { location: `/${pref}${path === "/" ? "" : path}${url.search}`, vary: "Accept-Language, Cookie", "cache-control": "no-store" } });
      }
    }

    if (path === "/") return html(env, renderHome(lang, { origin }), 200, { vary: "Accept-Language, Cookie", ...extra });

    if (path === "/contact") {
      const score = Number.parseInt(url.searchParams.get("score"), 10);
      const plans = url.searchParams.getAll("plan").filter((p) => PLAN_IDS.includes(p));
      return html(env, renderContact(lang, { origin, website: (url.searchParams.get("url") || "").slice(0, 300), score: Number.isFinite(score) && score >= 0 && score <= 100 ? score : "", plans }), 200, extra);
    }
    if (path === "/privacy") return html(env, renderPrivacy(lang, { origin }), 200, { "cache-control": "public, max-age=3600", ...extra });

    if (path === "/report") {
      const raw = url.searchParams.get("url") || "";
      if (!raw.trim()) return Response.redirect(`${origin}${prefix(lang) || "/"}`, 302);
      try {
        const { result, cached } = await getReport(request, env, ctx, lang, raw, origin);
        if (url.searchParams.get("format") === "json") {
          return new Response(JSON.stringify({ ...result, cached }), { headers: headers(env, "application/json; charset=utf-8", { "cache-control": "no-store", "access-control-allow-origin": "*" }) });
        }
        const q = `?url=${encodeURIComponent(raw)}`;
        return html(env, renderReport(lang, result, { origin, query: esc(q) }), 200, extra);
      } catch (e) {
        const status = e?.http || (e?.code === "status" || e?.code === "not_html" ? 422 : 502);
        return html(env, renderHome(lang, { origin, value: raw, error: errorText(lang, e) }), status, extra);
      }
    }

    const t = UI[lang];
    return html(env, renderMessage(lang, { origin, title: "404", text: t.err.generic.replace(/.*/, lang === "ja" ? "ページが見つかりません。" : lang === "zh" ? "页面不存在。" : "Page not found.") }), 404);
  },
};
