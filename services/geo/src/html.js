// A small, forgiving HTML extractor. It reads the raw HTML exactly as a
// non-JavaScript crawler (GPTBot, ClaudeBot, PerplexityBot…) would see it.
// Not a full parser: enough structure for rule-based checks, pure JS so it runs in Node tests too.

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", copy: "©", reg: "®", hellip: "…", mdash: "—", ndash: "–", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", laquo: "«", raquo: "»", middot: "·", bull: "•", trade: "™", yen: "¥", euro: "€" };

export function decodeEntities(s) {
  return String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      try { return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m; } catch { return m; }
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

export function parseAttrs(s) {
  const out = {};
  const re = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(s || ""))) {
    const k = m[1].toLowerCase();
    if (!(k in out)) out[k] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? "");
  }
  return out;
}

export const stripTags = (s) => decodeEntities(String(s).replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();

function removeElements(html, names) {
  let out = html;
  for (const n of names) out = out.replace(new RegExp(`<${n}\\b[^>]*>[\\s\\S]*?<\\/${n}\\s*>`, "gi"), " ");
  return out;
}

function inner(html, name) {
  const m = new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)<\\/${name}\\s*>`, "i").exec(html);
  return m ? m[1] : null;
}

function all(html, re) {
  const out = [];
  let m;
  re.lastIndex = 0;
  while ((m = re.exec(html))) out.push(m);
  return out;
}

const CJK = /[぀-ヿ㐀-䶿一-鿿豈-﫿가-힯]/g;

/** Rough "word" count that treats two CJK characters as one word. */
export function wordUnits(text) {
  const cjk = (text.match(CJK) || []).length;
  const latin = (text.replace(CJK, " ").match(/[A-Za-z0-9À-ɏ]+(?:['’-][A-Za-z0-9À-ɏ]+)*/g) || []).length;
  return Math.round(latin + cjk / 2);
}

/** Display width: CJK characters count as 2 (roughly how SERPs truncate). */
export function displayWidth(text) {
  const cjk = (text.match(CJK) || []).length;
  return [...text].length + cjk;
}

export function parseHtml(raw) {
  let html = String(raw || "").replace(/<!--[\s\S]*?-->/g, " ");

  const scripts = all(html, /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi).map((m) => ({ attrs: parseAttrs(m[1]), body: m[2] }));
  const jsonld = scripts.filter((s) => /ld\+json/i.test(s.attrs.type || "")).map((s) => s.body.trim());
  const scriptBytes = scripts.reduce((n, s) => n + s.body.length, 0);
  html = removeElements(html, ["script", "style", "noscript", "template", "svg", "iframe", "object"]);

  const htmlTag = /<html\b([^>]*)>/i.exec(html);
  const lang = htmlTag ? parseAttrs(htmlTag[1]).lang || "" : "";
  const head = inner(html, "head") ?? html;
  const titleM = /<title\b[^>]*>([\s\S]*?)<\/title\s*>/i.exec(head) || /<title\b[^>]*>([\s\S]*?)<\/title\s*>/i.exec(html);
  const title = titleM ? stripTags(titleM[1]) : null;

  const metas = all(html, /<meta\b([^>]*)>/gi).map((m) => parseAttrs(m[1]));
  const links = all(html, /<link\b([^>]*)>/gi).map((m) => parseAttrs(m[1]));
  const meta = (name) => metas.find((x) => (x.name || "").toLowerCase() === name || (x.property || "").toLowerCase() === name)?.content ?? null;

  let body = inner(html, "body") ?? html.replace(/<head\b[\s\S]*?<\/head\s*>/i, " ");
  // Main content: <main>, else <article>, else body without chrome.
  const main = inner(body, "main") ?? inner(body, "article") ?? removeElements(body, ["nav", "header", "footer", "aside"]);
  const mainNoChrome = removeElements(main, ["nav", "aside"]);

  const headings = all(body, /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1\s*>/gi).map((m) => ({ level: Number(m[1]), text: stripTags(m[2]) }));
  const paragraphs = all(mainNoChrome, /<p\b[^>]*>([\s\S]*?)<\/p\s*>/gi).map((m) => stripTags(m[1])).filter((t) => t.length > 0);
  const lists = all(mainNoChrome, /<(ul|ol|dl)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi).filter((m) => (m[2].match(/<(li|dt)\b/gi) || []).length >= 2).length;
  const tables = all(mainNoChrome, /<table\b[^>]*>([\s\S]*?)<\/table\s*>/gi).filter((m) => /<t[dh]\b/i.test(m[1])).length;
  const images = all(body, /<img\b([^>]*)>/gi).map((m) => parseAttrs(m[1]));
  const anchors = all(body, /<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi).map((m) => ({ ...parseAttrs(m[1]), text: stripTags(m[2]) }));
  const blockquotes = all(mainNoChrome, /<blockquote\b[^>]*>([\s\S]*?)<\/blockquote\s*>/gi).map((m) => stripTags(m[1]));
  const qTags = (mainNoChrome.match(/<q\b/gi) || []).length;
  const times = all(body, /<time\b([^>]*)>/gi).map((m) => parseAttrs(m[1]).datetime).filter(Boolean);
  const bodyText = stripTags(body);
  const mainText = stripTags(mainNoChrome);
  // Empty SPA mount points: <div id="root"></div>, <div id="__next">, <div id="app">…
  const spaRoot = /<div\b[^>]*\bid=["'](root|app|__next|__nuxt|svelte)["'][^>]*>\s*<\/div>/i.test(body);
  const bylineClass = /class=["'][^"']*\b(author|byline|writer)\b/i.test(body);

  return { lang, title, metas, links, meta, jsonld, scriptBytes, scriptCount: scripts.length, headings, paragraphs, lists, tables, images, anchors, blockquotes, qTags, times, bodyText, mainText, spaRoot, bylineClass, htmlBytes: String(raw || "").length };
}
