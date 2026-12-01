import home from "./home.html";
import doc from "./doc.html";
import { PRIVACY, CONTACT, ABOUT, EMAIL, contactBlock, CONTACT_JS } from "./i18n-doc.js";
import { handleContact, issueToken } from "./contact-api.js";
import { langMenu, LANG_CSS, LANG_JS } from "./langmenu.js";
import { FONT_FILES, FONT_CSS, FONT_PRELOAD } from "./fonts.gen.js";
import { AA_MARK } from "./mark.js";
import { LANGS, COMMON, HOME } from "./i18n.js";
import { seoHead, robotsTxt, sitemapXml, LLMS_TXT } from "./seo.js";
import OG from "./assets/og.png";
import OG_IDA from "./assets/og-ida.png";
import LOGO from "./assets/logo.png";
import TOUCH from "./assets/apple-touch-icon.png";
import { LEFT_BRACKET, RIGHT_BRACKET, MARK_VIEWBOX, LEFT_VIEWBOX, RIGHT_VIEWBOX, DOT } from "../../../src/components/brand.ts";

// IDA のロゴは IDA アプリと同じパス（src/components/brand.ts）を使う
const IDA_MARK = `<svg class="ida-mark" viewBox="${MARK_VIEWBOX}" aria-hidden="true"><path d="${LEFT_BRACKET}${RIGHT_BRACKET}" fill="var(--ida-ink)"/><circle cx="${DOT.cx}" cy="${DOT.cy}" r="${DOT.r}" fill="var(--ida-dot)"/></svg>`;
const IDA_LEFT = `<svg class="bq-l" viewBox="${LEFT_VIEWBOX}" preserveAspectRatio="none" aria-hidden="true"><path d="${LEFT_BRACKET}" fill="var(--ida-ink)"/></svg>`;
const IDA_RIGHT = `<svg class="bq-r" viewBox="${RIGHT_VIEWBOX}" preserveAspectRatio="none" aria-hidden="true"><path d="${RIGHT_BRACKET}" fill="var(--ida-ink)"/></svg>`;

// 無料GEO診断（geo.attention-alpha.com）
const GEO_ORIGIN = "https://geo.attention-alpha.com";
// 言語ごとのパスは /en ・ /ja ・ /zh（GEO 側はブラウザの言語よりパスの言語を優先する）
const geoPath = (lang, p = "") => `${GEO_ORIGIN}/${lang}${p}`;
// Alpha Sign。正式版（認定タイムスタンプ・電子署名つき）ができるまでは、デモ版（preview-sign）を案内する
// 言語ごとのパスは /en ・ /ja ・ /zh、試用申請は #apply。正式版ができたら https://sign.attention-alpha.com に
const SIGN_ORIGIN = "https://preview-sign.attention-alpha.com";
const signPath = (lang, hash = "") => `${SIGN_ORIGIN}/${lang}${hash}`;
const SIGN_LINK = (lang) => `<a href="${signPath(lang)}" rel="noopener">{{t:signl}} <span aria-hidden="true">↗</span></a>`;
const GEO_LINK = (lang) => `<a href="${geoPath(lang)}" rel="noopener">{{t:geol}} <span aria-hidden="true">↗</span></a>`;

const prefix = (lang) => (lang === "en" ? "" : `/${lang}`);

/** テンプレートを言語ごとに埋める。{{t:key}} が辞書にない場合は例外（翻訳漏れを公開しない） */
const FONTS = (lang) =>
  FONT_PRELOAD.map((f) => `<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin>`).join("") +
  `<style>${FONT_CSS.all}${lang === "zh" ? FONT_CSS.zh : ""}</style>`;
const sub = (s, k, v) => s.split(k).join(v); // 置換文字列中の $ を特別扱いしない

function render(html, dict, lang, page, body = "") {
  const href = (l) => (prefix(l) + page) || "/";
  let out = [["{{BODY}}", body], ["{{FONTS}}", FONTS(lang)], ["{{CONTACT}}", contactBlock(lang, (prefix(lang) + page) || "/", geoPath(lang, "/contact"), signPath(lang, "#apply"))], ["{{CONTACT_JS}}", CONTACT_JS], ["{{LANG_MENU}}", langMenu(lang, href)], ["{{LANG_CSS}}", LANG_CSS], ["{{LANG_JS}}", LANG_JS]].reduce((h, [k, v]) => sub(h, k, v), html)
    .replaceAll("{{AA_MARK}}", AA_MARK).replaceAll("{{IDA_MARK}}", IDA_MARK)
    .replaceAll("{{IDA_LEFT}}", IDA_LEFT).replaceAll("{{IDA_RIGHT}}", IDA_RIGHT)
    .replaceAll("{{SEO}}", seoHead({ lang, page, title: dict[lang].title, desc: dict[lang].desc, homeDesc: HOME[lang].desc }))
    .replaceAll("{{GEO_LINK}}", GEO_LINK(lang)).replaceAll("{{SIGN_LINK}}", SIGN_LINK(lang))
    .replaceAll("{{lang}}", lang)
    .replaceAll("{{home}}", prefix(lang) || "/")
    .replaceAll("{{idapath}}", `https://ida.attention-alpha.com/about?lang=${lang}`);
  for (const l of LANGS) out = out.replaceAll(`{{href:${l}}}`, href(l)).replaceAll(`{{cur:${l}}}`, l === lang ? 'aria-current="true"' : "");
  out = out.replace(/\{\{c:([a-zA-Z0-9]+)\}\}/g, (_, k) => CONTACT[lang][k]);
  out = out.replace(/\{\{t:([a-zA-Z0-9]+)\}\}/g, (_, k) => {
    const v = dict[lang][k] ?? COMMON[lang][k];
    if (v === undefined) throw new Error(`missing i18n key ${lang}.${k}`);
    return v;
  });
  return out.replaceAll("{{privacy}}", prefix(lang) + "/privacy").replaceAll("{{contact}}", prefix(lang) + "/contact").replaceAll("{{about}}", prefix(lang) + "/about");
}

const PRIVACY_BODY = (lang) => `<p class="meta">{{t:updated}}</p><div class="prose">${sub(sub(PRIVACY[lang].body, "<table>", '<div class="table"><table>'), "</table>", "</table></div>")}</div>`;
const ABOUT_BODY = (lang) => `<div class="letter">${ABOUT[lang].body.map((p) => `<p>${p}</p>`).join("")}</div>
      <p class="sign" lang="en">— K.Y.</p>
      <a class="btn ghost" href="${prefix(lang) || "/"}#contact">{{t:cta}} <span aria-hidden="true">→</span></a>`;
const CONTACT_BODY = `<p class="lead">{{t:lead}}</p>
      <div class="cblock">{{CONTACT}}</div>`;

const PAGES = {};
for (const lang of LANGS) {
  PAGES[(prefix(lang) || "") + "/" === "/" ? "/" : prefix(lang)] = render(home, HOME, lang, "");
  PAGES[prefix(lang) + "/privacy"] = render(doc, PRIVACY, lang, "/privacy", PRIVACY_BODY(lang));
  PAGES[prefix(lang) + "/about"] = render(doc, ABOUT, lang, "/about", ABOUT_BODY(lang));
  PAGES[prefix(lang) + "/contact"] = render(doc, CONTACT, lang, "/contact", CONTACT_BODY);
}
PAGES["/"] = render(home, HOME, "en", "");

const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke-linecap="round"><rect width="48" height="48" rx="11" fill="#f5f4f2"/><path d="M24 24C30 13 43 13 43 24S30 35 24 24 5 13 5 24 18 35 24 24Z" stroke="#7f93a0" stroke-width="2.8"/><path d="M24 24C29 31 40 32 40 24S29 17 24 24 8 31 8 24 19 17 24 24Z" stroke="#c48b7e" stroke-width="2.8"/></svg>`;

const PNG = { "/og.png": OG, "/og-ida.png": OG_IDA, "/logo.png": LOGO, "/apple-touch-icon.png": TOUCH, "/favicon.ico": TOUCH };
const SECURITY_TXT = `Contact: mailto:${EMAIL}\nExpires: 2027-11-29T00:00:00.000Z\nPreferred-Languages: ja, en, zh\nCanonical: https://attention-alpha.com/.well-known/security.txt\n`;
const LASTMOD = "2026-11-29"; // 内容を大きく変えたら更新する

let PREVIEW = false; // preview.attention-alpha.com では検索エンジンに載せない
const STATIC = (type, cache) => { const h = headers(type, cache); delete h.vary; return h; }; // 言語で変わらないもの
const headers = (type, cache = "public, max-age=300") => ({
  ...(PREVIEW ? { "x-robots-tag": "noindex, nofollow" } : {}),
  "content-type": type,
  "cache-control": cache,
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  vary: "Accept-Language, Cookie",
});

/** / と /ida に来た人を、選んだ言語（cookie）か、ブラウザの言語へ案内する */
function preferredLang(request) {
  const c = /(?:^|;\s*)aa_lang=(en|ja|zh)/.exec(request.headers.get("cookie") || "");
  if (c) return c[1];
  const al = (request.headers.get("accept-language") || "").toLowerCase();
  const first = al.split(",")[0].trim();
  if (first.startsWith("ja")) return "ja";
  if (first.startsWith("zh")) return "zh";
  return "en";
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    PREVIEW = url.hostname.startsWith("preview.") || url.hostname.includes("-preview.");
    if (url.hostname === "www.attention-alpha.com") {
      url.hostname = "attention-alpha.com";
      return Response.redirect(url.toString(), 301);
    }
    const path = url.pathname.replace(/\/+$/, "") || "/";
    if (path === "/api/contact/token") {
      return new Response(JSON.stringify({ t: await issueToken(env) }), { headers: { "content-type": "application/json", "cache-control": "no-store", "x-robots-tag": "noindex" } });
    }
    if (path === "/api/contact") {
      if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405, headers: { allow: "POST" } });
      try { return await handleContact(request, env); }
      catch (e) { console.error("contact failed", String(e?.message || e)); return new Response(JSON.stringify({ ok: false, code: "fail" }), { status: 500, headers: { "content-type": "application/json" } }); }
    }
    if (path === "/favicon.svg") return new Response(FAVICON, { headers: headers("image/svg+xml", "public, max-age=86400") });
    if (PNG[path]) return new Response(PNG[path], { headers: STATIC("image/png", "public, max-age=604800") });
    if (FONT_FILES[path]) return new Response(FONT_FILES[path], { headers: { ...STATIC("font/woff2", "public, max-age=31536000, immutable"), "access-control-allow-origin": "*" } });
    if (path === "/security.txt") return Response.redirect(new URL("/.well-known/security.txt", url).toString(), 301);
    if (path === "/.well-known/security.txt") return new Response(SECURITY_TXT, { headers: headers("text/plain; charset=utf-8", "public, max-age=86400") });
    if (path === "/robots.txt") return new Response(robotsTxt(PREVIEW), { headers: headers("text/plain; charset=utf-8", "public, max-age=3600") });
    if (path === "/sitemap.xml") return new Response(sitemapXml(LASTMOD), { headers: headers("application/xml; charset=utf-8", "public, max-age=3600") });
    if (path === "/llms.txt") return new Response(LLMS_TXT, { headers: headers("text/plain; charset=utf-8", "public, max-age=3600") });
    if (path === "/app" || path === "/ida/app") return Response.redirect("https://ida.attention-alpha.com/", 302);
    const idaAbout = { "/ida": "en", "/en/ida": "en", "/ja/ida": "ja", "/zh/ida": "zh" }[path];
    if (idaAbout) {
      // /ida は言語を選んだ cookie / ブラウザ言語に従う
      const l = path === "/ida" ? preferredLang(request) : idaAbout;
      return new Response(null, { status: 301, headers: { location: `https://ida.attention-alpha.com/about?lang=${l}`, vary: "Accept-Language, Cookie", "cache-control": "public, max-age=300" } });
    }
    const geo = { "/geo": "en", "/en/geo": "en", "/ja/geo": "ja", "/zh/geo": "zh" }[path];
    if (geo) return Response.redirect(geoPath(geo), 301);
    if (path === "/en/privacy" || path === "/en/contact" || path === "/en/about") return Response.redirect(new URL(path.slice(3), url).toString(), 301);
    if (path === "/en" || path === "/en/ida") return Response.redirect(new URL(path.slice(3) || "/", url).toString(), 301);
    if (path === "/" || path === "/ida") {
      const lang = preferredLang(request);
      if (lang !== "en") return new Response(null, { status: 302, headers: { location: `/${lang}${path === "/" ? "" : path}`, vary: "Accept-Language, Cookie", "cache-control": "no-store" } });
    }
    const page = PAGES[path];
    if (page) return new Response(page, { headers: headers("text/html; charset=utf-8") });
    const lang = path.startsWith("/ja") ? "ja" : path.startsWith("/zh") ? "zh" : "en";
    const base = PAGES[prefix(lang) || "/"];
    return new Response(base.replace("<!--404-->", `<p class="lost">${COMMON[lang].lost} ↩ <a href="${prefix(lang) || "/"}">${COMMON[lang].lostHome}</a></p>`), {
      status: 404,
      headers: { ...headers("text/html; charset=utf-8"), "x-robots-tag": "noindex" },
    });
  },
};
