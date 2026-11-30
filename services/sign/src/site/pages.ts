// 产品页、法律页、申请表单。服务端渲染，页面上没有脚本。
import type { Context, Hono } from "hono";
import { type Env, escapeHtml, formStamp, ipHash, nowIso, stampAge, uuid } from "../core";
import { EmailMessage } from "cloudflare:email";
import { FONT_CSS, FONT_PRELOAD } from "./fonts.gen";
import { buildApplicationMail } from "./notify";
import { EMAIL, LANGS, type Lang, SITE, TOOLS, TOOL_NAMES, VOLUMES } from "./i18n";
import { LANG_CSS, LANG_JS, langMenu } from "./langmenu";
import { type LegalDoc, PRIVACY, TERMS } from "./legal";

// 搜索引擎与分享用的正式地址；预览站也指向它，但预览站本身 noindex。
const CANON = "https://sign.attention-alpha.com";
const HOMEPAGE: Record<Lang, string> = {
  ja: "https://attention-alpha.com/ja",
  en: "https://attention-alpha.com/",
  zh: "https://attention-alpha.com/zh",
};
const HREFLANG: Record<Lang, string> = { ja: "ja", en: "en", zh: "zh-Hans" };
const OG_LOCALE: Record<Lang, string> = { ja: "ja_JP", en: "en_US", zh: "zh_CN" };
const LANG_LABEL: Record<Lang, string> = { ja: "日本語", en: "English", zh: "中文" };

const isPreview = (env: Env) => env.ENVIRONMENT !== "production";
const attr = (s: string) => escapeHtml(s);
const t = (lang: Lang, key: string) => {
  const v = SITE[lang][key];
  if (v === undefined) throw new Error(`missing i18n ${lang}.${key}`);
  return v.replaceAll("{{privacy}}", `/${lang}/privacy`);
};

export function preferredLang(header: string | undefined): Lang {
  for (const part of (header ?? "").toLowerCase().split(",")) {
    const tag = part.trim().split(";")[0];
    if (tag.startsWith("ja")) return "ja";
    if (tag.startsWith("zh")) return "zh";
    if (tag.startsWith("en")) return "en";
  }
  return "ja";
}

function head(env: Env, lang: Lang, page: string, title: string, desc: string) {
  const alt = LANGS.map((l) => `<link rel="alternate" hreflang="${HREFLANG[l]}" href="${CANON}/${l}${page}">`).join("");
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${attr(title)}</title>
<meta name="description" content="${attr(desc)}">
<meta name="theme-color" content="#f5f4f2">
${isPreview(env) ? '<meta name="robots" content="noindex,nofollow">' : ""}
<link rel="canonical" href="${CANON}/${lang}${page}">
${alt}<link rel="alternate" hreflang="x-default" href="${CANON}${page || "/"}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Alpha Sign">
<meta property="og:title" content="${attr(title)}"><meta property="og:description" content="${attr(desc)}">
<meta property="og:url" content="${CANON}/${lang}${page}"><meta property="og:locale" content="${OG_LOCALE[lang]}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
${FONT_PRELOAD.map((f) => `<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin>`).join("")}
<style>${FONT_CSS.latin}${lang === "ja" ? FONT_CSS.ja : ""}${lang === "zh" ? FONT_CSS.zh : ""}${CSS}${LANG_CSS}</style>
<script src="/site/lang.js" defer></script>`;
}

const MARK = `<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><path d="M5 23c4-1 6-9 9-9s1 7 4 7 3-5 6-5" fill="none" stroke="var(--ink)" stroke-width="1.6" stroke-linecap="round"/><circle cx="26.5" cy="9.5" r="2.6" fill="var(--rose)"/></svg>`;

function shell(env: Env, lang: Lang, page: string, title: string, desc: string, main: string, nav = true) {
  const langs = langMenu(lang, (l) => `/${l}${page}`);
  const links = nav
    ? `<nav class="links"><a href="/${lang}#pricing">${t(lang, "navPricing")}</a><a href="/${lang}#security">${t(lang, "navSecurity")}</a><a href="/${lang}#apply">${t(lang, "navApply")}</a></nav>`
    : "";
  return `<!doctype html>
<html lang="${HREFLANG[lang]}">
<head>
${head(env, lang, page, title, desc)}
</head>
<body>
${env.DEMO === "true" ? `<p class="demo" role="note">${t(lang, "demoNotice")}</p>` : ""}
<header class="top"><div class="wrap"><a class="brand" href="/${lang}">${MARK}<span class="brand-name">Alpha Sign</span></a><div class="right">${links}${langs}</div></div></header>
${main}
<footer class="foot"><div class="wrap"><p>${t(lang, "footerBy").replace("Attention Alpha", `<a href="${HOMEPAGE[lang]}">Attention Alpha</a>`)}</p><nav><a href="/${lang}/privacy">${t(lang, "footerPrivacy")}</a><a href="/${lang}/terms">${t(lang, "footerTerms")}</a><a href="mailto:${EMAIL}">${t(lang, "footerContact")}</a></nav></div></footer>
</body>
</html>`;
}

export interface FormState {
  values?: Record<string, string | string[]>;
  error?: string;
}

function form(env: Env, lang: Lang, state: FormState) {
  const v = state.values ?? {};
  const val = (k: string) => attr(String(v[k] ?? ""));
  const tools = new Set((v.tools as string[] | undefined) ?? []);
  const contact = (v.lang as string) || lang;
  const opt = VOLUMES.map(
    (x) => `<option value="${x}"${v.volume === x ? " selected" : ""}>${t(lang, `vol_${x}`)}</option>`,
  ).join("");
  const toolBoxes = TOOLS.map(
    (x) =>
      `<label class="check"><input type="checkbox" name="tools" value="${x}"${tools.has(x) ? " checked" : ""}><span>${x === "other" ? t(lang, "tool_other") : TOOL_NAMES[x]}</span></label>`,
  ).join("");
  const langBoxes = LANGS.map(
    (x) =>
      `<label class="check"><input type="radio" name="lang" value="${x}"${contact === x ? " checked" : ""} required><span lang="${HREFLANG[x]}">${LANG_LABEL[x]}</span></label>`,
  ).join("");
  return `<form class="apply" method="post" action="/api/apply" accept-charset="utf-8">
${state.error ? `<p class="error" role="alert">${t(lang, state.error)}</p>` : ""}
<input type="hidden" name="ui" value="${lang}"><input type="hidden" name="ts" value="${formStamp(env)}">
<div class="hp" aria-hidden="true"><label>Website <input name="website" tabindex="-1" autocomplete="off"></label></div>
<label class="field"><span>${t(lang, "fCompany")}</span><input name="company" required maxlength="120" autocomplete="organization" value="${val("company")}"></label>
<label class="field"><span>${t(lang, "fName")}</span><input name="name" required maxlength="80" autocomplete="name" value="${val("name")}"></label>
<label class="field"><span>${t(lang, "fEmail")}</span><input name="email" type="email" required maxlength="254" autocomplete="email" value="${val("email")}"></label>
<label class="field"><span>${t(lang, "fVolume")}</span><select name="volume" required><option value="">${t(lang, "fVolumeChoose")}</option>${opt}</select></label>
<fieldset class="field"><legend>${t(lang, "fTools")}</legend><div class="checks">${toolBoxes}</div></fieldset>
<fieldset class="field"><legend>${t(lang, "fLang")}</legend><div class="checks">${langBoxes}</div></fieldset>
<label class="field"><span>${t(lang, "fMessage")}</span><textarea name="message" rows="4" maxlength="2000">${val("message")}</textarea></label>
<label class="check consent"><input type="checkbox" name="consent" value="yes" required${v.consent ? " checked" : ""}><span>${t(lang, "fConsent")}</span></label>
<button type="submit">${t(lang, "fSubmit")}</button>
</form>`;
}

export function homePage(env: Env, lang: Lang, state: FormState = {}) {
  const points = [1, 2, 3]
    .map((i) => `<div class="point"><span class="num">0${i}</span><h3>${t(lang, `p${i}Title`)}</h3><p>${t(lang, `p${i}Body`)}</p></div>`)
    .join("");
  const plans = ["Free", "Per", "Team", "Api"]
    .map(
      (p) =>
        `<div class="plan${p === "Per" ? " lead-plan" : ""}"><h3>${t(lang, `plan${p}`)}</h3><p class="price">${t(lang, `plan${p}Price`)}</p><p>${t(lang, `plan${p}Note`)}</p></div>`,
    )
    .join("");
  const facts = [1, 2, 3, 4, 5, 6].map((i) => `<li>${t(lang, `s${i}`)}</li>`).join("");
  const main = `<main>
<section class="hero"><div class="wrap"><p class="eyebrow">${t(lang, "badge")}</p><h1>${t(lang, "h1")}</h1><p class="lead">${t(lang, "lead")}</p>
<p class="ctas"><a class="btn" href="#apply">${t(lang, "ctaApply")}</a><a class="more" href="#pricing">${t(lang, "ctaPricing")} →</a></p></div></section>
<section class="block"><div class="wrap points">${points}</div></section>
<section class="block" id="pricing"><div class="wrap grid"><p class="eyebrow">${t(lang, "pricingEyebrow")}</p><div><h2>${t(lang, "pricingTitle")}</h2><div class="plans">${plans}</div><p class="small">${t(lang, "pricingNote")}</p></div></div></section>
<section class="block" id="security"><div class="wrap grid"><p class="eyebrow">${t(lang, "securityEyebrow")}</p><div><h2>${t(lang, "securityTitle")}</h2><ul class="facts">${facts}</ul><p class="small">${t(lang, "securityNote")}</p></div></div></section>
<section class="block" id="apply"><div class="wrap grid"><p class="eyebrow">${t(lang, "applyEyebrow")}</p><div><h2>${t(lang, "applyTitle")}</h2><p class="intro">${t(lang, "applyLead")}</p>${form(env, lang, state)}</div></div></section>
</main>`;
  return shell(env, lang, "", t(lang, "htmlTitle"), t(lang, "desc"), main);
}

export function legalPage(env: Env, lang: Lang, page: "/privacy" | "/terms") {
  const doc: LegalDoc = (page === "/privacy" ? PRIVACY : TERMS)[lang];
  const main = `<main class="doc"><div class="wrap grid"><p class="eyebrow">${page === "/privacy" ? "Privacy" : "Terms"}</p><article>
<h1>${doc.h1}</h1><p class="small">${doc.updated}<br>${t(lang, "legalNote")}</p>
<div class="prose">${doc.body.replaceAll("{{privacy}}", `/${lang}/privacy`)}</div></article></div></main>`;
  return shell(env, lang, page, doc.title, doc.h1, main, false);
}

export function thanksPage(env: Env, lang: Lang) {
  const main = `<main class="doc"><div class="wrap grid"><p class="eyebrow">Thanks</p><article><h1>${t(lang, "thanksTitle")}</h1><p>${t(lang, "thanksBody")}</p><p><a href="mailto:${EMAIL}">${EMAIL}</a></p><p><a class="more" href="/${lang}">← ${t(lang, "backHome")}</a></p></article></div></main>`;
  return shell(env, lang, "/thanks", t(lang, "thanksTitle"), t(lang, "thanksTitle"), main, false);
}

export function notFoundPage(env: Env, lang: Lang) {
  const main = `<main class="doc"><div class="wrap grid"><p class="eyebrow">404</p><article><h1>${t(lang, "notFound")}</h1><p><a class="more" href="/${lang}">← ${t(lang, "backHome")}</a></p></article></div></main>`;
  return shell(env, lang, "", "404 — Alpha Sign", t(lang, "notFound"), main, false);
}

const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#f5f4f2"/><path d="M5 23c4-1 6-9 9-9s1 7 4 7 3-5 6-5" fill="none" stroke="#1e1d1f" stroke-width="2" stroke-linecap="round"/><circle cx="26.5" cy="9.5" r="3" fill="#c48b7e"/></svg>`;

// 产品页、法律页允许 Cloudflare Web Analytics（无 cookie 的汇总统计，隐私政策里写明）；签署页和测试台不允许。
const PAGE_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self' data:; script-src 'self' https://static.cloudflareinsights.com; connect-src https://cloudflareinsights.com; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";

function html(c: Context<{ Bindings: Env }>, body: string, status = 200) {
  return c.body(body, status as 200, {
    "Content-Type": "text/html; charset=utf-8",
    "Content-Security-Policy": PAGE_CSP,
    "Cache-Control": status === 200 ? "public, max-age=300" : "no-store",
    "X-Robots-Tag": isPreview(c.env) ? "noindex, nofollow" : "all",
    "Content-Language": HREFLANG[(LANGS as readonly string[]).includes(c.req.path.split("/")[1]) ? (c.req.path.split("/")[1] as Lang) : "ja"],
  });
}
const toLang = (s: string | undefined): Lang | null => ((LANGS as readonly string[]).includes(s ?? "") ? (s as Lang) : null);

const MIN_FILL_MS = 3000;
const MAX_FORM_AGE_MS = 24 * 3600_000;
const PER_IP_PER_DAY = 5;
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
const CONTROL = new RegExp("[\\u0000-\\u001f\\u007f\\u2028\\u2029]", "g");
const oneLine = (s: unknown, max: number) =>
  typeof s === "string" ? s.replace(CONTROL, " ").trim().slice(0, max + 1) : "";

export function registerSite<T extends { Bindings: Env }>(app: Hono<T>) {
  const site = app as unknown as Hono<{ Bindings: Env }>;
  // 选过语言（cookie as_lang）就按它，否则按浏览器语言。
  const pick = (c: Context<{ Bindings: Env }>, page: string) => {
    const chosen = toLang(/(?:^|;\s*)as_lang=(ja|en|zh)(?:;|$)/.exec(c.req.header("Cookie") ?? "")?.[1]);
    return c.body(null, 302, {
      Location: `/${chosen ?? preferredLang(c.req.header("Accept-Language"))}${page}`,
      Vary: "Accept-Language, Cookie",
      "Cache-Control": "no-store",
    });
  };
  site.get("/", (c) => pick(c, ""));
  site.get("/privacy", (c) => pick(c, "/privacy"));
  site.get("/terms", (c) => pick(c, "/terms"));
  site.get("/thanks", (c) => pick(c, "/thanks"));
  site.get("/site/lang.js", (c) =>
    c.body(LANG_JS, 200, { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff" }),
  );
  site.get("/favicon.svg", (c) =>
    c.body(FAVICON, 200, { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" }),
  );
  site.get("/robots.txt", (c) =>
    c.text(
      isPreview(c.env)
        ? "User-agent: *\nDisallow: /\n"
        : `User-agent: *\nAllow: /\nDisallow: /sign/\nDisallow: /api/\nDisallow: /v1/\nDisallow: /admin/\n\nSitemap: ${CANON}/sitemap.xml\n`,
      200,
      { "Cache-Control": "public, max-age=3600" },
    ),
  );
  site.get("/sitemap.xml", (c) => {
    const urls = ["", "/privacy", "/terms"].flatMap((p) =>
      LANGS.map(
        (l) =>
          `<url><loc>${CANON}/${l}${p}</loc>${LANGS.map((x) => `<xhtml:link rel="alternate" hreflang="${HREFLANG[x]}" href="${CANON}/${x}${p}"/>`).join("")}</url>`,
      ),
    );
    return c.body(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join("")}</urlset>`,
      200,
      { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
    );
  });
  // 每种语言单独登记（Hono 的 {ja|en|zh} 写法在多条路由并存时会误配）。
  for (const lang of LANGS) {
    site.get(`/${lang}`, (c) => html(c, homePage(c.env, lang)));
    site.get(`/${lang}/privacy`, (c) => html(c, legalPage(c.env, lang, "/privacy")));
    site.get(`/${lang}/terms`, (c) => html(c, legalPage(c.env, lang, "/terms")));
    site.get(`/${lang}/thanks`, (c) => html(c, thanksPage(c.env, lang)));
    site.get(`/${lang}/*`, (c) => html(c, notFoundPage(c.env, lang), 404));
  }

  site.post("/api/apply", async (c) => {
    const raw = await c.req.raw.text();
    if (raw.length > 20_000) return c.text("too large", 413);
    const data = new URLSearchParams(raw);
    const lang = toLang(data.get("ui") ?? undefined) ?? "ja";
    const values = {
      company: oneLine(data.get("company"), 120),
      name: oneLine(data.get("name"), 80),
      email: oneLine(data.get("email"), 254),
      volume: data.get("volume") ?? "",
      tools: [...new Set(data.getAll("tools"))].filter((x) => (TOOLS as readonly string[]).includes(x)),
      lang: data.get("lang") ?? "",
      message: (data.get("message") ?? "").slice(0, 2001),
      consent: data.get("consent") === "yes" ? "yes" : "",
    };
    const again = (error: string, status: number) => html(c, homePage(c.env, lang, { values, error }), status);
    const done = () => c.body(null, 303, { Location: `/${lang}/thanks`, "Cache-Control": "no-store" });
    const ip = c.req.header("CF-Connecting-IP") ?? "unknown";

    // 机器人：填了隐藏栏，或页面打开不到 3 秒就交。装作成功，不存。
    const age = stampAge(c.env, data.get("ts") ?? "");
    if ((data.get("website") ?? "") !== "" || (age !== null && age < MIN_FILL_MS)) return done();
    if (age === null || age > MAX_FORM_AGE_MS) return again("errExpired", 422);
    if (c.env.APPLY_LIMIT && !(await c.env.APPLY_LIMIT.limit({ key: ip })).success) return again("errRate", 429);
    const ok =
      values.company.length >= 1 && values.company.length <= 120 &&
      values.name.length >= 1 && values.name.length <= 80 &&
      EMAIL_RE.test(values.email) && values.email.length <= 254 &&
      (VOLUMES as readonly string[]).includes(values.volume) &&
      toLang(values.lang) !== null &&
      values.message.length <= 2000;
    if (!ok) return again("errInvalid", 422);
    if (!values.consent) return again("errConsent", 422);
    const hash = ipHash(c.env, ip);
    const since = new Date(Date.now() - 24 * 3600_000).toISOString();
    const recent = await c.env.DIRECTORY.prepare("SELECT COUNT(*) AS n FROM applications WHERE ip_hash=? AND created_at>?")
      .bind(hash, since)
      .first<{ n: number }>();
    if ((recent?.n ?? 0) >= PER_IP_PER_DAY) return again("errRate", 429);
    const id = uuid();
    await c.env.DIRECTORY.prepare(
      `INSERT INTO applications(id,created_at,company,name,email,volume,tools,lang,message,page_lang,ip_hash)
       VALUES(?,?,?,?,?,?,?,?,?,?,?)`,
    )
      .bind(id, nowIso(), values.company, values.name, values.email, values.volume, JSON.stringify(values.tools), values.lang, values.message, lang, hash)
      .run();
    // 通知运营者。失败只记下来，不影响提交。
    let mailError: string | null = null;
    try {
      if (!c.env.NOTIFY) throw new Error("notify_binding_missing");
      const m = buildApplicationMail({ id, ...values, pageLang: lang }, { preview: isPreview(c.env) });
      await c.env.NOTIFY.send(new EmailMessage(m.from, m.to, m.raw));
    } catch (cause) {
      mailError = (cause instanceof Error ? cause.message : "unknown").slice(0, 300);
    }
    await c.env.DIRECTORY.prepare("UPDATE applications SET mail_ok=?,mail_error=? WHERE id=?")
      .bind(mailError ? 0 : 1, mailError, id)
      .run()
      .catch(() => undefined);
    return done();
  });
}

const CSS = `
:root{--bg:#f5f4f2;--bg-2:#ecebe7;--ink:#1e1d1f;--ink-soft:#57545a;--muted:#6b686d;--line:#dedcd8;--rose:#c48b7e;--rose-ink:#9a5f53;--slate:#7f93a0;
--serif:"EB Garamond","Zen Old Mincho","Hiragino Mincho ProN","Yu Mincho",serif;--sans:"Inter","Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Noto Sans CJK JP","Yu Gothic",system-ui,sans-serif;--page:min(100% - 48px,1080px)}
html:lang(zh-Hans){--serif:"EB Garamond","Noto Serif SC","Songti SC","STSong",serif;--sans:"Inter","PingFang SC","Noto Sans SC","Noto Sans CJK SC","Microsoft YaHei",system-ui,sans-serif}
html:lang(en){--serif:"EB Garamond","Hiragino Mincho ProN",serif}
html:lang(ja) em,html:lang(zh-Hans) em,html:lang(ja) .hero h1 em,html:lang(zh-Hans) .hero h1 em{font-style:normal}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--sans);font-size:16px;line-height:1.75;-webkit-font-smoothing:antialiased}
html:lang(ja) body{word-break:auto-phrase;line-break:strict}
a{color:inherit;text-underline-offset:4px;text-decoration-color:var(--rose)}
:focus-visible{outline:2px solid var(--slate);outline-offset:4px;border-radius:4px}
.wrap{width:var(--page);margin:0 auto}
.eyebrow{font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:var(--muted);margin:0}
html:lang(ja) .eyebrow,html:lang(zh-Hans) .eyebrow{letter-spacing:.12em}
header.top{padding:14px 0;border-bottom:1px solid transparent}
header.top .wrap{display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap}
.brand{display:inline-flex;align-items:center;gap:10px;text-decoration:none}
.mark{width:26px;height:26px}.brand-name{font-family:"EB Garamond",var(--serif);font-size:19px;letter-spacing:.01em}
.right{display:flex;align-items:center;gap:24px;flex-wrap:wrap}
nav.links{display:flex;gap:22px}
nav.links a{text-decoration:none;font-size:13px;color:var(--ink-soft)}
nav.links a:hover{color:var(--ink)}
.right .lang{padding-left:20px;border-left:1px solid var(--line)}
.hero{padding:120px 0 140px}
.hero h1{font-family:var(--serif);font-weight:400;font-size:clamp(44px,6.6vw,92px);line-height:1.04;letter-spacing:-.015em;margin:22px 0 28px;max-width:14ch}
html:lang(ja) .hero h1,html:lang(zh-Hans) .hero h1{font-size:clamp(34px,5vw,66px);line-height:1.35;letter-spacing:.02em;max-width:none}
.hero h1 em{font-style:italic;color:var(--rose)}
.lead{margin:0;max-width:40ch;color:var(--ink-soft);font-size:18px}
.ctas{display:flex;gap:28px;align-items:center;flex-wrap:wrap;margin:40px 0 0}
.btn,button{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 26px;border-radius:999px;background:var(--ink);color:var(--bg);text-decoration:none;font:inherit;font-size:15px;border:0;cursor:pointer}
.btn:hover,button:hover{background:#000}
.more{font-size:14px;color:var(--ink-soft);text-decoration:none;border-bottom:1px solid var(--rose);padding-bottom:2px}
section.block{padding:110px 0;border-top:1px solid var(--line)}
.points{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:48px}
.point .num{font-family:"EB Garamond",serif;font-size:15px;color:var(--rose)}
.point h3,.plan h3{font-family:var(--serif);font-weight:400;font-size:26px;line-height:1.3;margin:10px 0 14px}
html:lang(ja) .point h3,html:lang(zh-Hans) .point h3,html:lang(ja) .plan h3,html:lang(zh-Hans) .plan h3{font-size:21px;letter-spacing:.03em}
.point p{margin:0;color:var(--ink-soft);font-size:15px}
.grid{display:grid;grid-template-columns:200px minmax(0,1fr);gap:24px 56px;align-items:start}
.grid .eyebrow{padding-top:14px}
h2{font-family:var(--serif);font-weight:400;font-size:clamp(32px,4vw,52px);line-height:1.12;letter-spacing:-.01em;margin:0 0 40px}
html:lang(ja) h2,html:lang(zh-Hans) h2{font-size:clamp(26px,3vw,38px);line-height:1.5;letter-spacing:.03em}
.plans{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-top:1px solid var(--ink)}
.plan{padding:22px 22px 26px 0;border-bottom:1px solid var(--line)}
.plan+.plan{padding-left:22px;border-left:1px solid var(--line)}
.plan h3{font-size:18px;margin:0 0 10px;font-family:var(--sans);font-weight:500;letter-spacing:0}
html:lang(ja) .plan h3,html:lang(zh-Hans) .plan h3{font-size:16px;letter-spacing:.02em}
.price{font-family:"EB Garamond",serif;font-size:34px;line-height:1.1;margin:0 0 12px;white-space:nowrap}
.price small{font-family:var(--sans);font-size:13px;color:var(--muted)}
.lead-plan .price{color:var(--rose-ink)}
.plan p:last-child{margin:0;font-size:14px;color:var(--ink-soft)}
.small{font-size:13px;color:var(--muted);max-width:68ch;margin:26px 0 0}
.facts{list-style:none;padding:0;margin:0;max-width:66ch}
.facts li{padding:16px 0 16px 28px;border-bottom:1px solid var(--line);position:relative;color:var(--ink-soft)}
.facts li::before{content:"";position:absolute;left:4px;top:28px;width:7px;height:7px;border-radius:50%;background:var(--slate)}
.intro{color:var(--ink-soft);max-width:56ch;margin:-20px 0 32px}
.apply{max-width:620px;display:grid;gap:22px}
.field{display:grid;gap:6px;border:0;padding:0;margin:0;min-width:0}
.field>span,legend{font-size:14px;color:var(--ink-soft);padding:0;margin-bottom:6px}
input,select,textarea{font:inherit;font-size:16px;width:100%;min-height:48px;padding:10px 14px;border:1px solid var(--line);border-radius:10px;background:#fbfaf8;color:var(--ink)}
input:focus,select:focus,textarea:focus{border-color:var(--slate);outline:none;box-shadow:0 0 0 3px rgb(127 147 160 / 20%)}
textarea{resize:vertical}
.checks{display:flex;flex-wrap:wrap;gap:10px 22px}
.check{display:inline-flex;align-items:center;gap:8px;font-size:15px;min-height:32px;cursor:pointer}
.check input{width:18px;height:18px;min-height:0;margin:0;accent-color:var(--ink)}
.consent{font-size:14px;color:var(--ink-soft)}
.apply button{justify-self:start;margin-top:4px}
.error{border-left:3px solid var(--rose);background:#f6ece9;padding:12px 16px;margin:0;color:var(--rose-ink);border-radius:0 8px 8px 0}
.demo{margin:0;padding:10px 24px;background:#efe6dd;border-bottom:1px solid #e0d2c5;color:#6e4b3c;font-size:13px;text-align:center;line-height:1.6}
.hp{position:absolute;left:-10000px;width:1px;height:1px;overflow:hidden}
main.doc{padding:80px 0 140px}
main.doc h1{font-family:var(--serif);font-weight:400;font-size:clamp(36px,4.6vw,58px);line-height:1.15;margin:0 0 12px}
html:lang(ja) main.doc h1,html:lang(zh-Hans) main.doc h1{font-size:clamp(28px,3.4vw,42px);line-height:1.5;letter-spacing:.03em}
article{max-width:70ch}
.prose h2{font-family:var(--sans);font-weight:500;font-size:18px;line-height:1.6;letter-spacing:0;margin:44px 0 10px}
.prose p,.prose li{color:var(--ink-soft);font-size:15px}
.prose ul,.prose ol{padding-left:1.4em}
.prose code{font-size:13px;background:var(--bg-2);padding:1px 5px;border-radius:4px}
footer.foot{border-top:1px solid var(--line);padding:40px 0 56px;font-size:13px;color:var(--muted)}
footer.foot .wrap{display:flex;justify-content:space-between;gap:16px 32px;flex-wrap:wrap}
footer.foot p{margin:0}footer.foot nav{display:flex;gap:22px;flex-wrap:wrap}
footer.foot a{text-decoration:none}footer.foot a:hover{color:var(--ink)}
@media (max-width:900px){.points{grid-template-columns:1fr;gap:40px}.plans{grid-template-columns:1fr 1fr}.plan:nth-child(3){padding-left:0;border-left:0}.grid{grid-template-columns:1fr}.grid .eyebrow{padding-top:0}nav.links{display:none}}
@media (max-width:560px){:root{--page:calc(100% - 32px)}.hero{padding:64px 0 88px}section.block{padding:72px 0}.plans{grid-template-columns:1fr}.plan,.plan+.plan{padding:18px 0;border-left:0}.right .lang{padding-left:0;border-left:0}header.top .wrap{gap:12px}.lead{font-size:16px}.price{font-size:30px}}
`;
