// 検索エンジンと AI アシスタント向けの情報：<head> のメタ、JSON-LD、robots.txt、sitemap.xml、llms.txt
import { LANGS } from "./i18n.js";

export const ORIGIN = "https://attention-alpha.com";
const prefix = (lang) => (lang === "en" ? "" : `/${lang}`);
const pathOf = (lang, page) => prefix(lang) + page || "/";
const urlOf = (lang, page) => ORIGIN + pathOf(lang, page);
const LOCALE = { en: "en_US", ja: "ja_JP", zh: "zh_CN" };
const HREFLANG = { en: "en", ja: "ja", zh: "zh-Hans" };

/** 公開しているページ（sitemap と hreflang の元） */
export const PAGES_LIST = ["", "/about", "/contact", "/privacy"];

const text = (s) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ");
const attr = (s) => s.replace(/"/g, "&quot;");

const ORG = (lang, desc) => ({
  "@type": "Organization",
  "@id": `${ORIGIN}/#org`,
  name: "Attention Alpha",
  url: ORIGIN + "/",
  logo: { "@type": "ImageObject", url: `${ORIGIN}/logo.png`, width: 512, height: 512 },
  image: `${ORIGIN}/og.png`,
  slogan: "Attention is all we have.",
  founder: { "@type": "Person", name: "K.Y." },
  email: "hello@attention-alpha.com",
  contactPoint: { "@type": "ContactPoint", contactType: "customer support", email: "hello@attention-alpha.com" },
  description: desc,
  address: { "@type": "PostalAddress", addressLocality: "Tokyo", addressCountry: "JP" },
  knowsAbout: ["Artificial intelligence", "Human connection", "AI product engineering", "Web design", "Search engine optimization", "Generative engine optimization"],
});

function jsonld(lang, page, title, desc, homeDesc) {
  const url = urlOf(lang, page);
  const graph = [
    ORG(lang, homeDesc),
    { "@type": "WebSite", "@id": `${ORIGIN}/#website`, url: ORIGIN + "/", name: "Attention Alpha", inLanguage: LANGS.map((l) => HREFLANG[l]), publisher: { "@id": `${ORIGIN}/#org` } },
    { "@type": page === "/about" ? "AboutPage" : "WebPage", "@id": url + "#page", url, name: title, description: desc, inLanguage: HREFLANG[lang], isPartOf: { "@id": `${ORIGIN}/#website` }, ...(page === "/ida" ? { about: { "@id": `${ORIGIN}/ida#app` } } : { about: { "@id": `${ORIGIN}/#org` } }) },
  ];
  if (page === "/ida") {
    graph.push({
      "@type": "SoftwareApplication",
      "@id": `${ORIGIN}/ida#app`,
      name: "IDA",
      alternateName: "あいだ",
      url: "https://ida.attention-alpha.com/",
      applicationCategory: "SocialNetworkingApplication",
      operatingSystem: "Web",
      inLanguage: "ja",
      description: desc,
      image: `${ORIGIN}/og-ida.png`,
      audience: { "@type": "PeopleAudience", suggestedMinAge: 18 },
      publisher: { "@id": `${ORIGIN}/#org` },
    });
  }
  // </script> を含めないよう < をエスケープ
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
}

/** <head> に入れる canonical / hreflang / OG / Twitter / JSON-LD */
export function seoHead({ lang, page, title, desc, homeDesc }) {
  const url = urlOf(lang, page);
  const img = page === "/ida" ? `${ORIGIN}/og-ida.png` : `${ORIGIN}/og.png`;
  const alt = page === "/ida" ? "IDA（あいだ）— 誰かと、話してみたくなる。" : "Attention Alpha — Attention is all we have.";
  const t = attr(text(title)), d = attr(text(desc));
  return [
    `<link rel="canonical" href="${url}">`,
    ...LANGS.map((l) => `<link rel="alternate" hreflang="${HREFLANG[l]}" href="${urlOf(l, page)}">`),
    `<link rel="alternate" hreflang="x-default" href="${urlOf("en", page)}">`,
    `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="Attention Alpha">`,
    `<meta property="og:title" content="${t}">`,
    `<meta property="og:description" content="${d}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${img}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${attr(alt)}">`,
    `<meta property="og:locale" content="${LOCALE[lang]}">`,
    ...LANGS.filter((l) => l !== lang).map((l) => `<meta property="og:locale:alternate" content="${LOCALE[l]}">`),
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${t}">`,
    `<meta name="twitter:description" content="${d}">`,
    `<meta name="twitter:image" content="${img}">`,
    `<script type="application/ld+json">${jsonld(lang, page, text(title), text(desc), text(homeDesc))}</script>`,
  ].join("\n");
}

export function robotsTxt(preview) {
  if (preview) return "User-agent: *\nDisallow: /\n";
  return `# Attention Alpha — search engines and AI assistants are welcome.\nUser-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${ORIGIN}/sitemap.xml\n`;
}

export function sitemapXml(lastmod) {
  const urls = PAGES_LIST.flatMap((page) =>
    LANGS.map(
      (lang) => `  <url>
    <loc>${urlOf(lang, page)}</loc>
    <lastmod>${lastmod}</lastmod>
${LANGS.map((l) => `    <xhtml:link rel="alternate" hreflang="${HREFLANG[l]}" href="${urlOf(l, page)}"/>`).join("\n")}
    <xhtml:link rel="alternate" hreflang="x-default" href="${urlOf("en", page)}"/>
  </url>`,
    ),
  );
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
</urlset>
`;
}

// AI アシスタント向けの要約（https://llmstxt.org/）。会社の考え方と、IDA の説明は分けて書く
export const LLMS_TXT = `# Attention Alpha

> Attention Alpha is an AI lab and studio in Tokyo. AI learned to pay attention. We build ways for people to pay attention to each other — so the age of intelligent machines becomes an age of closer humans.

Motto: "Attention is all we have."

## Company

- Thesis: Intelligence is abundant. Attention is not. We talk to machines more than ever; many questions are simply answered, but some needs can only be met by another person.
- Belief: Humanity's brightest moments happen between people. In Japanese, the word for a human being, 人間 (ningen), is written with two characters: person (人) and between (間).
- People spark people: new ideas, courage and chances usually arrive through someone else.
- AI should connect, not replace: good AI widens the channels between people instead of standing in the middle of them.
- Attention is the scarce resource: we design for attention given well, measured in people met and ideas sparked, not time on a screen.
- Based in Tokyo, Japan.

## Products

- [IDA (あいだ)](https://ida.attention-alpha.com/about): Introductions that start from what you want to talk about. Write two or three lines about what is on your mind; IDA finds one person a conversation could grow from and shows you a single introduction card. A conversation opens only if both people choose to talk, and the first word is always sent by a person, not by AI. Introductions use only text the user approved. Invite-only, 18+, currently in Japanese. Demo: https://ida.attention-alpha.com/
- [Free GEO report](https://geo.attention-alpha.com/en) (無料GEO診断): a free check of how visible a website is in AI search, with a report and suggestions. Japanese: https://geo.attention-alpha.com/ja, Chinese: https://geo.attention-alpha.com/zh
- [Alpha Sign (demo)](https://preview-sign.attention-alpha.com/en): e-signatures paid per document, with no monthly fee, connected to Slack and other tools. This is a public demo/preview; the commercial version (with qualified timestamps and electronic signatures) is planned. Japanese: https://preview-sign.attention-alpha.com/ja, Chinese: https://preview-sign.attention-alpha.com/zh
- Exploring: an intent inbox where people tell their own AI what they are looking for or can offer, and only what they approve is shared (for example IDA Market, for what people need and can offer).
- Research: an open, consent-first network where people's agents can meet without sharing private conversations.

## Studio

Alongside our own products, we work with teams on:

- AI product engineering: from prototype to production — LLM apps, agents, evaluation and cost controls.
- Generative systems: pipelines that put models to work on content, data and tools, with review steps and clear limits.
- Web design: websites and product pages with clear structure and considered motion.
- SEO & GEO: being found by search engines and by AI assistants — structured content, technical SEO and generative engine optimization.

## Pages

- [Home (English)](${ORIGIN}/)
- [ホーム（日本語）](${ORIGIN}/ja)
- [首页（中文）](${ORIGIN}/zh)
- [About](${ORIGIN}/about) — why Attention Alpha exists, a note from the founder (K.Y.)
- [Contact](${ORIGIN}/contact) — contact form, or email hello@attention-alpha.com
- [Privacy Policy](${ORIGIN}/privacy) (Japanese version authoritative: ${ORIGIN}/ja/privacy)
- [About IDA (English)](https://ida.attention-alpha.com/about?lang=en)
- [IDA について（日本語）](https://ida.attention-alpha.com/about?lang=ja)
- [关于 IDA（中文）](https://ida.attention-alpha.com/about?lang=zh)
`;
