// Rule-based GEO checks. Pure functions: evaluate(raw) takes already-fetched
// data and returns check results. No network, no LLM.
//
// Checklist ideas informed by:
//  - Aggarwal et al., "GEO: Generative Engine Optimization" (KDD 2024)
//  - Auriti-Labs/geo-optimizer-skill (MIT) and cloudapp-dev/awesome-open-geo (checklist structure only; no code reused)
import { parseHtml, wordUnits, displayWidth } from "./html.js";
import { parseRobots, isAllowed, AI_BOTS } from "./robots.js";

export const CATEGORIES = [
  { id: "access", weight: 25 },
  { id: "discovery", weight: 15 },
  { id: "schema", weight: 20 },
  { id: "content", weight: 25 },
  { id: "trust", weight: 15 },
];

const VALUE = { pass: 1, warn: 0.5, fail: 0 };

// ---------- helpers ----------

function collectNodes(value, out = []) {
  if (Array.isArray(value)) { for (const v of value) collectNodes(v, out); return out; }
  if (value && typeof value === "object") {
    if (value["@type"]) out.push(value);
    for (const [k, v] of Object.entries(value)) if (k !== "@context" && typeof v === "object") collectNodes(v, out);
  }
  return out;
}

const typeNames = (node) => [].concat(node["@type"] || []).map((t) => String(t).replace(/^.*[/:#]/, ""));

export function parseJsonLd(blocks) {
  const nodes = [];
  let errors = 0;
  for (const b of blocks) {
    try { collectNodes(JSON.parse(b.replace(/^\s*<!\[CDATA\[|\]\]>\s*$/g, "")), nodes); }
    catch { errors++; }
  }
  const types = new Set(nodes.flatMap(typeNames));
  return { nodes, types: [...types], errors, blocks: blocks.length };
}

const ORG_TYPES = new Set(["Organization", "Corporation", "LocalBusiness", "NGO", "EducationalOrganization", "OnlineBusiness", "OnlineStore", "NewsMediaOrganization", "GovernmentOrganization", "MedicalOrganization", "SportsOrganization", "Store", "Restaurant", "ProfessionalService", "Person"]);
const isOrgType = (t) => ORG_TYPES.has(t) || /(Organization|Business|Store)$/.test(t);
const ARTICLE_TYPES = new Set(["Article", "BlogPosting", "NewsArticle", "TechArticle", "Report", "ScholarlyArticle", "AnalysisNewsArticle"]);
const RICH_TYPES = new Set(["Product", "SoftwareApplication", "WebApplication", "MobileApplication", "Service", "FAQPage", "HowTo", "Event", "Course", "Recipe", "Offer", "AggregateOffer", "VideoObject", "Book", "JobPosting", "Dataset", ...ARTICLE_TYPES]);

const AUTHORITY = /(\.gov|\.gov\.[a-z]{2}|\.go\.jp|\.edu|\.edu\.[a-z]{2}|\.ac\.[a-z]{2}|\.int|(^|\.)wikipedia\.org|(^|\.)doi\.org|(^|\.)arxiv\.org|(^|\.)nature\.com|(^|\.)science\.org|(^|\.)acm\.org|(^|\.)ieee\.org|(^|\.)nih\.gov|(^|\.)who\.int|(^|\.)oecd\.org|(^|\.)un\.org|(^|\.)worldbank\.org|(^|\.)statista\.com|(^|\.)reuters\.com|(^|\.)apnews\.com|(^|\.)bbc\.co\.uk|(^|\.)nytimes\.com|(^|\.)nikkei\.com|(^|\.)nhk\.or\.jp|(^|\.)w3\.org|(^|\.)ietf\.org|(^|\.)iso\.org|(^|\.)developer\.mozilla\.org|(^|\.)github\.com|(^|\.)scholar\.google\.com|(^|\.)pubmed\.ncbi\.nlm\.nih\.gov|(^|\.)e-stat\.go\.jp|(^|\.)stats\.gov\.cn)$/i;
const SOCIAL = /(^|\.)(twitter\.com|x\.com|facebook\.com|instagram\.com|linkedin\.com|youtube\.com|tiktok\.com|line\.me|threads\.net|pinterest\.com|weibo\.com|t\.me|discord\.gg|note\.com)$/i;

const ABOUT_RE = /(^|\/)(about|about-us|company|team|who-we-are|profile|corporate|kaisha|gaiyou|guanyu)(\/|$|\.)|会社概要|会社案内|私たちについて|企業情報|運営会社|关于我们|关于|公司简介|^about\b/i;
const CONTACT_RE = /(^|\/)(contact|contact-us|inquiry|enquiry|support|toiawase|lianxi)(\/|$|\.)|お問い合わせ|お問合せ|問い合わせ|联系我们|联系|^contact\b/i;
const QUESTION_RE = /[?？]\s*$|^(what|how|why|when|where|which|who|can|is|are|do|does|should)\b|^(なぜ|どう|どの|何|いつ|どこ|誰)|(とは|ですか|ますか|でしょうか)[?？]?$|^(什么|为什么|如何|怎么|怎样|哪|谁|是否)|(吗|呢)[?？]?$/i;
// Numbers that look like statistics: percentages, multiples, currencies, counts with units, years in context.
const STAT_RE = /\d[\d,.]*\s?(%|％|percent|per cent|x\b|×|倍|万|億|亿|千|百万|million|billion|k\b|件|人|社|名|个|家|年|ヶ月|か月|个月|円|元|ドル|美元|\$|€|£|¥|users|customers|clients|companies|countries|languages|hours|days|minutes|ms\b|times)|[$€£¥]\s?\d/gi;
const QUOTE_RE = /[“「『"]([^”」』"]{12,240})[”」』"]\s*(?:[—–-]{1,2}|―|，|,)\s*[A-Z぀-鿿]/;

function hostOf(href, base) { try { return new URL(href, base).hostname.toLowerCase(); } catch { return ""; } }
const sameSite = (a, b) => a === b || a === "www." + b || "www." + a === b;

function parseDate(s) {
  if (!s) return null;
  const d = new Date(String(s).trim());
  return Number.isNaN(d.getTime()) ? null : d;
}

// ---------- the checks ----------

/**
 * raw = { url, final, status, headers (Headers|object), html, truncated,
 *         bot: { status, error, mitigated } , robots: { status, text, error }, llms: { status, text, error, contentType },
 *         sitemap: { status, text, error, url, declared } , now: Date }
 */
export function evaluate(raw) {
  const now = raw.now || new Date();
  const getH = (k) => (raw.headers?.get ? raw.headers.get(k) : raw.headers?.[k]) || "";
  const doc = parseHtml(raw.html || "");
  const final = new URL(raw.final || raw.url);
  const host = final.hostname.toLowerCase();
  const path = final.pathname + final.search;
  const ld = parseJsonLd(doc.jsonld);
  const checks = [];
  const add = (cat, id, w, status, d = {}) => checks.push({ cat, id, w, status, d });

  // ===== 1. AI crawler access =====
  const robotsOk = raw.robots && !raw.robots.error && raw.robots.status === 200;
  const robotsMissing = raw.robots && !raw.robots.error && raw.robots.status >= 400 && raw.robots.status < 500;
  const robotsBroken = !robotsOk && !robotsMissing; // 5xx or network: crawlers may assume "disallow all"
  const parsed = parseRobots(robotsOk ? raw.robots.text : "");
  const bots = AI_BOTS.map((b) => {
    const r = robotsBroken ? { allowed: false, specific: false } : isAllowed(parsed, b.token, final.pathname || "/");
    return { ...b, allowed: r.allowed, specific: r.specific };
  });
  const blockedSearch = bots.filter((b) => b.kind === "search" && !b.allowed).map((b) => b.token);
  const blockedTrain = bots.filter((b) => b.kind === "training" && !b.allowed).map((b) => b.token);
  add("access", "ai_search", 3, robotsBroken ? "fail" : blockedSearch.length === 0 ? "pass" : blockedSearch.length >= 2 ? "fail" : "warn",
    { blocked: blockedSearch, robots: robotsOk ? "ok" : robotsMissing ? "missing" : "error" });
  add("access", "ai_training", 1, robotsBroken ? "warn" : blockedTrain.length === 0 ? "pass" : "warn", { blocked: blockedTrain });

  const metaRobots = [doc.meta("robots"), doc.meta("googlebot"), doc.meta("gptbot"), getH("x-robots-tag")].filter(Boolean).join(", ").toLowerCase();
  const noindex = /\b(noindex|none)\b/.test(metaRobots);
  const noai = /\b(noai|noimageai|nosnippet|max-snippet:\s*0)\b/.test(metaRobots);
  add("access", "meta_robots", 2, noindex ? "fail" : noai ? "warn" : "pass", { value: metaRobots.slice(0, 120) });

  // GPTBot UA vs. browser UA: a CDN/WAF that challenges bots makes the site invisible even if robots.txt allows it.
  const bs = raw.bot?.status || 0;
  const botBlocked = raw.bot?.error || bs === 401 || bs === 403 || bs === 429 || bs >= 500 || raw.bot?.mitigated;
  add("access", "bot_status", 3, botBlocked && raw.status === 200 ? "fail" : bs && bs !== raw.status ? "warn" : "pass",
    { browser: raw.status, bot: raw.bot?.error ? raw.bot.error : bs, mitigated: !!raw.bot?.mitigated });

  // ===== 2. Machine-readable discovery =====
  const llms = raw.llms || {};
  const llmsText = !llms.error && llms.status === 200 ? String(llms.text || "") : "";
  const llmsIsHtml = /<html|<!doctype/i.test(llmsText.slice(0, 500)) || /text\/html/i.test(llms.contentType || "");
  const llmsH1 = /^\s*#\s+\S/.test(llmsText);
  const llmsLinks = (llmsText.match(/\[[^\]]+\]\([^)]+\)/g) || []).length;
  add("discovery", "llms_txt", 2, !llmsText || llmsIsHtml ? "fail" : llmsH1 && llmsLinks > 0 ? "pass" : "warn",
    { found: !!llmsText && !llmsIsHtml, h1: llmsH1, links: llmsLinks });

  const sm = raw.sitemap || {};
  const smOk = !sm.error && sm.status === 200 && /<(urlset|sitemapindex)\b/i.test(sm.text || "");
  const smUrls = smOk ? ((sm.text.match(/<loc>/gi) || []).length) : 0;
  add("discovery", "sitemap", 2, smOk ? (parsed.sitemaps.length ? "pass" : "warn") : "fail", { declared: parsed.sitemaps.length > 0, urls: smUrls });

  const canonical = doc.links.find((l) => /(^|\s)canonical(\s|$)/i.test(l.rel || ""))?.href;
  let canonStatus = "fail", canonHost = "";
  if (canonical) {
    canonHost = hostOf(canonical, final);
    canonStatus = /^https?:\/\//i.test(canonical) && sameSite(canonHost, host) ? "pass" : "warn";
  }
  add("discovery", "canonical", 2, canonStatus, { href: canonical || "", host: canonHost });

  add("discovery", "html_lang", 1, /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i.test(doc.lang) ? "pass" : doc.lang ? "warn" : "fail", { lang: doc.lang });

  const hreflangs = doc.links.filter((l) => /alternate/i.test(l.rel || "") && l.hreflang).map((l) => l.hreflang);
  add("discovery", "hreflang", 1, hreflangs.length >= 2 ? "pass" : "warn", { langs: hreflangs.slice(0, 8) });

  // ===== 3. Structured data =====
  add("schema", "jsonld", 3, ld.blocks === 0 ? "fail" : ld.errors > 0 ? "warn" : "pass", { blocks: ld.blocks, errors: ld.errors, types: ld.types.slice(0, 10) });
  const orgNode = ld.nodes.find((n) => typeNames(n).some(isOrgType));
  add("schema", "organization", 2, orgNode ? "pass" : "fail", { type: orgNode ? typeNames(orgNode)[0] : "" });
  add("schema", "website", 1, ld.types.includes("WebSite") ? "pass" : "warn", {});
  const sameAs = ld.nodes.flatMap((n) => [].concat(n.sameAs || [])).filter((x) => typeof x === "string");
  add("schema", "same_as", 2, sameAs.length >= 2 ? "pass" : sameAs.length === 1 ? "warn" : "fail", { count: sameAs.length });
  const rich = ld.types.filter((t) => RICH_TYPES.has(t));
  add("schema", "rich_types", 2, rich.length ? "pass" : "warn", { types: rich });
  const article = ld.nodes.find((n) => typeNames(n).some((t) => ARTICLE_TYPES.has(t)));
  if (article) {
    const missing = ["author", "datePublished", "dateModified"].filter((k) => !article[k]);
    add("schema", "article_meta", 2, missing.length === 0 ? "pass" : missing.length === 3 ? "fail" : "warn", { missing });
  }
  add("schema", "faq", 1, ld.types.includes("FAQPage") ? "pass" : "warn", {});
  const isHome = final.pathname === "/" || final.pathname === "";
  if (!isHome) add("schema", "breadcrumb", 1, ld.types.includes("BreadcrumbList") ? "pass" : "warn", {});

  // ===== 4. Content extractability =====
  const words = wordUnits(doc.mainText.length > doc.bodyText.length * 0.3 ? doc.mainText : doc.bodyText);
  add("content", "text_volume", 3, words < 60 ? "fail" : words < 250 ? "warn" : "pass", { words, spa: doc.spaRoot });

  const h1s = doc.headings.filter((h) => h.level === 1);
  add("content", "h1", 2, h1s.length === 1 ? "pass" : h1s.length === 0 ? "fail" : "warn", { count: h1s.length, text: h1s[0]?.text.slice(0, 80) || "" });

  const levels = doc.headings.map((h) => h.level);
  let skips = 0;
  for (let i = 1; i < levels.length; i++) if (levels[i] > levels[i - 1] + 1) skips++;
  const h2 = levels.filter((l) => l === 2).length;
  add("content", "headings", 2, h2 >= 2 && skips === 0 ? "pass" : h2 === 0 ? "fail" : "warn", { h2, skips, total: levels.length });

  const tw = doc.title ? displayWidth(doc.title) : 0;
  add("content", "title", 2, !doc.title ? "fail" : tw >= 20 && tw <= 70 ? "pass" : "warn", { text: (doc.title || "").slice(0, 100), width: tw });

  const desc = doc.meta("description") || "";
  const dw = displayWidth(desc);
  add("content", "description", 2, !desc ? "fail" : dw >= 70 && dw <= 320 ? "pass" : "warn", { text: desc.slice(0, 200), width: dw });

  const paraUnits = doc.paragraphs.map((p) => wordUnits(p)).filter((n) => n >= 5);
  const longParas = paraUnits.filter((n) => n > 120).length;
  add("content", "paragraphs", 1, paraUnits.length < 3 ? "warn" : longParas / paraUnits.length > 0.3 ? "warn" : "pass", { count: paraUnits.length, long: longParas });

  add("content", "lists_tables", 1, doc.lists + doc.tables > 0 ? "pass" : "warn", { lists: doc.lists, tables: doc.tables });

  const qHeads = doc.headings.filter((h) => h.level >= 2 && QUESTION_RE.test(h.text));
  add("content", "question_headings", 2, qHeads.length >= 2 ? "pass" : qHeads.length === 1 ? "warn" : "fail", { count: qHeads.length, example: qHeads[0]?.text.slice(0, 80) || "" });

  const imgs = doc.images.filter((i) => i.src || i["data-src"] || i.srcset);
  const withAlt = imgs.filter((i) => "alt" in i).length; // alt="" is valid for decorative images
  const ratio = imgs.length ? withAlt / imgs.length : 1;
  add("content", "img_alt", 1, ratio >= 0.9 ? "pass" : ratio >= 0.6 ? "warn" : "fail", { total: imgs.length, missing: imgs.length - withAlt, pct: Math.round(ratio * 100) });

  // ===== 5. Citability & trust =====
  const content = doc.mainText.length > 200 ? doc.mainText : doc.bodyText;
  const stats = (content.match(STAT_RE) || []).length;
  add("trust", "statistics", 2, stats >= 3 ? "pass" : stats >= 1 ? "warn" : "fail", { count: stats });

  const quotes = doc.blockquotes.length + doc.qTags + (QUOTE_RE.test(content) ? 1 : 0);
  add("trust", "quotes", 1, quotes > 0 ? "pass" : "warn", { count: quotes });

  const extHosts = [...new Set(doc.anchors.map((a) => hostOf(a.href || "", final)).filter((h) => h && !sameSite(h, host) && !h.endsWith("." + host.replace(/^www\./, ""))))];
  const authority = extHosts.filter((h) => AUTHORITY.test(h));
  const otherExt = extHosts.filter((h) => !AUTHORITY.test(h) && !SOCIAL.test(h));
  add("trust", "citations", 2, authority.length >= 1 ? "pass" : otherExt.length >= 1 ? "warn" : "fail", { authority: authority.slice(0, 5), external: extHosts.length });

  const linkTest = (re, a) => re.test((a.href || "").replace(/^https?:\/\/[^/]+/i, "")) || re.test((a.text || "").trim());
  const hasAbout = doc.anchors.some((a) => linkTest(ABOUT_RE, a)) || /about|会社概要/i.test(final.pathname);
  const hasContact = doc.anchors.some((a) => linkTest(CONTACT_RE, a) || /^(mailto|tel):/i.test(a.href || "")) || /<form\b/i.test(raw.html || "");
  add("trust", "about_contact", 2, hasAbout && hasContact ? "pass" : hasAbout || hasContact ? "warn" : "fail", { about: hasAbout, contact: hasContact });

  const author = doc.meta("author") || doc.meta("article:author") || doc.links.some((l) => /(^|\s)author(\s|$)/i.test(l.rel || "")) ||
    ld.nodes.some((n) => n.author || n.founder || typeNames(n).includes("Person")) || doc.bylineClass;
  add("trust", "author", 1, author ? "pass" : "warn", {});

  const dates = [
    ...ld.nodes.flatMap((n) => [n.dateModified, n.datePublished]),
    doc.meta("article:modified_time"), doc.meta("article:published_time"), doc.meta("og:updated_time"), doc.meta("last-modified"),
    ...doc.times,
  ].map(parseDate).filter((d) => d && d <= new Date(now.getTime() + 86400000 * 2));
  const newest = dates.sort((a, b) => b - a)[0];
  const ageDays = newest ? Math.round((now - newest) / 86400000) : null;
  add("trust", "freshness", 1, newest ? (ageDays <= 550 ? "pass" : "warn") : "warn", { date: newest ? newest.toISOString().slice(0, 10) : "", days: ageDays });

  add("trust", "https", 2, final.protocol === "https:" ? "pass" : "fail", { hsts: !!getH("strict-transport-security") });

  return { checks, bots, page: { title: doc.title || "", lang: doc.lang, words, host, final: final.href, truncated: !!raw.truncated }, path };
}

// ---------- scoring ----------

export function score(checks) {
  const cats = CATEGORIES.map((c) => {
    const items = checks.filter((x) => x.cat === c.id);
    const total = items.reduce((n, x) => n + x.w, 0);
    const got = items.reduce((n, x) => n + x.w * VALUE[x.status], 0);
    const ratio = total ? got / total : 1;
    return { id: c.id, weight: c.weight, ratio, points: ratio * c.weight, pass: items.filter((x) => x.status === "pass").length, count: items.length };
  });
  const total = Math.round(cats.reduce((n, c) => n + c.points, 0));
  const grade = total >= 85 ? "A" : total >= 70 ? "B" : total >= 55 ? "C" : total >= 40 ? "D" : "E";
  // Impact = points this item would add if it passed.
  const impact = (x) => {
    const c = CATEGORIES.find((k) => k.id === x.cat);
    const sum = checks.filter((y) => y.cat === x.cat).reduce((n, y) => n + y.w, 0);
    return (c.weight * x.w / sum) * (1 - VALUE[x.status]);
  };
  const top = checks.filter((x) => x.status !== "pass").map((x) => ({ ...x, impact: impact(x) }))
    .sort((a, b) => b.impact - a.impact || (a.status === "fail" ? -1 : 1)).slice(0, 3);
  for (const x of checks) x.impact = Math.round(impact(x) * 10) / 10;
  return { total, grade, cats, top: top.map((x) => x.id) };
}
