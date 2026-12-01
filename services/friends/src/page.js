// HTML rendering. Every value that can come from a user (nickname) goes through esc().
import { BRAND, LANGS, MIN_RATINGS, OPERATOR, CONTACT_EMAIL } from "./config.js";
import { UI, fill } from "./i18n.js";
import { QUESTIONS, SCALE, ADJECTIVES, PICK, TYPE_NAMES, DIMS } from "./quiz.js";
import { RESEARCH, PRIVACY, TERMS, LEGAL_UPDATED } from "./legal.js";
import { qrSvg } from "./qr.js";

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const json = (o) => JSON.stringify(o).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");

export const LOGO = `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="12" cy="16" r="9" fill="#F2603E"/><circle cx="20" cy="16" r="9" fill="#5B4BDB" fill-opacity=".85"/><path d="M16 8.6a9 9 0 0 1 0 14.8a9 9 0 0 1 0-14.8z" fill="#1E1B2E"/></svg>`;
export const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="12" cy="16" r="9" fill="#F2603E"/><circle cx="20" cy="16" r="9" fill="#5B4BDB" fill-opacity=".85"/><path d="M16 8.6a9 9 0 0 1 0 14.8a9 9 0 0 1 0-14.8z" fill="#1E1B2E"/></svg>`;

const adjLabel = (lang, id) => ADJECTIVES.find((a) => a.id === id)?.[lang] ?? id;
const typeName = (lang, type) => TYPE_NAMES[type]?.[lang] ?? "";

/**
 * ctx: { lang, origin, assetV, env, path (for the language menu), langQuery (bool: switch via ?lang=) }
 */
function layout(ctx, { title, desc, body, canonical, alternates = false, noindex = false, data = null, ogImage = true }) {
  const { lang, origin } = ctx;
  const t = UI[lang];
  const b = BRAND[lang];
  const fullTitle = title ? `${title} | ${b.name}` : `${b.name}｜${b.tagline}`;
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
<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(b.name)}">
<meta property="og:title" content="${esc(title || b.name)}"><meta property="og:description" content="${esc(desc || t.homeDesc)}">
${og}
<meta name="theme-color" content="#FBF7F2">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/fonts.css?v=${ctx.fontV}">
<link rel="stylesheet" href="/style.css?v=${ctx.assetV}">
</head>
<body>
<header class="top"><a class="brand" href="/${lang}">${LOGO}<span>${esc(b.short)}</span></a><nav class="langs" aria-label="Language">${langMenu}</nav></header>
<main>${body}</main>
<footer class="foot"><nav><a href="/${lang}/research">${t.footerResearch}</a><a href="/${lang}/privacy">${t.footerPrivacy}</a><a href="/${lang}/terms">${t.footerTerms}</a><a href="mailto:${CONTACT_EMAIL}">${t.footerContact}</a></nav>
<p class="disclaimer">${esc(t.disclaimer)}</p><p class="tiny">© ${new Date().getUTCFullYear()} ${esc(b.name)} · ${t.operatedBy}<a href="${OPERATOR.url}">${OPERATOR.name}</a></p></footer>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
${data ? `<script type="application/json" id="fr-data">${json(data)}</script>` : ""}
<script src="/app.js?v=${ctx.assetV}" defer></script>
</body>
</html>`;
}

export function renderHome(ctx, { ownerToken }) {
  const t = UI[ctx.lang];
  const l = ctx.lang;
  const body = `
<div class="wrap wide">
  <section class="hero hero-grid">
    <div>
      <h1>${t.homeTitle}</h1>
      <p class="sub">${t.homeSub}</p>
      <a class="btn grad" href="/${l}/start">${t.start}</a>
      ${ownerToken ? `<a class="btn ghost small" style="margin-left:6px" href="/me/${esc(ownerToken)}">${t.continueMine}</a>` : ""}
      <p class="meta">${t.meta}</p>
    </div>
    <div class="demo" aria-hidden="true">
      <div class="t s"><span>${t.sampleSelf}</span><b>INFJ</b></div>
      <div class="t f"><span>${t.sampleFriends}</span><b>ENFP</b></div>
      <div class="line">${t.sampleLine}</div>
    </div>
  </section>
  <div class="home-cols">
    <section class="card"><h2>${t.howTitle}</h2><ol class="steps">${t.how.map(([h, s]) => `<li><b>${h}</b><span>${s}</span></li>`).join("")}</ol></section>
    <section class="card"><h2>${t.whyTitle}</h2><p class="small">${t.whyBody}</p><a class="small" href="/${l}/research">${t.whyMore}</a></section>
    <section class="card"><h2>${t.anonTitle}</h2><p class="small">${t.anonBody}</p></section>
  </div>
  <p class="center" style="margin:26px 0 8px"><a class="btn grad" href="/${l}/start">${t.start}</a></p>
</div>`;
  return layout({ ...ctx, path: `/${l}` }, { title: "", desc: t.homeDesc, body, canonical: `/${l}`, alternates: "/{lang}" });
}

/** The quiz steps. mode: "self" | "other". Works without JS (all visible, one long form). */
function quizSteps(lang, mode, name) {
  const t = UI[lang];
  const total = QUESTIONS.length;
  const qs = QUESTIONS.map((q, i) => {
    const text = fill(q[mode === "self" ? "self" : "other"][lang], { n: esc(name) });
    const opts = SCALE[lang].map((label, k) => `<label class="choice"><input type="radio" name="q${q.id}" value="${k + 1}" required><span class="dot"></span><span>${label}</span></label>`).join("");
    return `<fieldset class="step" data-q="${i + 1}"><legend class="qcount">${fill(t.qOf, { i: i + 1, total })}</legend><p class="qtext">${text}</p><div class="choices">${opts}</div>
<div class="navrow jsonly"><button type="button" class="linkbtn" data-back>${t.back}</button></div></fieldset>`;
  }).join("");
  const adjTitle = mode === "self" ? t.adjTitle : fill(t.adjTitleOther, { n: esc(name) });
  const chips = ADJECTIVES.map((a) => `<label class="chip"><input type="checkbox" name="adj" value="${a.id}">${a[lang]}</label>`).join("");
  return `${qs}<fieldset class="step" data-adj><legend>${adjTitle}</legend><p class="small muted" data-adjcount>${fill(t.adjHint, { k: 0 })}</p><div class="chips">${chips}</div>
<div class="navrow"><button type="button" class="linkbtn jsonly" data-back>${t.back}</button><button class="btn grad" type="submit" data-submit>${mode === "self" ? t.submitSelf : t.submitRate}</button></div></fieldset>`;
}

const errorBox = (lang, code) => (code ? `<div class="error" role="alert">${esc(UI[lang].err[code] || UI[lang].err.generic)}</div>` : "");

export function renderStart(ctx, { error, via, nickname = "" }) {
  const t = UI[ctx.lang];
  const l = ctx.lang;
  const body = `
<div class="wrap">
  <form class="quiz" method="post" action="/${l}/start" data-quiz data-total="${QUESTIONS.length}" data-pick="${PICK}" novalidate>
    <div class="bar jsonly" aria-hidden="true"><i></i></div>
    ${errorBox(l, error)}
    <fieldset class="step on" data-intro>
      <legend><h1 style="font-size:26px;margin:0">${t.startTitle}</h1></legend>
      <label class="field" for="nick">${t.nickLabel}</label>
      <input type="text" id="nick" name="nickname" maxlength="20" required autocomplete="nickname" placeholder="${esc(t.nickPh)}" value="${esc(nickname)}">
      <p class="small muted" style="margin-top:8px">${t.nickHint}</p>
      <p class="nojs-note">${t.noJs}</p>
      <div class="navrow jsonly"><button type="button" class="btn grad" data-next>${t.begin}</button></div>
    </fieldset>
    ${quizSteps(l, "self", "")}
    <input type="hidden" name="via" value="${esc(via || "")}">
    <div class="hp" aria-hidden="true"><label>Website <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
  </form>
</div>`;
  return layout({ ...ctx, path: `/${l}/start` }, { title: t.startTitle, desc: t.homeDesc, body, canonical: `/${l}/start`, alternates: "/{lang}/start" });
}

function dimBars(lang, cmp) {
  const t = UI[lang];
  return cmp.dims.map((d) => {
    // Left end = first pole (E/S/T/J). Position from the left = 100 - percent toward the first pole.
    const posS = 100 - d.self;
    const posF = 100 - d.friends;
    const line = d.size < 8
      ? fill(t.agree, { a: t.dimEnds[d.a], b: t.dimEnds[d.b] })
      : fill(t.more, { pole: t.poles[d.toward], size: d.size });
    return `<div class="dim"><div class="ends"><span>${d.a} ${t.dimEnds[d.a]}</span><span>${t.dimEnds[d.b]} ${d.b}</span></div>
<div class="track" role="img" aria-label="${esc(`${t.legendSelf} ${d.self}% ${d.a} · ${t.legendFriends} ${d.friends}% ${d.a}`)}"><span class="mark s" style="left:${posS}%"></span><span class="mark f" style="left:${posF}%"></span></div><p>${esc(line)}</p></div>`;
  }).join("");
}

export function headlineText(lang, self, cmp) {
  const t = UI[lang];
  if (cmp.headline.kind === "same") return fill(t.same, { type: self.type });
  return t.flip[cmp.headline.pole];
}

export function renderMe(ctx, { profile, cmp, inviteUrl, ownerUrl, qr, isNew, emailSaved }) {
  const t = UI[ctx.lang];
  const l = ctx.lang;
  const n = profile.rating_count;
  const unlocked = cmp && n >= MIN_RATINGS;
  const name = profile.nickname;
  const texts = Object.entries(t.shareTexts).map(([k, s]) => {
    const text = fill(s, { url: inviteUrl, type: profile.type });
    return `<button type="button" class="copytext" data-copy="${esc(text)}" data-ev="copy_text"><b>${t.platforms[k]}</b>${esc(text)}</button>`;
  }).join("");
  const progress = Array.from({ length: MIN_RATINGS }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("");
  const keyBox = `<section class="card keybox ${isNew ? "" : "quiet"}"><h2>${isNew ? "🔑 " : ""}${t.saveTitle}</h2><p class="small">${t.saveBody}</p>
<div class="urlrow"><input type="text" readonly value="${esc(ownerUrl)}" aria-label="${esc(t.saveTitle)}"><button type="button" class="btn small" data-copy="${esc(ownerUrl)}" data-ev="copy_owner">${t.copyLink}</button></div><p class="tiny muted" style="margin:0">${t.bookmarkHint}</p></section>`;

  const invite = `<section class="card" id="invite"><h2>${t.inviteTitle}</h2><p class="small">${t.inviteBody}</p>
<div class="urlrow"><input type="text" readonly value="${esc(inviteUrl)}" aria-label="${esc(t.inviteTitle)}"><button type="button" class="btn small" data-copy="${esc(inviteUrl)}" data-ev="copy_link">${t.copyLink}</button></div>
<div class="share-grid"><button type="button" class="btn grad small" data-share>${t.share}</button><button type="button" class="btn ghost small" data-card="invite">${t.makeInviteCard}</button></div>
<div class="qrbox">${qrSvg(qr, { label: t.inviteTitle })}<p class="small muted" style="margin:0">${t.qrHint}</p></div>
<h3 style="font-size:15px;margin:20px 0 4px">${t.copyTextTitle}</h3><div class="texts">${texts}</div></section>`;

  let result;
  if (unlocked) {
    const head = headlineText(l, profile, cmp);
    const j = (ids) => (ids.length ? `<div class="adjs">${ids.map((id) => `<span class="adj">${adjLabel(l, id)}</span>`).join("")}</div>` : `<div class="tiny muted" style="margin-top:6px">${t.johariEmpty}</div>`);
    result = `<section class="card"><h2>${t.resultTitle}</h2><p class="tiny muted">${fill(t.basedOn, { count: n })}</p>
<div class="types"><div class="type s"><small>${t.youThink}</small><b>${profile.type}</b><em>${typeName(l, profile.type)}</em></div><div class="type f"><small>${t.friendsSee}</small><b>${cmp.friendType}</b><em>${typeName(l, cmp.friendType)}</em></div></div>
<p class="headline">${esc(head)}</p>
<button type="button" class="btn grad block" style="margin-top:14px" data-card="result">${t.makeResultCard}</button></section>
<section class="card"><h2>${t.dimsTitle}</h2><div class="legend"><span><i style="background:var(--self)"></i>${t.legendSelf}</span><span><i style="background:var(--fr)"></i>${t.legendFriends}</span></div>${dimBars(l, cmp)}</section>
<section class="card"><h2>${t.adjTopTitle}</h2><div class="adjs">${cmp.topAdjectives.map((a) => `<span class="adj">${adjLabel(l, a.id)}<small>×${a.count}</small></span>`).join("")}</div></section>
<section class="card"><h2>${t.johariTitle}</h2><div class="johari">
<div class="jbox"><b>${t.johariOpen}</b><span>${t.johariOpenHint}</span>${j(cmp.open)}</div>
<div class="jbox blind"><b>${t.johariBlind}</b><span>${t.johariBlindHint}</span>${j(cmp.blind)}</div>
<div class="jbox hidden"><b>${t.johariHidden}</b><span>${t.johariHiddenHint}</span>${j(cmp.hidden)}</div></div>
<p class="tiny muted" style="margin:12px 0 0">${t.updatesNote}</p></section>`;
  } else {
    result = `<section class="card"><h2>${esc(name)}</h2>
<div class="types"><div class="type s"><small>${t.youThink}</small><b>${profile.type}</b><em>${typeName(l, profile.type)}</em></div><div class="type lock"><small>${t.friendsSee}</small><b>????</b><em>🔒 ${n} / ${MIN_RATINGS}</em></div></div>
<h3 style="font-size:16px;margin:18px 0 0">${fill(t.progressTitle, { count: n })}</h3><div class="progress" aria-hidden="true">${progress}</div>
<p class="small muted" style="margin:0">${fill(t.progressLocked, { left: MIN_RATINGS - n, min: MIN_RATINGS })}</p></section>`;
  }

  const email = `<section class="card"><h2 style="font-size:16px">${t.emailTitle}</h2><p class="small muted">${t.emailBody}</p>
${emailSaved ? `<p class="small" style="color:var(--ok)">✓ ${t.emailSaved}</p>` : ""}
<form method="post" action="/me/${esc(ctx.token)}/email" class="urlrow"><input type="email" name="email" maxlength="200" placeholder="${esc(t.emailPh)}" value="${esc(profile.email || "")}" aria-label="Email"><button class="btn small ghost" type="submit">${t.emailSave}</button></form>
${profile.email ? `<form method="post" action="/me/${esc(ctx.token)}/email"><input type="hidden" name="email" value=""><button class="linkbtn" type="submit">${t.emailRemove}</button></form>` : ""}</section>`;

  const del = `<section class="card"><details class="danger"><summary>${t.deleteTitle}</summary><p class="small" style="margin-top:10px">${t.deleteBody}</p>
<form method="post" action="/me/${esc(ctx.token)}/delete" data-confirm="${esc(t.deleteConfirm)}"><button class="btn small danger" type="submit">${t.deleteBtn}</button></form></details></section>`;

  const body = `<div class="wrap">${isNew ? keyBox : ""}${result}${unlocked ? "" : ""}${invite}${isNew ? "" : keyBox}${email}${del}</div>
<div class="modal" id="cardModal" role="dialog" aria-modal="true"><div class="inner"><img alt="" id="cardImg"><p class="tiny muted">${t.cardHint}</p><div class="row"><a class="btn small ghost" id="cardSave" download="share.png">${t.saveImage}</a><button type="button" class="btn small grad" id="cardShare">${t.shareImage}</button></div><button type="button" class="linkbtn" data-close>${t.close}</button></div></div>`;

  const b = BRAND[l];
  const data = {
    lang: l,
    brand: b.name,
    host: new URL(inviteUrl).host,
    inviteUrl,
    qr,
    nickname: name,
    shareTitle: t.shareTitle,
    shareText: fill(t.shareTexts.wechat, { url: "", type: profile.type }).trim(),
    copied: t.copied,
    invite: { title: t.cardInviteTitle, scan: t.cardInviteScan, meta: t.meta },
    result: unlocked ? {
      title: fill(t.cardResultTitle, { n: name }),
      selfLabel: t.youThink, friendsLabel: t.friendsSee,
      selfType: profile.type, friendType: cmp.friendType,
      selfName: typeName(l, profile.type), friendName: typeName(l, cmp.friendType),
      headline: headlineText(l, profile, cmp),
      adjLabel: t.adjTopTitle,
      adjectives: cmp.topAdjectives.map((a) => adjLabel(l, a.id)),
      scan: fill(t.cardScan, { n: name }),
    } : null,
  };
  return layout({ ...ctx, path: `/me/${ctx.token}`, langQuery: true }, { title: t.meTitle, body, noindex: true, data, ogImage: false });
}

export function renderRate(ctx, { profile, state, error }) {
  const t = UI[ctx.lang];
  const l = ctx.lang;
  const name = profile.nickname;
  const title = fill(t.rateTitle, { n: esc(name) });
  let body;
  if (state === "own") {
    body = `<div class="wrap"><section class="card center" style="margin-top:20px"><h1 style="font-size:24px">${t.ownLinkTitle}</h1><p>${t.ownLinkBody}</p><a class="btn grad" href="/me/${esc(ctx.ownerToken)}">${t.goMine}</a></section></div>`;
  } else if (state === "already") {
    body = `<div class="wrap"><section class="card center" style="margin-top:20px"><h1 style="font-size:24px">${fill(t.alreadyTitle, { n: esc(name) })}</h1></section>${cta(l)}</div>`;
  } else {
    const rel = Object.entries(t.relations).map(([k, v], i) => `<label class="chip"><input type="radio" name="relation" value="${k}" required${i === 0 ? "" : ""}>${v}</label>`).join("");
    body = `<div class="wrap">
<form class="quiz" method="post" action="/f/${esc(profile.id)}" data-quiz data-total="${QUESTIONS.length}" data-pick="${PICK}" novalidate>
  <div class="bar jsonly" aria-hidden="true"><i></i></div>
  ${errorBox(l, error)}
  <fieldset class="step on" data-intro data-need="relation">
    <legend><h1 style="font-size:25px;margin:0 0 10px">${title}</h1></legend>
    <p class="small muted">${fill(t.rateSub, { n: esc(name) })}</p>
    <p class="field" style="margin:18px 0 10px;font-weight:700">${fill(t.relationLabel, { n: esc(name) })}</p>
    <div class="chips">${rel}</div>
    <p class="nojs-note" style="margin-top:14px">${t.noJs}</p>
    <div class="navrow jsonly"><button type="button" class="btn grad" data-next>${t.begin}</button></div>
  </fieldset>
  ${quizSteps(l, "other", name)}
  <input type="hidden" name="lang" value="${l}">
  <div class="hp" aria-hidden="true"><label>Website <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
</form>
</div>`;
  }
  return layout({ ...ctx, path: `/f/${profile.id}`, langQuery: true }, { title: fill(t.rateTitle, { n: name }), desc: fill(t.rateSub, { n: name }), body, noindex: true });
}

function cta(l) {
  const t = UI[l];
  return `<section class="card center" style="background:linear-gradient(140deg,#FFF1EC,#EFEBFF)"><h2 style="font-size:22px">${t.ctaTitle}</h2><p class="small">${t.ctaBody}</p><a class="btn grad block" href="/${l}/start?via=rate">${t.ctaBtn}</a></section>`;
}

export function renderThanks(ctx, { profile }) {
  const t = UI[ctx.lang];
  const l = ctx.lang;
  const n = profile.rating_count;
  const text = n >= MIN_RATINGS ? fill(t.thanksBodyUnlocked, { n: esc(profile.nickname) }) : fill(t.thanksBody, { n: esc(profile.nickname), min: MIN_RATINGS, count: n });
  const body = `<div class="wrap"><section class="card center" style="margin-top:16px"><div style="font-size:44px">🎉</div><h1 style="font-size:26px">${t.thanksTitle}</h1><p>${text}</p></section>${cta(l)}</div>`;
  return layout({ ...ctx, path: `/f/${profile.id}/thanks`, langQuery: true }, { title: t.thanksTitle, body, noindex: true });
}

export function renderDoc(ctx, kind) {
  const l = ctx.lang;
  const t = UI[l];
  let title, desc, inner;
  if (kind === "research") {
    const r = RESEARCH[l];
    title = t.researchTitle; desc = t.researchDesc;
    inner = r.sections.map(([h, p]) => `<h2>${h}</h2><p>${p}</p>`).join("") + `<h2>${r.refsTitle}</h2>${r.refsHtml}`;
  } else {
    const d = (kind === "privacy" ? PRIVACY : TERMS)[l];
    title = kind === "privacy" ? t.privacyTitle : t.termsTitle; desc = d.lead;
    inner = `<p>${d.lead}</p>` + d.sections.map(([h, p]) => `<h2>${h}</h2>${p.startsWith("<") ? p : `<p>${p}</p>`}`).join("") +
      `<p class="note">${fill(t.updated, { date: LEGAL_UPDATED })}</p>${l === "ja" ? "" : `<p class="note">${t.legalNote}</p>`}`;
  }
  const body = `<div class="wrap doc"><h1>${title}</h1>${inner}<p style="margin-top:30px"><a class="btn grad" href="/${l}/start">${t.start}</a></p></div>`;
  return layout({ ...ctx, path: `/${l}/${kind}` }, { title, desc, body, canonical: `/${l}/${kind}`, alternates: `/{lang}/${kind}` });
}

export function renderMessage(ctx, { title, text, home = true, status }) {
  const t = UI[ctx.lang];
  const body = `<div class="wrap"><section class="card center" style="margin-top:20px"><h1 style="font-size:22px">${esc(title)}</h1>${text ? `<p>${esc(text)}</p>` : ""}${home ? `<a class="btn grad" href="/${ctx.lang}/start">${t.start}</a>` : ""}</section></div>`;
  return layout({ ...ctx, path: `/${ctx.lang}` }, { title, body, noindex: true });
}

export function renderStats(ctx, { rows, totals }) {
  const metrics = ["home_view", "start_view", "self_done", "invite_open", "rating_done", "rater_cta", "converted", "unlock", "share_click", "copy_link", "copy_text", "card_invite", "card_result", "card_share"];
  const k = totals.profiles ? (totals.converted / totals.profiles) : 0;
  const perProfile = totals.profiles ? totals.ratings / totals.profiles : 0;
  const conv = totals.ratings ? totals.converted / totals.ratings : 0;
  const days = [...new Set(rows.map((r) => r.day))].sort().reverse();
  const cell = (d, m) => rows.find((r) => r.day === d && r.metric === m)?.n ?? "";
  const body = `<div class="wrap wide stats"><h1>Stats</h1>
<section class="card"><p>Profiles: <b>${totals.profiles}</b> · Ratings: <b>${totals.ratings}</b> · Unlocked (≥${MIN_RATINGS}): <b>${totals.unlocked}</b> · Emails: <b>${totals.emails}</b></p>
<p>Ratings per profile: <b>${perProfile.toFixed(2)}</b> · Rater → initiator: <b>${(conv * 100).toFixed(1)}%</b> · <b>K ≈ ${(perProfile * conv).toFixed(2)}</b> (share of profiles created by someone who had just rated: ${(k * 100).toFixed(1)}%)</p></section>
<div class="card" style="overflow:auto"><table><tr><th>day</th>${metrics.map((m) => `<th>${m}</th>`).join("")}</tr>${days.map((d) => `<tr><td>${d}</td>${metrics.map((m) => `<td>${cell(d, m)}</td>`).join("")}</tr>`).join("")}</table></div></div>`;
  return layout({ ...ctx, path: "/stats" }, { title: "Stats", body, noindex: true, ogImage: false });
}
