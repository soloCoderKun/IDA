// Friend-rated personality test. Cloudflare Worker + D1. No LLM calls.
// Routes:
//   /                       → redirect to /zh | /ja | /en (cookie, then Accept-Language)
//   /{lang}                 home            /{lang}/game | /{lang}/classic   self test (GET form, POST create)
//   /me/{ownerKey}          private owner page (+ POST /email, /research, /delete)
//   /f/{id}                 friend rates / guesses (GET form, POST submit), /f/{id}/thanks, POST /f/{id}/name (opt-in board)
//   /{lang}/research|privacy|terms, /stats (needs STATS_KEY), /api/ev (usage beacons)
//   /app.js /style.css /fonts.css /fonts/* /og/{lang}.jpg /favicon.svg /robots.txt /sitemap.xml /healthz
import { LANGS, DEFAULT_LANG, UNLOCK_MIN, HIDDEN_MIN, MAX_RATINGS, COOKIE, CHANNELS } from "./config.js";
import { UI } from "./i18n.js";
import { score, typeOf, parseAnswers, compare, gameScore, parseChoices, matchRate, classicMatch, hiddenTitle, SELF_QUESTIONS } from "./quiz.js";
import { hit, prune, sha256hex, today } from "./ratelimit.js";
import { qrMatrix } from "./qr.js";
import { cleanNickname } from "./util.js";
import { FONT_FILES, FONT_CSS, FONT_VERSION } from "./fonts/index.js";
import { OG_FILES } from "./og/index.js";
import { CSS } from "./style.js";
import APP_JS from "./app.client.js";
import { renderHome, renderStart, renderMe, renderRate, renderThanks, renderDoc, renderMessage, renderStats, FAVICON } from "./page.js";

const hash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
const ASSET_V = hash(CSS + APP_JS);

const CSP = "default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self' https://cloudflareinsights.com; form-action 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'";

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
function html(env, body, { status = 200, cookies = [], extra = {} } = {}) {
  const h = new Headers(headers(env, "text/html; charset=utf-8", { "cache-control": "no-store", ...extra }));
  for (const c of cookies) h.append("set-cookie", c);
  return new Response(body, { status, headers: h });
}
function redirect(to, cookies = [], status = 303) {
  const h = new Headers({ location: to, "cache-control": "no-store" });
  for (const c of cookies) h.append("set-cookie", c);
  return new Response(null, { status, headers: h });
}
const asset = (env, body, type, immutable = true) => new Response(body, { headers: headers(env, type, { "cache-control": immutable ? "public, max-age=31536000, immutable" : "public, max-age=3600" }) });

const cookieOf = (request, name) => {
  const m = new RegExp(`(?:^|;\\s*)${name}=([^;]*)`).exec(request.headers.get("cookie") || "");
  return m ? decodeURIComponent(m[1]) : null;
};
const setCookie = (name, value, maxAge = 31536000, httpOnly = true) => `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; SameSite=Lax; Secure${httpOnly ? "; HttpOnly" : ""}`;

function negotiate(request) {
  const c = cookieOf(request, COOKIE.lang);
  if (LANGS.includes(c)) return c;
  const al = (request.headers.get("accept-language") || "").toLowerCase();
  for (const part of al.split(",")) {
    const tag = part.split(";")[0].trim();
    if (tag.startsWith("zh")) return "zh";
    if (tag.startsWith("ja")) return "ja";
    if (tag.startsWith("en")) return "en";
  }
  return DEFAULT_LANG;
}

const B62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
function randomId(len) {
  const bytes = crypto.getRandomValues(new Uint8Array(len * 2));
  let s = "";
  for (const b of bytes) { if (b < 248) s += B62[b % 62]; if (s.length === len) break; }
  return s.length === len ? s : randomId(len);
}
const ID_RE = /^[0-9A-Za-z]{8}$/;
const KEY_RE = /^[0-9A-Za-z]{32}$/;


const METRICS = new Set(["share_invite", "copy_link", "copy_text", "copy_owner", "share_card_a", "share_card_b", "card_invite", "card_share", "start_friend", "tell_owner", "card_save", "combine"]);
function count(env, ctx, metric) {
  if (!env.DB) return;
  ctx.waitUntil(env.DB.prepare("INSERT INTO daily (day, metric, n) VALUES (?, ?, 1) ON CONFLICT (day, metric) DO UPDATE SET n = n + 1").bind(today(), metric).run().catch(() => {}));
}

const ipOf = (request) => request.headers.get("cf-connecting-ip") || "unknown";
const salt = (env) => env.RL_SALT || "dev-salt";
function sameOrigin(request) {
  const o = request.headers.get("origin");
  if (!o) return true; // older browsers / no-JS posts without Origin; protected by SameSite cookies + rate limits
  try { return new URL(o).host === new URL(request.url).host; } catch { return false; }
}

async function loadProfileById(env, id) {
  if (!env.DB || !ID_RE.test(id)) return null;
  return env.DB.prepare("SELECT * FROM profiles WHERE id = ?").bind(id).first();
}
async function loadProfileByKey(env, key) {
  if (!env.DB || !KEY_RE.test(key)) return null;
  return env.DB.prepare("SELECT * FROM profiles WHERE owner_hash = ?").bind(await sha256hex(key)).first();
}
const parseProfile = (p) => ({ ...p, pct: JSON.parse(p.pct), adjectives: p.adjectives ? p.adjectives.split(",") : [], choices: p.choices ? JSON.parse(p.choices) : null });

function makeCtx(env, request, lang, extra = {}) {
  const url = new URL(request.url);
  return { lang, env, origin: url.origin, canonicalOrigin: env.CANONICAL_ORIGIN || "", assetV: ASSET_V, fontV: FONT_VERSION, path: url.pathname, ...extra };
}
const publicOrigin = (env, request) => env.CANONICAL_ORIGIN || new URL(request.url).origin;

// ---------- Handlers ----------

async function createProfile(request, env, ctx, lang, mode) {
  if (!sameOrigin(request)) return new Response("Forbidden", { status: 403 });
  let form;
  try { form = await request.formData(); } catch { form = new FormData(); }
  const c = makeCtx(env, request, lang);
  if (String(form.get("website") || "")) return redirect(`/${lang}`); // honeypot
  const nickname = cleanNickname(form.get("nickname"));
  const game = mode === "game";
  const parsed = game ? parseChoices((k) => form.get(k)) : parseAnswers((k) => form.get(k), (k) => form.getAll(k), SELF_QUESTIONS);
  const retry = (code) => html(env, renderStart(c, { mode, error: code, nickname: String(form.get("nickname") || "").slice(0, 20) }), { status: 400 });
  if (!nickname) return retry("nickname");
  if (!parsed.ok) return retry(parsed.error);
  if (!env.DB) return retry("generic");
  const rl = await hit(env.DB, { salt: salt(env), scope: "self", ip: ipOf(request) });
  if (!rl.ok) return html(env, renderMessage(c, { title: UI[lang].err.rate, home: false }), { status: 429 });

  const pct = game ? gameScore(parsed.choices) : score(parsed.answers);
  const type = typeOf(pct);
  const key = randomId(32);
  const id = randomId(8);
  const refCookie = cookieOf(request, COOKIE.ref);
  const ref = refCookie && ID_RE.test(refCookie) ? refCookie : form.get("via") === "rate" ? "rate" : null;
  await env.DB.prepare("INSERT INTO profiles (id, owner_hash, nickname, lang, pct, type, adjectives, ref, mode, choices) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(id, await sha256hex(key), nickname, lang, JSON.stringify(pct), type, game ? "" : parsed.adjectives.join(","), ref, mode, game ? JSON.stringify(parsed.choices) : null).run();
  count(env, ctx, `finish_self:${mode}`);
  if (ref) count(env, ctx, "friend_to_self");
  if (Math.random() < 0.02) ctx.waitUntil(prune(env.DB).catch(() => {}));
  return redirect(`/me/${key}?new=1`, [setCookie(COOKIE.owner, key), setCookie(COOKIE.ref, "", 0), setCookie(COOKIE.lang, lang, 31536000, false)]);
}

async function ownerPage(request, env, ctx, key, sub) {
  const url = new URL(request.url);
  const row = await loadProfileByKey(env, key);
  const qLang = url.searchParams.get("lang");
  const lang = LANGS.includes(qLang) ? qLang : LANGS.includes(cookieOf(request, COOKIE.lang)) ? cookieOf(request, COOKIE.lang) : row?.lang || negotiate(request);
  const c = makeCtx(env, request, lang, { token: key });
  const noRef = { "referrer-policy": "no-referrer" };
  if (!row) return html(env, renderMessage(c, { title: UI[lang].err.gone }), { status: 404, extra: noRef });

  if (request.method === "POST") {
    // This page sends "Referrer-Policy: no-referrer", so browsers post its forms with "Origin: null".
    // The secret key in the URL already authorises the owner, so a null origin is accepted here.
    if (!sameOrigin(request) && request.headers.get("origin") !== "null") return new Response("Forbidden", { status: 403 });
    let form;
    try { form = await request.formData(); } catch { form = new FormData(); }
    if (sub === "delete") {
      await env.DB.batch([
        env.DB.prepare("DELETE FROM ratings WHERE profile_id = ?").bind(row.id),
        env.DB.prepare("DELETE FROM research WHERE profile_id = ?").bind(row.id),
        env.DB.prepare("DELETE FROM profiles WHERE id = ?").bind(row.id),
      ]);
      return html(env, renderMessage(c, { title: UI[lang].deleted }), { cookies: [setCookie(COOKIE.owner, "", 0)], extra: noRef });
    }
    if (sub === "email") {
      const rl = await hit(env.DB, { salt: salt(env), scope: "email", ip: ipOf(request) });
      if (!rl.ok) return html(env, renderMessage(c, { title: UI[lang].err.rate, home: false }), { status: 429, extra: noRef });
      const email = String(form.get("email") || "").trim().slice(0, 200);
      const valid = /^[^\s@<>()[\],;:"]{1,64}@[^\s@<>()[\],;:"]+\.[a-z]{2,}$/i.test(email);
      if (email && !valid) return redirect(`/me/${key}`);
      await env.DB.prepare("UPDATE profiles SET email = ? WHERE id = ?").bind(email || null, row.id).run();
      return redirect(`/me/${key}${email ? "?saved=1" : ""}`);
    }
    if (sub === "research") {
      // Opt-in only. Turning it off deletes the snapshot right away.
      const on = form.get("research") === "1" ? 1 : 0;
      const stmts = [env.DB.prepare("UPDATE profiles SET research_ok = ? WHERE id = ?").bind(on, row.id)];
      if (!on) stmts.push(env.DB.prepare("DELETE FROM research WHERE profile_id = ?").bind(row.id));
      await env.DB.batch(stmts);
      return redirect(`/me/${key}${on ? "?research=1" : ""}`);
    }
    return new Response("Not found", { status: 404 });
  }

  const profile = parseProfile(row);
  let cmp = null;
  let board = [], avgMatch = null, hidden = null;
  if (profile.rating_count >= UNLOCK_MIN) {
    const { results } = await env.DB.prepare("SELECT pct, adjectives, match, public_name FROM ratings WHERE profile_id = ?").bind(row.id).all();
    cmp = compare(profile, results.map((r) => ({ pct: JSON.parse(r.pct), adjectives: r.adjectives ? r.adjectives.split(",") : [] })));
    const matches = results.map((r) => r.match).filter((m) => m != null);
    // Average match is shown as a number (user decision); see README "Known limitations".
    if (matches.length) avgMatch = Math.round(matches.reduce((a, b) => a + b, 0) / matches.length);
    board = results.filter((r) => r.public_name && r.match != null).map((r) => ({ name: r.public_name, match: r.match })).sort((a, b) => b.match - a.match).slice(0, 10);
    hidden = hiddenTitle({ n: results.length, min: HIDDEN_MIN, filter: cmp.filter, raterTypes: cmp.raterTypes });
    if (profile.research_ok) ctx.waitUntil(saveResearch(env, profile, cmp, avgMatch).catch(() => {}));
  }
  ctx.waitUntil(env.DB.prepare("UPDATE profiles SET last_seen = datetime('now') WHERE id = ?").bind(row.id).run().catch(() => {}));
  const origin = publicOrigin(env, request);
  const inviteBase = `${origin}/f/${row.id}`;
  c.homeQr = qrMatrix(`${origin}/${lang}?ch=card`);
  const body = renderMe(c, { profile, cmp, board, avgMatch, hidden, inviteBase, ownerUrl: `${origin}/me/${key}`, qr: qrMatrix(`${inviteBase}?ch=qr`), isNew: url.searchParams.has("new"), emailSaved: url.searchParams.has("saved"), researchSaved: url.searchParams.has("research") });
  const cookies = [setCookie(COOKIE.owner, key)];
  if (LANGS.includes(qLang)) cookies.push(setCookie(COOKIE.lang, qLang, 31536000, false));
  return html(env, body, { cookies, extra: noRef });
}

/** De-identified snapshot of an unlocked report, only for owners who opted in (see PRIVACY "research"). */
function saveResearch(env, profile, cmp, avgMatch) {
  const friends = Object.fromEntries(cmp.dims.map((d) => [d.id, d.friends]));
  return env.DB.prepare(`INSERT INTO research (profile_id, updated, mode, lang, n, self_type, friend_type, filter, avg_match, self_pct, friends_pct)
    VALUES (?, date('now'), ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(profile_id) DO UPDATE SET updated = excluded.updated, mode = excluded.mode, lang = excluded.lang, n = excluded.n, self_type = excluded.self_type,
      friend_type = excluded.friend_type, filter = excluded.filter, avg_match = excluded.avg_match, self_pct = excluded.self_pct, friends_pct = excluded.friends_pct`)
    .bind(profile.id, profile.mode || "classic", profile.lang || "zh", cmp.n, profile.type, cmp.friendType, cmp.filter, avgMatch, JSON.stringify(profile.pct), JSON.stringify(friends)).run();
}

async function isOwner(request, row) {
  const k = cookieOf(request, COOKIE.owner);
  return !!(k && KEY_RE.test(k) && (await sha256hex(k)) === row.owner_hash) ? k : null;
}
const ratedList = (request) => (cookieOf(request, COOKIE.rated) || "").split(".").filter((x) => ID_RE.test(x));

async function ratePage(request, env, ctx, id, sub) {
  const url = new URL(request.url);
  const row = await loadProfileById(env, id);
  const qLang = url.searchParams.get("lang");
  let lang = LANGS.includes(qLang) ? qLang : row?.lang || negotiate(request);
  if (!row) return html(env, renderMessage(makeCtx(env, request, lang), { title: UI[lang].err.gone }), { status: 404 });
  const profile = { ...row };

  const raterCookie = cookieOf(request, COOKIE.rater);
  const myHash = raterCookie && /^[0-9A-Za-z]{24}$/.test(raterCookie) ? await sha256hex(`${salt(env)}|${raterCookie}|${id}`, 16) : null;
  if (sub === "thanks") {
    let mine = null;
    if (myHash) {
      const r = await env.DB.prepare("SELECT pct, match, public_name FROM ratings WHERE profile_id = ? AND rater_hash = ?").bind(id, myHash).first();
      if (r) mine = { match: r.match ?? classicMatch(JSON.parse(row.pct), JSON.parse(r.pct)), type: typeOf(JSON.parse(r.pct)), pct: JSON.parse(r.pct), publicName: r.public_name };
    }
    return html(env, renderThanks(makeCtx(env, request, lang), { profile, mine }));
  }
  if (sub === "name") {
    if (request.method !== "POST" || !sameOrigin(request)) return new Response("Forbidden", { status: 403 });
    let form;
    try { form = await request.formData(); } catch { form = new FormData(); }
    if (LANGS.includes(form.get("lang"))) lang = form.get("lang");
    const name = cleanNickname(form.get("name"));
    if (name && myHash) {
      const rl = await hit(env.DB, { salt: salt(env), scope: "name", ip: ipOf(request) });
      if (rl.ok) {
        const res = await env.DB.prepare("UPDATE ratings SET public_name = ? WHERE profile_id = ? AND rater_hash = ? AND public_name IS NULL").bind(name, id, myHash).run();
        if (res.meta?.changes) count(env, ctx, "board_join");
      }
    }
    return redirect(`/f/${id}/thanks?lang=${lang}`);
  }

  if (request.method === "POST") {
    if (!sameOrigin(request)) return new Response("Forbidden", { status: 403 });
    let form;
    try { form = await request.formData(); } catch { form = new FormData(); }
    if (LANGS.includes(form.get("lang"))) lang = form.get("lang");
    const c = makeCtx(env, request, lang);
    if (String(form.get("website") || "")) return redirect(`/f/${id}/thanks?lang=${lang}`); // honeypot
    const ownerKey = await isOwner(request, row);
    if (ownerKey) return html(env, renderRate({ ...c, ownerToken: ownerKey }, { profile, state: "own" }));
    if (ratedList(request).includes(id)) return html(env, renderRate(c, { profile, state: "already" }));
    const relation = String(form.get("relation") || "");
    const game = row.mode === "game";
    const parsed = game ? parseChoices((k) => form.get(k)) : parseAnswers((k) => form.get(k), (k) => form.getAll(k));
    if (!Object.keys(UI.zh.relations).includes(relation)) return html(env, renderRate(c, { profile, state: "form", error: "incomplete" }), { status: 400 });
    if (!parsed.ok) return html(env, renderRate(c, { profile, state: "form", error: parsed.error }), { status: 400 });
    if (row.rating_count >= MAX_RATINGS) return html(env, renderMessage(c, { title: UI[lang].err.full }), { status: 409 });
    const ip = ipOf(request);
    const rl1 = await hit(env.DB, { salt: salt(env), scope: "rate", ip });
    const rl2 = await hit(env.DB, { salt: salt(env), scope: `rp:${id}`, ip, limit: 3 });
    if (!rl1.ok || !rl2.ok) return html(env, renderMessage(c, { title: UI[lang].err.rate, home: false }), { status: 429 });

    const raterId = cookieOf(request, COOKIE.rater);
    const rid = raterId && /^[0-9A-Za-z]{24}$/.test(raterId) ? raterId : randomId(24);
    const raterHash = await sha256hex(`${salt(env)}|${rid}|${id}`, 16);
    const pct = game ? gameScore(parsed.choices) : score(parsed.answers);
    const match = game ? matchRate(JSON.parse(row.choices), parsed.choices) : classicMatch(JSON.parse(row.pct), pct);
    const res = await env.DB.prepare("INSERT INTO ratings (profile_id, relation, pct, adjectives, rater_hash, choices, match) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (profile_id, rater_hash) DO NOTHING")
      .bind(id, relation, JSON.stringify(pct), game ? "" : parsed.adjectives.join(","), raterHash, game ? JSON.stringify(parsed.choices) : null, match).run();
    const cookies = [setCookie(COOKIE.rater, rid), setCookie(COOKIE.rated, [id, ...ratedList(request).filter((x) => x !== id)].slice(0, 40).join(".")), setCookie(COOKIE.ref, id, 30 * 86400)];
    if (res.meta?.changes) {
      const up = await env.DB.prepare("UPDATE profiles SET rating_count = rating_count + 1 WHERE id = ? RETURNING rating_count").bind(id).first();
      count(env, ctx, "finish_friend");
      if ([1, UNLOCK_MIN, HIDDEN_MIN].includes(up?.rating_count)) count(env, ctx, `unlock_tier:${up.rating_count}`);
    }
    return redirect(`/f/${id}/thanks?lang=${lang}`, cookies);
  }

  const c = makeCtx(env, request, lang);
  const ownerKey = await isOwner(request, row);
  if (ownerKey) return html(env, renderRate({ ...c, ownerToken: ownerKey }, { profile, state: "own" }));
  if (ratedList(request).includes(id)) return html(env, renderRate(c, { profile, state: "already" }));
  count(env, ctx, "open_invite");
  const ch = url.searchParams.get("ch");
  if (CHANNELS.includes(ch)) count(env, ctx, `open_invite:${ch}`);
  ctx.waitUntil(env.DB.prepare("UPDATE profiles SET opens = opens + 1 WHERE id = ?").bind(id).run().catch(() => {}));
  const cookies = cookieOf(request, COOKIE.rater) ? [] : [setCookie(COOKIE.rater, randomId(24))];
  return html(env, renderRate({ ...c, ch: CHANNELS.includes(ch) ? ch : "" }, { profile, state: "form" }), { cookies });
}

async function stats(request, env) {
  const url = new URL(request.url);
  const key = url.searchParams.get("key") || "";
  if (!env.STATS_KEY || !env.DB) return new Response("Not found", { status: 404 });
  const a = await sha256hex(key), b = await sha256hex(env.STATS_KEY);
  if (a !== b) return new Response("Not found", { status: 404 });
  const { results: rows } = await env.DB.prepare("SELECT day, metric, n FROM daily WHERE day >= date('now', '-60 days') ORDER BY day DESC").all();
  const t = await env.DB.prepare(`SELECT
      (SELECT COUNT(*) FROM profiles) AS profiles,
      (SELECT COUNT(*) FROM ratings) AS ratings,
      (SELECT COUNT(*) FROM profiles WHERE rating_count >= ${UNLOCK_MIN}) AS unlocked,
      (SELECT COUNT(*) FROM profiles WHERE mode = 'game') AS game,
      (SELECT COUNT(*) FROM profiles WHERE mode = 'classic') AS classic,
      (SELECT ROUND(AVG(match)) FROM ratings WHERE match IS NOT NULL) AS avg_match,
      (SELECT COUNT(*) FROM ratings WHERE public_name IS NOT NULL) AS board,
      (SELECT COUNT(*) FROM profiles WHERE email IS NOT NULL) AS emails,
      (SELECT COUNT(*) FROM profiles WHERE research_ok = 1) AS research_ok,
      (SELECT COUNT(*) FROM research) AS research_rows,
      (SELECT ROUND(AVG(filter)) FROM research) AS research_filter,
      (SELECT COUNT(*) FROM profiles WHERE ref IS NOT NULL) AS converted`).first();
  return html(env, renderStats(makeCtx(env, request, "en"), { rows, totals: t }), { extra: { "referrer-policy": "no-referrer" } });
}

function siteFiles(env, request, path) {
  const origin = publicOrigin(env, request);
  if (path === "/robots.txt") {
    const body = env.ENVIRONMENT === "preview" ? "User-agent: *\nDisallow: /\n" : `User-agent: *\nDisallow: /me/\nDisallow: /f/\nDisallow: /stats\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`;
    return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
  }
  if (path === "/sitemap.xml") {
    const pages = ["", "/game", "/classic", "/research", "/privacy", "/terms"];
    const urls = pages.flatMap((p) => LANGS.map((l) => `<url><loc>${origin}/${l}${p}</loc></url>`)).join("");
    return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, { headers: { "content-type": "application/xml", "cache-control": "public, max-age=3600" } });
  }
  return null;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const method = request.method;
    try {
      // Static assets
      if (path === "/healthz") return new Response("ok");
      if (path === "/app.js") return asset(env, APP_JS, "text/javascript; charset=utf-8");
      if (path === "/style.css") return asset(env, CSS, "text/css; charset=utf-8");
      if (path === "/fonts.css") return asset(env, FONT_CSS, "text/css; charset=utf-8");
      if (path === "/favicon.svg" || path === "/favicon.ico") return asset(env, FAVICON, "image/svg+xml", false);
      if (path.startsWith("/fonts/")) {
        const f = FONT_FILES[path.slice(7)];
        return f ? asset(env, f, "font/woff2") : new Response("Not found", { status: 404 });
      }
      const og = /^\/og\/(zh|ja|en)\.jpg$/.exec(path);
      if (og && OG_FILES[og[1]]) return asset(env, OG_FILES[og[1]], "image/jpeg", false);
      const sf = siteFiles(env, request, path);
      if (sf) return sf;

      if (path === "/api/ev" && method === "POST") {
        let e = "";
        try { e = String((await request.formData()).get("e") || ""); } catch {}
        if (METRICS.has(e) && sameOrigin(request)) {
          const rl = await hit(env.DB, { salt: salt(env), scope: "ev", ip: ipOf(request) });
          if (rl.ok) count(env, ctx, e);
        }
        return new Response(null, { status: 204 });
      }
      if (path === "/stats") return stats(request, env);
      if (path === "/") return redirect(`/${negotiate(request)}`, [], 302);

      let m;
      if ((m = /^\/me\/([^/]+)(?:\/(email|research|delete))?$/.exec(path))) return ownerPage(request, env, ctx, m[1], m[2]);
      if ((m = /^\/f\/([^/]+)(?:\/(thanks|name))?$/.exec(path))) return ratePage(request, env, ctx, m[1], m[2]);

      if ((m = /^\/(zh|ja|en)\/start$/.exec(path))) return redirect(`/${m[1]}/game${url.search}`, [], 301);
      if ((m = /^\/(zh|ja|en)(?:\/(game|classic|research|privacy|terms))?$/.exec(path))) {
        const lang = m[1];
        const page = m[2];
        const c = makeCtx(env, request, lang);
        const langCookie = setCookie(COOKIE.lang, lang, 31536000, false);
        if ((page === "game" || page === "classic") && method === "POST") return createProfile(request, env, ctx, lang, page);
        if (method !== "GET" && method !== "HEAD") return new Response("Method not allowed", { status: 405 });
        if (!page) {
          count(env, ctx, "view_home");
          const k = cookieOf(request, COOKIE.owner);
          return html(env, renderHome(c, { ownerToken: k && KEY_RE.test(k) ? k : null }), { cookies: [langCookie] });
        }
        if (page === "game" || page === "classic") {
          const via = url.searchParams.get("via") === "rate" ? "rate" : "";
          count(env, ctx, `start_self:${page}`);
          if (via) count(env, ctx, "rater_cta");
          return html(env, renderStart(c, { mode: page, via }), { cookies: [langCookie] });
        }
        return html(env, renderDoc(c, page), { cookies: [langCookie] });
      }
      const lang = negotiate(request);
      return html(env, renderMessage(makeCtx(env, request, lang), { title: UI[lang].err.notFound }), { status: 404 });
    } catch (e) {
      console.error(e?.stack || e);
      const lang = negotiate(request);
      return html(env, renderMessage(makeCtx(env, request, lang), { title: UI[lang].err.generic }), { status: 500 });
    }
  },
};
