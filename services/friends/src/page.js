// HTML rendering. Every value that can come from a user (nickname, public name) goes through esc().
import { BRAND, LANGS, UNLOCK_MIN, HIDDEN_MIN, OPERATOR, CONTACT_EMAIL } from "./config.js";
import { UI, fill } from "./i18n.js";
import { SELF_QUESTIONS, OTHER_QUESTIONS, SCALE, ADJECTIVES, PICK } from "./quiz.js";
import { SCENES, titleOf, filterTier, matchTier, agentTitle, QUOTES, HIDDEN, typeLabel, POLE_DESC, gapTier, agreeTier } from "./content.js";
import { compare, combine } from "./quiz.js";
import { RESEARCH, PRIVACY, TERMS, LEGAL_UPDATED } from "./legal.js";
import { qrSvg } from "./qr.js";

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const json = (o) => JSON.stringify(o).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");

const MARK = `<circle cx="12" cy="16" r="9" fill="#F2603E"/><circle cx="20" cy="16" r="9" fill="#5B4BDB" fill-opacity=".85"/><path d="M16 8.6a9 9 0 0 1 0 14.8a9 9 0 0 1 0-14.8z" fill="#1E1B2E"/>`;
export const LOGO = `<svg viewBox="0 0 32 32" aria-hidden="true">${MARK}</svg>`;
export const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${MARK}</svg>`;

const adjLabel = (lang, id) => ADJECTIVES.find((a) => a.id === id)?.[lang] ?? id;
// "旅行特种兵" → "旅▢▢▢兵": keeps the first and last character (spaces kept) for the friend-side teaser.
const mask = (s) => [...s].map((ch, i, a) => (i === 0 || i === a.length - 1 || ch === " " ? ch : "▢")).join("");
const q = (s, lang) => (s ? (lang === "en" ? `“${s}”` : `「${s}」`) : "");

function layout(ctx, { title, desc, body, canonical, alternates = false, noindex = false, data = null, ogImage = true }) {
  const { lang, origin } = ctx;
  const t = UI[lang];
  const b = BRAND[lang];
  const fullTitle = title ? `${title} | ${b.name}` : `${b.name}｜${t.homeTitle}`;
  const base = ctx.canonicalOrigin || origin;
  const alt = alternates
    ? LANGS.map((l) => `<link rel="alternate" hreflang="${UI[l].htmlLang}" href="${base}${alternates.replace("{lang}", l)}">`).join("") +
      `<link rel="alternate" hreflang="x-default" href="${base}${alternates.replace("{lang}", "zh")}">`
    : "";
  const langMenu = LANGS.map((l) => {
    const href = ctx.langQuery ? `${ctx.path}?lang=${l}` : ctx.path.replace(/^\/(zh|ja|en)(?=\/|$)/, `/${l}`);
    return `<a href="${esc(href)}" hreflang="${UI[l].htmlLang}" lang="${UI[l].htmlLang}"${l === lang ? ' aria-current="true"' : ""}>${UI[l].langName}</a>`;
  }).join("");
  const og = ogImage ? `<meta property="og:image" content="${base}/og/${lang}.jpg?v=${ctx.assetV}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">` : "";
  return `<!doctype html>
<html lang="${t.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc || t.homeDesc)}">
${noindex || ctx.env?.ENVIRONMENT === "preview" ? '<meta name="robots" content="noindex,nofollow">' : ""}
${canonical ? `<link rel="canonical" href="${base}${canonical}">` : ""}${alt}
<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(b.full)}">
<meta property="og:title" content="${esc(title || `${b.name}｜${b.tagline}`)}"><meta property="og:description" content="${esc(desc || t.homeDesc)}">
${og}
<meta name="theme-color" content="#FBF7F2">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/fonts.css?v=${ctx.fontV}">
<link rel="stylesheet" href="/style.css?v=${ctx.assetV}">
</head>
<body>
<header class="top"><a class="brand" href="/${lang}">${LOGO}<span>${esc(b.short)}</span><small>${esc(b.full.replace(/^FBTI\s*[·]?\s*/, ""))}</small></a><nav class="langs" aria-label="Language">${langMenu}</nav></header>
<main>${body}</main>
<footer class="foot"><nav><a href="/${lang}/research">${t.footerResearch}</a><a href="/${lang}/privacy">${t.footerPrivacy}</a><a href="/${lang}/terms">${t.footerTerms}</a><a href="mailto:${CONTACT_EMAIL}">${t.footerContact}</a></nav>
<p class="disclaimer">${esc(t.disclaimer)}</p>${t.draftNote ? `<p class="disclaimer">${esc(t.draftNote)}</p>` : ""}<p class="tiny">© ${new Date().getUTCFullYear()} ${esc(b.full)} · ${t.operatedBy}<a href="${OPERATOR.url}">${OPERATOR.name}</a></p></footer>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
${data ? `<script type="application/json" id="fr-data">${json(data)}</script>` : ""}
<script src="/app.js?v=${ctx.assetV}" defer></script>
</body>
</html>`;
}

// ---------- Home ----------
export function renderHome(ctx, { ownerToken }) {
  const t = UI[ctx.lang];
  const l = ctx.lang;
  const body = `
<div class="wrap wide">
  <section class="hero hero-grid">
    <div>
      <p class="kicker">${esc(BRAND[l].report)}</p>
      <h1>${t.homeTitle}</h1>
      <p class="sub">${t.homeSub}</p>
      <div class="modes">
        <a class="mode main" href="/${l}/game"><span class="mname">${t.gameName} <em>${t.gameBadge}</em></span><span class="mmeta">${t.gameMeta}</span><span class="btn grad">${t.gameCta} →</span></a>
        <a class="mode" href="/${l}/classic"><span class="mname">${t.classicName}</span><span class="mmeta">${t.classicMeta}</span><span class="mlink">${t.classicCta} →</span></a>
      </div>
      ${ownerToken ? `<p style="margin-top:14px"><a class="btn ghost small" href="/me/${esc(ownerToken)}">${t.continueMine}</a></p>` : ""}
    </div>
    <div class="demo" aria-hidden="true">
      <div class="t s"><span>${t.demoSelf}</span><b>${t.demoSelfTitle}</b><i>ENFP</i></div>
      <div class="t f"><span>${t.demoFriends}</span><b>${t.demoFriendsTitle}</b><i>ISFP</i></div>
      <div class="line">${t.demoFilter}</div>
    </div>
  </section>
  <div class="home-cols">
    <section class="card"><h2>${t.howTitle}</h2><ol class="steps">${t.how.map(([h, s]) => `<li><b>${h}</b><span>${s}</span></li>`).join("")}</ol></section>
    <section class="card"><h2>${t.whyTitle}</h2><p class="small">${t.whyBody}</p><a class="small" href="/${l}/research">${t.whyMore}</a></section>
    <section class="card"><h2>${t.anonTitle}</h2><p class="small">${t.anonBody}</p></section>
  </div>
  <p class="center" style="margin:26px 0 8px"><a class="btn grad" href="/${l}/game">${t.gameCta} →</a></p>
</div>`;
  return layout({ ...ctx, path: `/${l}` }, { title: "", desc: t.homeDesc, body, canonical: `/${l}`, alternates: "/{lang}" });
}

// ---------- Quiz building blocks (work without JS: all steps visible, one long form) ----------
function classicSteps(lang, mode, name) {
  const t = UI[lang];
  const list = mode === "self" ? SELF_QUESTIONS : OTHER_QUESTIONS;
  const total = list.length;
  const sc = SCALE[lang];
  const qs = list.map((qq, i) => {
    const text = fill(qq[mode === "self" ? "self" : "other"][lang], { n: esc(name) });
    return `<fieldset class="step" data-q="${i + 1}"><legend class="qcount">${fill(t.qOf, { i: i + 1, total })}</legend><p class="qtext" id="qt${qq.id}">${text}</p>
<div class="slide"><output class="readout" for="r${qq.id}">${sc[2]}</output><input type="range" id="r${qq.id}" name="q${qq.id}" min="0" max="100" step="1" value="50" aria-labelledby="qt${qq.id}" data-labels="${esc(JSON.stringify(sc))}"><div class="ends"><span>${sc[0]}</span><span>${sc[4]}</span></div></div>
${i === 0 ? `<p class="tiny muted center jsonly-block">${t.slideHint}</p>` : ""}
<div class="navrow jsonly"><button type="button" class="linkbtn" data-back>${t.back}</button><button type="button" class="btn small" data-next>${t.next} →</button></div></fieldset>`;
  }).join("");
  const adjTitle = mode === "self" ? t.adjTitle : fill(t.adjTitleOther, { n: esc(name) });
  const chips = ADJECTIVES.map((a) => `<label class="chip"><input type="checkbox" name="adj" value="${a.id}">${a[lang]}</label>`).join("");
  return `${qs}<fieldset class="step" data-adj><legend>${adjTitle}</legend><p class="small muted" data-adjcount>${fill(t.adjHint, { k: 0 })}</p><div class="chips">${chips}</div>
<div class="navrow"><button type="button" class="linkbtn jsonly" data-back>${t.back}</button><button class="btn grad" type="submit" data-submit>${mode === "self" ? t.submitSelf : t.submitRate}</button></div></fieldset>`;
}

function sceneSteps(lang, mode, name) {
  const t = UI[lang];
  const total = SCENES.length;
  const prompt = mode === "other" ? `<p class="sprompt">${fill(t.friendPrompt, { n: esc(name) })}</p>` : "";
  const cards = SCENES.map((s, i) => {
    const opts = s.options.map((o, k) => `<label class="choice opt"><input type="radio" name="c${i}" value="${k}" required><span class="ol">${"ABCD"[k]}</span><span>${o[lang]}</span></label>`).join("");
    return `<fieldset class="step sstep" data-q="${i + 1}"><legend class="qcount">${fill(t.sceneOf, { i: i + 1, total })}</legend><div class="scene">${prompt}<p class="stext">${s.text[lang]}</p></div><div class="choices">${opts}</div>
<div class="navrow jsonly"><button type="button" class="linkbtn" data-back>${t.back}</button><button type="button" class="btn small nextbtn" data-next>${t.next} →</button></div></fieldset>`;
  }).join("");
  const done = `<fieldset class="step center" data-final><legend class="qcount">${total} / ${total} ✓</legend><div style="font-size:52px;margin:10px 0">🕵️</div>
<div class="navrow"><button type="button" class="linkbtn jsonly" data-back>${t.back}</button><button class="btn grad" type="submit" data-submit>${mode === "self" ? t.gameSubmit : t.gameRateSubmit}</button></div></fieldset>`;
  return cards + done;
}

const errorBox = (lang, code) => (code ? `<div class="error" role="alert">${esc(UI[lang].err[code] || UI[lang].err.generic)}</div>` : "");
const soundBtn = (t) => `<button type="button" class="sound jsonly" data-sound data-on="${esc(t.soundOn)}" data-off="${esc(t.soundOff)}" aria-pressed="false">🔇 ${t.soundOff}</button>`;

export function renderStart(ctx, { mode, error, via, nickname = "" }) {
  const t = UI[ctx.lang];
  const l = ctx.lang;
  const game = mode === "game";
  const body = `
<div class="wrap">
  <form class="quiz${game ? " game" : ""}" method="post" action="/${l}/${mode}" data-quiz data-pick="${PICK}" novalidate>
    <div class="quizhead jsonly"><div class="bar" aria-hidden="true"><i></i></div>${game ? soundBtn(t) : ""}</div>
    ${errorBox(l, error)}
    <fieldset class="step on" data-intro>
      <legend>${game ? `<span class="kicker">${esc(BRAND[l].report)}</span>` : ""}<h1 style="font-size:26px;margin:0">${game ? t.gameStartTitle : t.startTitle}</h1></legend>
      ${game ? `<p class="small muted" style="margin-top:6px">${t.gameStartSub}</p>` : ""}
      <label class="field" for="nick" style="margin-top:14px">${t.nickLabel}</label>
      <input type="text" id="nick" name="nickname" maxlength="20" required autocomplete="nickname" placeholder="${esc(t.nickPh)}" value="${esc(nickname)}">
      <p class="small muted" style="margin-top:8px">${t.nickHint}</p>
      <p class="nojs-note">${t.noJs}</p>
      <div class="navrow jsonly"><button type="button" class="btn grad" data-next>${t.begin}</button></div>
    </fieldset>
    ${game ? sceneSteps(l, "self", "") : classicSteps(l, "self", "")}
    <input type="hidden" name="via" value="${esc(via || "")}">
    <div class="hp" aria-hidden="true"><label>Website <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
  </form>
</div>`;
  return layout({ ...ctx, path: `/${l}/${mode}` }, { title: game ? t.gameStartTitle : t.startTitle, desc: t.homeDesc, body, canonical: `/${l}/${mode}`, alternates: `/{lang}/${mode}` });
}

// ---------- Owner page ----------
// opts: { more, agree, selfLabel, otherLabel, desc (show what the other side's leaning pole means) }
function dimBars(lang, cmp, opts = {}) {
  const t = UI[lang];
  const more = opts.more || t.more, agree = opts.agree || t.agree;
  const sl = opts.selfLabel || t.legendSelf, ol = opts.otherLabel || t.legendFriends;
  return cmp.dims.map((d) => {
    const posS = 100 - d.self;
    const posF = 100 - d.friends;
    const line = d.size < 8 ? fill(agree, { a: t.dimEnds[d.a], b: t.dimEnds[d.b] }) : fill(more, { pole: t.poles[d.toward], size: d.size });
    const lean = d.friends >= 50 ? d.a : d.b;
    return `<div class="dim"><div class="ends"><span>${d.a} ${t.dimEnds[d.a]}</span><span>${t.dimEnds[d.b]} ${d.b}</span></div>
<div class="track" role="img" aria-label="${esc(`${sl} ${d.self}% ${d.a} · ${ol} ${d.friends}% ${d.a}`)}"><span class="mark s" style="left:${posS}%"></span><span class="mark f" style="left:${posF}%"></span></div><p>${esc(line)}</p>${opts.desc && d.size >= 8 ? `<p class="poledesc">${esc(t.dimEnds[lean])}：${esc(POLE_DESC[lean][lang])}</p>` : ""}</div>`;
  }).join("");
}
// Combined profile, revealed only when the person taps the button (<details>, works without JS).
function combineBlock(lang, mode, selfPct, otherPct, { btn, intro }) {
  const t = UI[lang];
  const c = combine(selfPct, otherPct);
  const [name, desc] = typeLabel(mode, lang, c.type);
  const dims = ["EI", "SN", "TF", "JP"].map((id) => {
    const a = id[0], b = id[1], v = c.pct[id], lean = v >= 50 ? a : b, strength = v >= 50 ? v : 100 - v;
    return `<li><b>${t.dimEnds[a]} / ${t.dimEnds[b]}</b> · ${esc(fill(t.combineDim, { pole: t.poles[lean], pct: strength }))}<br><span class="poledesc">${esc(POLE_DESC[lean][lang])}</span></li>`;
  }).join("");
  return `<details class="combine" data-ev-open="combine"><summary class="btn ghost block">${btn}</summary>
<div class="combo"><p class="kicker">${t.combineTitle}</p><p class="small muted">${esc(intro)}</p>
<p class="small muted" style="margin:10px 0 0">${t.combineResult}</p><p class="combotype">${esc(name)} <span class="typecode">${c.type}</span></p><p class="small">${esc(desc)}</p>
<ul class="combodims">${dims}</ul><p class="tiny muted" style="margin:0">${t.combineNote}</p></div></details>`;
}
const legend = (a, b) => `<div class="legend"><span><i style="background:var(--self)"></i>${a}</span><span><i style="background:var(--fr)"></i>${b}</span></div>`;

export function headlineText(lang, self, cmp, mode = "game") {
  const t = UI[lang];
  if (mode === "classic") {
    const n = (ty) => typeLabel("classic", lang, ty)[0];
    if (cmp.friendType === self.type) return fill(t.c.headSame, { type: self.type, name: n(self.type) });
    const d = [...cmp.dims].sort((x, y) => y.size - x.size)[0];
    return fill(t.c.headDiff, { a: self.type, an: n(self.type), b: cmp.friendType, bn: n(cmp.friendType), da: t.dimEnds[d.a], db: t.dimEnds[d.b], line: fill(t.more, { pole: t.poles[d.toward], size: d.size }) });
  }
  const a = titleOf(lang, self.type)[0], b = titleOf(lang, cmp.friendType)[0];
  if (cmp.friendType === self.type) return fill(t.titleSame, { a });
  return `${fill(t.titleContrast, { a, b })}${t.flip[cmp.headline.pole] ? " " + t.flip[cmp.headline.pole] : ""}`;
}

const typeBox = (cls, label, type, lang, mode = "game") => {
  const [name, , line] = typeLabel(mode, lang, type);
  return `<div class="type ${cls}"><small>${label}</small><strong>${esc(name)}</strong><b>${type}</b><em>${esc(line)}</em></div>`;
};

export function renderMe(ctx, { profile, cmp, board, avgMatch, hidden, inviteBase, ownerUrl, qr, isNew, emailSaved, researchSaved }) {
  const t = UI[ctx.lang];
  const l = ctx.lang;
  const n = profile.rating_count;
  const game = profile.mode === "game";
  const unlocked = cmp && n >= UNLOCK_MIN;
  const name = profile.nickname;
  const mode = profile.mode;
  const [myTitle, myRoast, myLine] = typeLabel(mode, l, profile.type);
  const link = (ch) => `${inviteBase}?ch=${ch}`;
  const textsSet = t.shareTexts[game ? "game" : "classic"];
  // One message at a time: small platform tabs switch which ready-made text is shown (CSS :has, no JS needed).
  const chMap = { wechat: "wx", xhs: "xhs", line: "line", x: "x" };
  const keys = Object.keys(textsSet);
  const tabs = keys.map((k, i) => `<label class="ptab"><input type="radio" name="ptab" value="${k}"${i === 0 ? " checked" : ""}>${t.platforms[k]}</label>`).join("");
  const bodies = keys.map((k) => {
    const text = fill(textsSet[k], { url: link(chMap[k]), type: profile.type, title: myTitle });
    return `<button type="button" class="copytext pt-${k}" data-copy="${esc(text)}" data-ev="copy_text">${esc(text)}<span class="copyhint">${t.copyShort}</span></button>`;
  }).join("");
  const texts = `<div class="ptabs" role="radiogroup">${tabs}</div>${bodies}`;
  const inviteText = fill(textsSet.wechat, { url: link("wx"), type: profile.type, title: myTitle });
  const progress = Array.from({ length: UNLOCK_MIN }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("");
  const keyBox = `<section class="card keybox" id="save"><h2>🔑 ${t.saveTitle}</h2><p class="small">${t.saveBody}</p>
<p class="field small" style="margin:10px 0 0;font-weight:700">${t.privateLabel}</p>
<button type="button" class="btn block" style="margin:10px 0 8px" data-copy="${esc(fill(t.sendSelfText, { url: ownerUrl }))}" data-toast="${esc(t.copiedSelf)}" data-ev="copy_owner">${t.sendSelf}</button>
<div class="urlrow"><input type="text" readonly value="${esc(ownerUrl)}" aria-label="${esc(t.privateLabel)}"><button type="button" class="btn small ghost" data-copy="${esc(ownerUrl)}" data-ev="copy_owner">${t.copyLink}</button></div>
<p class="tiny muted" style="margin:6px 0 4px">${t.sameBrowserTip}</p><p class="tiny muted" style="margin:0">${t.bookmarkHint}</p></section>`;

  const verdict = `<section class="card file"><p class="kicker">${esc(BRAND[l].report)} · ${t.fileNo} ${esc(profile.id)}</p>
<p class="small muted" style="margin:6px 0 2px">${esc(name)} · ${game ? t.selfVerdict : t.c.selfVerdict}</p>
<h1 class="bigtitle">${esc(q(myTitle, l))}</h1><p class="typecode">${profile.type}</p><p class="roast">${esc(myRoast)}</p>
${game ? "" : "<!--"}<p class="tiny" style="margin:-8px 0 14px"><a class="muted" href="mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("FBTI title feedback: " + profile.type)}">${t.titleFeedback}</a></p>${game ? "" : "-->"}
</section>`;

  const invite = `<section class="card invite" id="invite"><h2>📨 ${t.inviteTitle}</h2><p class="small">${t.inviteBody}</p>
<button type="button" class="btn grad block" data-copy="${esc(inviteText)}" data-toast="${esc(t.copiedInvite)}" data-ev="copy_text">${t.copyInvite}</button>
<p class="linkline">${esc(link("link"))}</p>
<button type="button" class="btn ghost block" data-card="${game ? "a" : "invite"}">${game ? t.makeCardMoments : t.makeInviteCard}</button>
${n === 0 ? `<p class="tiny muted" style="margin:12px 0 0">${t.nobodyTip}</p>` : ""}
<details class="more"><summary>${t.moreShare}</summary>
<p class="field small" style="margin:12px 0 0;font-weight:700">${t.inviteLinkLabel}</p>
<div class="urlrow"><input type="text" readonly value="${esc(link("link"))}" aria-label="${esc(t.inviteLinkLabel)}"><button type="button" class="btn small" data-copy="${esc(link("link"))}" data-ev="copy_link">${t.copyLink}</button></div>
<div class="qrbox">${qrSvg(qr, { label: t.inviteTitle })}<p class="small muted" style="margin:0">${t.qrHint}</p></div>
<h3 style="font-size:15px;margin:18px 0 4px">${t.copyTextTitle}</h3><div class="texts">${texts}</div></details>
<p class="small returntip">↩︎ ${t.returnTip}</p></section>`;

  let result;
  if (unlocked) {
    const head = headlineText(l, profile, cmp, mode);
    const ft = (game ? filterTier : gapTier)(cmp.filter)[l];
    const j = (ids) => (ids.length ? `<div class="adjs">${ids.map((id) => `<span class="adj">${adjLabel(l, id)}</span>`).join("")}</div>` : `<div class="tiny muted" style="margin-top:6px">${t.johariEmpty}</div>`);
    const quote = QUOTES[l][[...profile.id].reduce((s, c) => s + c.charCodeAt(0), 0) % QUOTES[l].length];
    const mt = avgMatch != null ? (game ? matchTier : agreeTier)(avgMatch)[l] : null;
    const youL = game ? t.youThink : t.c.youThink, frL = game ? t.friendsSee : t.c.friendsSee;
    result = `<section class="card report"><p class="kicker">${game ? t.resultTitle : t.c.reportTitle}</p><p class="tiny muted">${fill(t.basedOn, { count: n })}</p>
<div class="types">${typeBox("s", youL, profile.type, l, mode)}${typeBox("f", frL, cmp.friendType, l, mode)}</div>
<p class="headline${game ? "" : " serious"}">${esc(head)}</p>
${combineBlock(l, mode, profile.pct, cmp.friendsPct, { btn: t.combineBtn, intro: t.combineIntro })}
<div class="meter"><span class="mlabel">${game ? t.filterTitle : t.c.gapTitle}</span><span class="mnum">${cmp.filter}<small>%</small></span><span class="mtier">${esc(ft[0])}</span><p class="small">${esc(ft[1])}</p></div>
${mt ? `<div class="meter alt"><span class="mlabel">${game ? t.matchAvgTitle : t.c.agreeTitle}</span><span class="mnum">${avgMatch}<small>%</small></span><span class="mtier">${esc(mt[0])}</span><p class="small">${esc(mt[1])}</p></div>` : ""}
${hidden ? `<div class="hidden-badge"><span>🏅 ${t.hiddenTitle}</span><b>${esc(q(hidden[l][0], l))}</b><p class="small">${esc(hidden[l][1])}</p></div>` : n < HIDDEN_MIN ? `<div class="hidden-next"><p class="small">${esc(fill(t.hiddenMore, { left: HIDDEN_MIN - n, names: HIDDEN.slice(0, 3).map((h) => h[l][0]).join(" / ") }))}</p><button type="button" class="btn small" data-copy="${esc(inviteText)}" data-toast="${esc(t.copiedInvite)}" data-ev="copy_text">${t.sendAnother}</button></div>` : ""}
<button type="button" class="btn grad block" style="margin-top:14px" data-card="result">${t.makeResultCard}</button>
<button type="button" class="linkbtn" data-card="result" data-noqr>${t.makeXhsCard}</button>
<p class="quote">“${esc(quote)}”</p></section>
${game ? "" : `<section class="card"><h2>${t.c.readTitle}</h2><p class="small"><b>${esc(fill(t.c.selfRead, { type: profile.type, name: myTitle }))}</b><br>${esc(myRoast)}</p>${cmp.friendType !== profile.type ? `<p class="small"><b>${esc(fill(t.c.friendRead, { type: cmp.friendType, name: typeLabel(mode, l, cmp.friendType)[0] }))}</b><br>${esc(typeLabel(mode, l, cmp.friendType)[1])}</p>` : ""}</section>`}
${avgMatch != null || board.length ? `<section class="card"><h2>${t.boardTitle}</h2>${board.length ? `<ol class="board">${board.map((r) => `<li><span>${esc(r.name)}</span><b>${r.match}%</b></li>`).join("")}</ol>` : `<p class="small muted">${t.boardEmpty}</p>`}</section>` : ""}
<section class="card"><h2>${t.dimsTitle}</h2>${legend(t.legendSelf, t.legendFriends)}${game ? "" : `<p class="tiny muted">${t.c.dimsNote}</p>`}${dimBars(l, cmp, { desc: !game })}</section>
${game ? "" : `<section class="card"><h2>${t.adjTopTitle}</h2><div class="adjs">${cmp.topAdjectives.map((a) => `<span class="adj">${adjLabel(l, a.id)}<small>×${a.count}</small></span>`).join("")}</div></section>
<section class="card"><h2>${t.johariTitle}</h2><div class="johari">
<div class="jbox"><b>${t.johariOpen}</b><span>${t.johariOpenHint}</span>${j(cmp.open)}</div>
<div class="jbox blind"><b>${t.johariBlind}</b><span>${t.johariBlindHint}</span>${j(cmp.blind)}</div>
<div class="jbox hidden"><b>${t.johariHidden}</b><span>${t.johariHiddenHint}</span>${j(cmp.hidden)}</div></div></section>`}
<p class="tiny muted center">${t.updatesNote} · <a href="/${l}/research">${t.footerResearch}</a></p>`;
  } else {
    result = `<section class="card"><h3 style="font-size:17px;margin:0">${fill(t.progressTitle, { count: n })}</h3><div class="progress" aria-hidden="true">${progress}</div>
<div class="types">${typeBox("s", game ? t.youThink : t.c.youThink, profile.type, l, mode)}<div class="type lock"><small>${game ? t.friendsSee : t.c.friendsSee}</small><strong>？？？</strong><b>????</b><em>🔒 ${n} / ${UNLOCK_MIN}</em></div></div>
<p class="small${n >= 1 ? "" : " muted"}" style="margin:12px 0 0">${n >= 1 ? t.teaser : fill(t.progressLocked, { left: UNLOCK_MIN - n, min: UNLOCK_MIN })}</p>
<p class="tiny muted" style="margin:8px 0 0">${t.returnTip}</p></section>`;
  }

  const email = `<section class="card"><h2 style="font-size:16px">${t.emailTitle}</h2><p class="small muted">${t.emailBody}</p>
${emailSaved ? `<p class="small" style="color:var(--ok)">✓ ${t.emailSaved}</p>` : ""}
<form method="post" action="/me/${esc(ctx.token)}/email" class="urlrow"><input type="email" name="email" maxlength="200" placeholder="${esc(t.emailPh)}" value="${esc(profile.email || "")}" aria-label="Email"><button class="btn small ghost" type="submit">${t.emailSave}</button></form>
${profile.email ? `<form method="post" action="/me/${esc(ctx.token)}/email"><input type="hidden" name="email" value=""><button class="linkbtn" type="submit">${t.emailRemove}</button></form>` : ""}</section>`;
  // Opt-in research consent (off by default); turning it off deletes the snapshot.
  const research = `<section class="card"><h2 style="font-size:16px">${t.optInTitle}</h2><p class="small muted">${t.optInBody}</p>
${profile.research_ok ? `<p class="small" style="color:var(--ok)">✓ ${researchSaved ? t.optInThanks : t.optInOn}</p><form method="post" action="/me/${esc(ctx.token)}/research"><input type="hidden" name="research" value="0"><button class="linkbtn" type="submit">${t.optInStop}</button></form>`
    : `<form method="post" action="/me/${esc(ctx.token)}/research"><input type="hidden" name="research" value="1"><button class="btn small ghost" type="submit">${t.optInAgree}</button></form>`}
<p class="tiny muted" style="margin:8px 0 0"><a href="/${ctx.lang}/privacy">${t.privacyTitle}</a></p></section>`;
  const del = `<section class="card"><details class="danger"><summary>${t.deleteTitle}</summary><p class="small" style="margin-top:10px">${t.deleteBody}</p>
<form method="post" action="/me/${esc(ctx.token)}/delete" data-confirm="${esc(t.deleteConfirm)}"><button class="btn small danger" type="submit">${t.deleteBtn}</button></form></details></section>`;

  const banner = isNew ? `<div class="newbanner" role="status">${t.newBanner}</div>` : "";
  const sticky = `<div class="stickybar jsonly-flex"><button type="button" class="btn grad" data-copy="${esc(inviteText)}" data-toast="${esc(t.copiedInvite)}" data-ev="copy_text">📨 ${t.copyInvite}</button></div>`;
  const order = unlocked ? [banner, result, invite, keyBox, verdict] : [banner, verdict, invite, result, keyBox];
  const body = `<div class="wrap owner">${order.join("")}${email}${research}${del}</div>${sticky}
<div class="modal" id="cardModal" role="dialog" aria-modal="true"><div class="inner"><img alt="" id="cardImg"><p class="tiny muted" id="cardTip">${t.cardHint}</p><p class="wxtip" id="cardTipWx" hidden>👆 ${t.cardHintWx}</p><div class="row" id="cardRow"><button type="button" class="btn small ghost" id="cardSave">${t.saveImage}</button><button type="button" class="btn small grad" id="cardShare">${t.shareImage}</button></div><button type="button" class="linkbtn" data-close>${t.close}</button></div></div>`;

  const b = BRAND[l];
  const king = board[0];
  const data = {
    lang: l, brand: b.name, report: b.report, host: new URL(inviteBase).host,
    inviteUrl: link("card"), shareUrl: link("share"), qr, nickname: name,
    savedHint: t.savedHint, longPress: t.cardHintWx,
    shareTitle: t.shareTitle, shareText: fill(textsSet.wechat, { url: "", type: profile.type, title: myTitle }).trim(), copied: t.copied, noQr: t.cardNoQr,
    fileNo: `${t.fileNo} ${profile.id}`, homeQr: ctx.homeQr, homeHost: new URL(inviteBase).host,
    a: { selfIs: fill(t.ownerSelfIs, { n: name }), title: myTitle, roast: myRoast, type: profile.type, hook: t.cardAHook, scan: t.cardAScan },
    invite: { title: t.cardInviteTitle, scan: t.cardInviteScan, meta: fill(t.progressTitle, { count: n }) },
    result: unlocked ? {
      title: fill(t.cardResultTitle, { n: name }),
      selfLabel: t.youThink, friendsLabel: t.friendsSee,
      selfType: profile.type, friendType: cmp.friendType,
      selfName: typeLabel(mode, l, profile.type)[0], friendName: typeLabel(mode, l, cmp.friendType)[0],
      filterLabel: t.cardFilter, filter: cmp.filter, filterTier: filterTier(cmp.filter)[l][0],
      king: king ? `${t.cardKing}：${king.name} ${king.match}%` : "",
      based: fill(t.basedOn, { count: n }), homeScan: t.cardBScan,
      hidden: hidden ? `🏅 ${hidden[l][0]}` : "",
      scan: fill(t.cardScan, { n: name }),
    } : null,
  };
  return layout({ ...ctx, path: `/me/${ctx.token}`, langQuery: true }, { title: t.meTitle, body, noindex: true, data, ogImage: false });
}

// ---------- Friend side ----------
export function renderRate(ctx, { profile, state, error }) {
  const t = UI[ctx.lang];
  const l = ctx.lang;
  const name = profile.nickname;
  const game = profile.mode === "game";
  let body;
  if (state === "own") {
    body = `<div class="wrap"><section class="card center" style="margin-top:20px"><h1 style="font-size:24px">${t.ownLinkTitle}</h1><p>${t.ownLinkBody}</p><a class="btn grad" href="/me/${esc(ctx.ownerToken)}">${t.goMine}</a></section></div>`;
  } else if (state === "already") {
    body = `<div class="wrap"><section class="card center" style="margin-top:20px"><h1 style="font-size:24px">${fill(t.alreadyTitle, { n: esc(name) })}</h1>${game ? `<p><a href="/f/${esc(profile.id)}/thanks?lang=${l}">${fill(t.matchLabel, { n: esc(name) })} →</a></p>` : ""}</section>${cta(l)}</div>`;
  } else {
    const rel = Object.entries(t.relations).map(([k, v]) => `<label class="chip"><input type="radio" name="relation" value="${k}" required>${v}</label>`).join("");
    const intro = game
      ? `<legend><span class="kicker warn">${t.gameRateKicker}</span><h1 style="font-size:28px;margin:6px 0 10px">${fill(t.gameRateTitle, { n: esc(name) })}</h1></legend><p class="mask">${esc(fill(t.maskLine, { n: name, masked: mask(titleOf(l, profile.type)[0]) }))}</p><p class="small muted">${fill(t.gameRateSub, { n: esc(name) })}</p>`
      : `<legend><h1 style="font-size:25px;margin:0 0 10px">${fill(t.rateTitle, { n: esc(name) })}</h1></legend><p class="small muted">${fill(t.rateSub, { n: esc(name) })}</p>`;
    body = `<div class="wrap">
<form class="quiz${game ? " game" : ""}" method="post" action="/f/${esc(profile.id)}" data-quiz data-pick="${PICK}" data-start-ev="start_friend" novalidate>
  <div class="quizhead jsonly"><div class="bar" aria-hidden="true"><i></i></div>${game ? soundBtn(t) : ""}</div>
  ${errorBox(l, error)}
  <fieldset class="step on" data-intro data-need="relation">
    ${intro}
    <p class="field" style="margin:18px 0 10px;font-weight:700">${fill(t.relationLabel, { n: esc(name) })}</p>
    <div class="chips">${rel}</div>
    <p class="nojs-note" style="margin-top:14px">${t.noJs}</p>
    <div class="navrow jsonly"><button type="button" class="btn grad" data-next>${game ? t.gameRateBtn : t.begin}</button></div>
  </fieldset>
  ${game ? sceneSteps(l, "other", name) : classicSteps(l, "other", name)}
  <input type="hidden" name="lang" value="${l}"><input type="hidden" name="ch" value="${esc(ctx.ch || "")}">
  <div class="hp" aria-hidden="true"><label>Website <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
</form></div>`;
  }
  const title = game ? `${t.gameRateKicker}｜${fill(t.gameRateTitle, { n: name })}` : fill(t.rateTitle, { n: name });
  return layout({ ...ctx, path: `/f/${profile.id}`, langQuery: true }, { title, desc: fill(game ? t.gameRateSub : t.rateSub, { n: name }), body, noindex: true });
}

function cta(l) {
  const t = UI[l];
  return `<section class="card center cta"><h2 style="font-size:21px">${t.ctaTitle}</h2><p class="small">${t.ctaBody}</p><a class="btn grad block" href="/${l}/game?via=rate">${t.ctaBtn}</a></section>`;
}

export function renderThanks(ctx, { profile, mine }) {
  const t = UI[ctx.lang];
  const l = ctx.lang;
  const n = profile.rating_count;
  const name = esc(profile.nickname);
  let body;
  if (mine) {
    const game = profile.mode === "game";
    const mode = profile.mode;
    const mt = (game ? matchTier : agreeTier)(mine.match)[l];
    const [tag, roast] = typeLabel(mode, l, mine.type);
    const ownTitle = typeLabel(mode, l, profile.type)[0];
    // Trusted-friend view: their self-rating next to your rating, dimension by dimension.
    const ownPct = typeof profile.pct === "string" ? JSON.parse(profile.pct) : profile.pct;
    const cmp1 = compare({ pct: ownPct, type: profile.type, adjectives: [] }, [{ pct: mine.pct, adjectives: [] }]);
    const diffs = `<section class="card"><h2 style="font-size:17px">${t.c.dimsTitle}</h2>${legend(t.c.legendSelf, t.c.legendYou)}${dimBars(l, cmp1, { more: t.c.more, agree: t.c.agree, selfLabel: t.c.legendSelf, otherLabel: t.c.legendYou, desc: !game })}<p class="tiny muted" style="margin:6px 0 0">${t.c.trustNote}</p></section>`;
    const join = mine.publicName
      ? `<p class="small" style="color:var(--ok)">${fill(t.boardJoined, { n: name })}</p>`
      : `<form method="post" action="/f/${esc(profile.id)}/name" class="urlrow"><input type="hidden" name="lang" value="${l}"><input type="text" name="name" maxlength="20" required placeholder="${esc(t.boardJoinPh)}" aria-label="${esc(t.boardJoinPh)}"><button class="btn small" type="submit">${t.boardJoinBtn}</button></form>`;
    body = `<div class="wrap">
<section class="card center report" style="margin-top:16px"><p class="kicker">${game ? t.thanksTitle : t.c.done}</p>
<div class="meter alt"><span class="mlabel">${fill(game ? t.matchLabel : t.c.matchLabel, { n: name })}</span><span class="mnum">${mine.match}<small>%</small></span><span class="mtier">${esc(mt[0])}</span><p class="small">${esc(mt[1])}</p></div>
${game ? `<p class="small muted" style="margin:14px 0 2px">${t.agentLabel}</p><p class="agent">${esc(agentTitle(l, mine.match))}</p>` : ""}
<button type="button" class="btn block" style="margin-top:14px" data-copy="${esc(fill(t.tellOwnerText, { x: mine.match }))}" data-toast="${esc(fill(t.copiedTell, { n: profile.nickname }))}" data-ev="tell_owner">💬 ${fill(t.tellOwner, { n: name })}</button>
<div class="reveal"><div><small>${fill(game ? t.ownerSelfIs : t.c.theirView, { n: name })}</small><b>${esc(game ? q(ownTitle, l) : ownTitle)}</b><span class="typecode">${profile.type}</span></div><div><small>${fill(game ? t.youTagged : t.c.yourView, { n: name })}</small><b>${esc(game ? q(tag, l) : tag)}</b><span class="typecode">${mine.type}</span></div></div><p class="small" style="text-align:left">${esc(roast)}</p>
<p class="tiny muted" style="margin-top:12px">${n >= UNLOCK_MIN ? fill(t.thanksBodyUnlocked, { n: name }) : fill(t.thanksBody, { n: name, min: UNLOCK_MIN, count: n })}</p></section>
${diffs.replace("</section>", combineBlock(l, mode, ownPct, mine.pct, { btn: t.combineBtnFriend, intro: fill(t.combineIntroFriend, { n: profile.nickname }) }) + "</section>")}
${cta(l)}
<section class="card"><h2 style="font-size:17px">${fill(t.boardJoinTitle, { n: name })}</h2><p class="small muted">${fill(t.boardJoinBody, { n: name })}</p>${join}<p class="tiny muted" style="margin:10px 0 0">${fill(t.doneAnon, { n: name })}</p></section></div>`;
  } else {
    const text = n >= UNLOCK_MIN ? fill(t.thanksBodyUnlocked, { n: name }) : fill(t.thanksBody, { n: name, min: UNLOCK_MIN, count: n });
    body = `<div class="wrap"><section class="card center" style="margin-top:16px"><div style="font-size:44px">🕵️</div><h1 style="font-size:26px">${t.thanksTitle}</h1><p>${text}</p></section>${cta(l)}</div>`;
  }
  return layout({ ...ctx, path: `/f/${profile.id}/thanks`, langQuery: true }, { title: t.thanksTitle, body, noindex: true });
}

// ---------- Docs, messages, stats ----------
export function renderDoc(ctx, kind) {
  const l = ctx.lang;
  const t = UI[l];
  let title, desc, inner;
  if (kind === "research") {
    const r = RESEARCH[l];
    title = t.researchTitle; desc = t.researchDesc;
    inner = r.sections.map(([h, p]) => `<h2>${h}</h2><p>${p}</p>`).join("") + `<h2>${r.refsTitle}</h2>${r.refsHtml}<p class="note">${esc(t.disclaimer)}</p>`;
  } else {
    const d = (kind === "privacy" ? PRIVACY : TERMS)[l];
    title = kind === "privacy" ? t.privacyTitle : t.termsTitle; desc = d.lead;
    inner = `<p>${d.lead}</p>` + d.sections.map(([h, p]) => `<h2>${h}</h2>${p.startsWith("<") ? p : `<p>${p}</p>`}`).join("") +
      `<p class="note">${fill(t.updated, { date: LEGAL_UPDATED })}</p>${l === "ja" ? "" : `<p class="note">${t.legalNote}</p>`}`;
  }
  const body = `<div class="wrap doc"><h1>${title}</h1>${inner}<p style="margin-top:30px"><a class="btn grad" href="/${l}/game">${t.gameCta} →</a></p></div>`;
  return layout({ ...ctx, path: `/${l}/${kind}` }, { title, desc, body, canonical: `/${l}/${kind}`, alternates: `/{lang}/${kind}` });
}

export function renderMessage(ctx, { title, text, home = true }) {
  const t = UI[ctx.lang];
  const body = `<div class="wrap"><section class="card center" style="margin-top:20px"><h1 style="font-size:22px">${esc(title)}</h1>${text ? `<p>${esc(text)}</p>` : ""}${home ? `<a class="btn grad" href="/${ctx.lang}/game">${t.gameCta} →</a>` : ""}</section></div>`;
  return layout({ ...ctx, path: `/${ctx.lang}` }, { title, body, noindex: true });
}

export const STAT_METRICS = ["view_home", "start_self:game", "start_self:classic", "finish_self:game", "finish_self:classic", "open_invite", "start_friend", "finish_friend", "friend_to_self", "unlock_tier:1", "unlock_tier:2", "unlock_tier:3", "board_join", "share_card_a", "share_card_b", "share_invite", "copy_link", "copy_text", "card_share"];

export function renderStats(ctx, { rows, totals }) {
  const perProfile = totals.profiles ? totals.ratings / totals.profiles : 0;
  const conv = totals.ratings ? totals.converted / totals.ratings : 0;
  const days = [...new Set(rows.map((r) => r.day))].sort().reverse();
  const metrics = [...new Set([...STAT_METRICS, ...rows.map((r) => r.metric)])];
  const cell = (d, m) => rows.find((r) => r.day === d && r.metric === m)?.n ?? "";
  const body = `<div class="wrap wide stats"><h1>Stats</h1>
<section class="card"><p>Profiles: <b>${totals.profiles}</b> (game ${totals.game} · classic ${totals.classic}) · Ratings: <b>${totals.ratings}</b> · Unlocked (≥${UNLOCK_MIN}): <b>${totals.unlocked}</b> · Avg match: <b>${totals.avg_match ?? "–"}%</b> · Board joins: <b>${totals.board}</b> · Emails: <b>${totals.emails}</b> · Research opt-ins: <b>${totals.research_ok}</b> (snapshots ${totals.research_rows}, avg filter ${totals.research_filter ?? "–"})</p>
<p>Ratings per profile: <b>${perProfile.toFixed(2)}</b> · Friend → self: <b>${(conv * 100).toFixed(1)}%</b> · <b>K ≈ ${(perProfile * conv).toFixed(2)}</b></p></section>
<div class="card" style="overflow:auto"><table><tr><th>day</th>${metrics.map((m) => `<th>${m}</th>`).join("")}</tr>${days.map((d) => `<tr><td>${d}</td>${metrics.map((m) => `<td>${cell(d, m)}</td>`).join("")}</tr>`).join("")}</table></div></div>`;
  return layout({ ...ctx, path: "/stats" }, { title: "Stats", body, noindex: true, ogImage: false });
}
