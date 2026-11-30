// HTML rendering. Every value that came from a fetched site or a visitor goes through esc().
import { UI, LANGS } from "./i18n.js";
import { CHECK_TEXT } from "./i18n-checks.js";
import { CATEGORIES } from "./checks.js";

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const escDeep = (v) => Array.isArray(v) ? v.map(escDeep) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, escDeep(x)])) : typeof v === "string" ? esc(v) : v;
export const prefix = (lang) => (lang === "en" ? "" : `/${lang}`);

const AA_MARK = `<svg class="aa-mark" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke-linecap="round"><path d="M24 24C30 13 43 13 43 24S30 35 24 24 5 13 5 24 18 35 24 24Z" stroke="#7f93a0" stroke-width="2.2"/><path d="M24 24C29 31 40 32 40 24S29 17 24 24 8 31 8 24 19 17 24 24Z" stroke="#c48b7e" stroke-width="2.2"/></svg>`;
export const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke-linecap="round"><rect width="48" height="48" rx="11" fill="#f5f4f2"/><path d="M24 24C30 13 43 13 43 24S30 35 24 24 5 13 5 24 18 35 24 24Z" stroke="#7f93a0" stroke-width="2.8"/><path d="M24 24C29 31 40 32 40 24S29 17 24 24 8 31 8 24 19 17 24 24Z" stroke="#c48b7e" stroke-width="2.8"/></svg>`;

import { PRIVACY } from "./privacy.js";
import { PLAN_IDS } from "./i18n-sales.js";
import { FONT_VERSION } from "./fonts/version.js";
// Fonts are self-hosted and served by this Worker (src/fonts, built by scripts/build-fonts.mjs) — no external font service.
const FONTS = (lang) => `<link rel="stylesheet" href="/fonts/base.css?v=${FONT_VERSION}">${lang === "zh" ? `\n<link rel="stylesheet" href="/fonts/zh.css?v=${FONT_VERSION}">` : ""}`;

const CSS = `
:root{--bg:#f5f4f2;--bg-2:#ecebe7;--card:#fbfaf8;--ink:#1e1d1f;--ink-soft:#57545a;--muted:#8d8a8f;--line:#dedcd8;--rose:#c48b7e;--slate:#7f93a0;
--serif:"EB Garamond","Zen Old Mincho","Hiragino Mincho ProN","Yu Mincho",serif;--sans:"Inter","Hiragino Sans","Noto Sans JP",system-ui,sans-serif;--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;--page:min(100% - 48px,1080px)}
html:lang(zh){--serif:"EB Garamond","Noto Serif SC","Songti SC",serif;--sans:"Inter","PingFang SC","Noto Sans SC","Microsoft YaHei",system-ui,sans-serif}
html:lang(ja){--serif:"EB Garamond","Zen Old Mincho","Hiragino Mincho ProN","Yu Mincho",serif}
em:lang(ja),em:lang(zh){font-style:normal!important}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--sans);font-size:16px;line-height:1.7;-webkit-font-smoothing:antialiased}
a{color:inherit}:focus-visible{outline:2px solid var(--slate);outline-offset:4px;border-radius:4px}
.wrap{width:var(--page);margin:0 auto}
.eyebrow{font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:var(--muted);margin:0}
html:lang(ja) .eyebrow,html:lang(zh) .eyebrow{letter-spacing:.12em}
header.top{padding:22px 0;border-bottom:1px solid transparent}
header.top .wrap{display:flex;align-items:center;justify-content:space-between;gap:20px}
.brand{display:inline-flex;align-items:center;gap:10px;text-decoration:none}
.aa-mark{width:30px;height:30px;flex:none}
.brand-name{font-family:var(--serif);font-size:21px;letter-spacing:.01em;white-space:nowrap}
.brand-sub{font-family:var(--serif);font-style:italic;font-size:19px;color:var(--slate);padding-left:10px;margin-left:2px;border-left:1px solid var(--line)}
.langs{display:flex;gap:12px}
.langs a{text-decoration:none;font-size:13px;color:var(--ink-soft)}.langs a:hover{color:var(--ink)}
.langs a[aria-current="true"]{color:var(--ink);text-decoration:underline;text-underline-offset:5px;text-decoration-color:var(--rose)}
h1,h2,h3{font-weight:400;text-wrap:balance}
.hero{padding:120px 0 110px}
.hero h1{font-family:var(--serif);font-size:clamp(46px,7vw,96px);line-height:1;letter-spacing:-.015em;margin:18px 0 26px}
.hero h1:lang(ja),.hero h1:lang(zh){font-size:clamp(34px,5vw,66px);line-height:1.3;letter-spacing:.02em}
.hero h1 em{font-style:italic;color:var(--rose)}
.hero .lede{margin:0;max-width:46ch;color:var(--ink-soft);font-size:17px}
html:lang(ja) .hero .lede,html:lang(zh) .hero .lede{max-width:38em}
form.scan{margin-top:44px;display:flex;gap:10px;max-width:620px;background:var(--card);border:1px solid var(--line);border-radius:999px;padding:6px 6px 6px 22px;box-shadow:0 30px 60px -48px rgba(30,29,31,.4);transition:border-color .2s}
form.scan:focus-within{border-color:var(--slate)}
form.scan input{flex:1;min-width:0;border:0;background:transparent;font:inherit;font-size:17px;color:var(--ink);outline:none}
form.scan input::placeholder{color:var(--muted)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:46px;padding:10px 24px;border-radius:999px;text-decoration:none;font:inherit;font-size:14px;font-weight:500;border:1px solid var(--ink);background:var(--ink);color:var(--bg);cursor:pointer;transition:transform .2s ease,opacity .2s;white-space:nowrap}
.btn:hover{transform:translateY(-1px)}.btn[disabled]{opacity:.6;cursor:progress;transform:none}
.btn.ghost{background:transparent;color:var(--ink);border-color:#c9c6c2}
.note{margin:16px 0 0 22px;font-size:13px;color:var(--muted)}
.error{margin:18px 0 0;max-width:620px;padding:12px 18px;border-left:2px solid var(--rose);background:rgba(196,139,126,.08);color:var(--ink);font-size:15px}
.progress{height:1px;max-width:620px;margin:18px 0 0;background:var(--line);overflow:hidden;opacity:0;transition:opacity .3s}
.progress i{display:block;height:100%;width:30%;background:var(--slate);animation:slide 1.4s ease-in-out infinite}
.busy .progress{opacity:1}
@keyframes slide{0%{transform:translateX(-100%)}100%{transform:translateX(340%)}}
section.block{padding:110px 0;border-top:1px solid var(--line)}
.statement{display:grid;grid-template-columns:200px minmax(0,1fr);gap:24px 56px;align-items:start}
.statement h2{font-family:var(--serif);font-size:clamp(30px,3.8vw,48px);line-height:1.1;margin:0 0 22px;letter-spacing:-.01em}
html:lang(ja) .statement h2,html:lang(zh) .statement h2{font-size:clamp(26px,3vw,38px);line-height:1.45;letter-spacing:.02em}
.statement p{margin:0;max-width:60ch;color:var(--ink-soft)}
.cats{margin:48px 0 0;padding:0;list-style:none;border-top:1px solid var(--line)}
.cats li{display:grid;grid-template-columns:64px minmax(0,1fr);gap:4px 24px;padding:22px 0;border-bottom:1px solid var(--line)}
.cats .w{font-family:var(--serif);font-size:28px;line-height:1.1;color:var(--slate)}
.cats .w small{font-size:15px;color:var(--muted)}
.cats b{font-family:var(--serif);font-weight:400;font-size:22px;line-height:1.3}
html:lang(ja) .cats b,html:lang(zh) .cats b{font-size:19px}
.cats p{margin:4px 0 0;color:var(--ink-soft);font-size:15px}
.cols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin-top:48px;border-top:1px solid var(--line)}
.cols div{padding:26px 28px 0 0}.cols div+div{padding-left:28px;border-left:1px solid var(--line)}
.cols h3{font-family:var(--serif);font-size:24px;margin:0 0 8px}
.cols .n{font-family:var(--serif);font-style:italic;color:var(--rose);margin-right:8px}
.cols p{margin:0;color:var(--ink-soft);font-size:15px}
.text-link{color:var(--ink-soft);font-size:14px;text-underline-offset:4px;text-decoration-color:var(--rose)}
/* contact */
.contact{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:72px;align-items:start}
.contact h1,.contact h2{font-weight:400;font-family:var(--serif);font-size:clamp(32px,4vw,52px);line-height:1.1;margin:14px 0 20px}
html:lang(ja) .contact h1,html:lang(zh) .contact h1,html:lang(ja) .contact h2,html:lang(zh) .contact h2{font-size:clamp(26px,3vw,40px);line-height:1.45}
.contact p{margin:0;color:var(--ink-soft)}
.contact-page{border-top:0;padding-top:72px}
.contact .privacy{margin-top:28px;font-size:13px;color:var(--muted);padding-left:14px;border-left:1px solid var(--line)}
form.lead{display:grid;grid-template-columns:1fr 1fr;gap:18px 20px}
form.lead label{display:flex;flex-direction:column;gap:6px;font-size:13px;color:var(--ink-soft)}
form.lead label.full{grid-column:1/-1}
form.lead small{color:var(--muted)}
form.lead input,form.lead textarea{font:inherit;font-size:16px;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:10px;padding:11px 14px;outline:none;transition:border-color .2s}
form.lead input:focus,form.lead textarea:focus{border-color:var(--slate)}
form.lead textarea{min-height:120px;resize:vertical}
form.lead .actions{grid-column:1/-1;display:flex;align-items:center;gap:16px;flex-wrap:wrap}
form.lead .msg{font-size:14px;color:var(--ink-soft)}
.plan-pick{border:0;padding:0;margin:0;min-width:0}
.nw{display:inline-block}
.chips{display:flex;flex-wrap:wrap;gap:10px}
html:lang(ja) h1,html:lang(ja) h2,html:lang(ja) h3{word-break:auto-phrase}
.plan-pick legend{font-size:13px;color:var(--ink-soft);margin-bottom:8px;padding:0}
.chk{flex-direction:row!important;align-items:center;gap:8px!important;border:1px solid var(--line);border-radius:999px;padding:7px 14px;background:var(--card);cursor:pointer;font-size:14px!important;color:var(--ink)!important}
.chk input{accent-color:var(--ink);margin:0}
.chk:has(input:checked){border-color:var(--ink)}
.more{margin:30px 0 0 22px;font-size:14px;color:var(--ink-soft);max-width:620px}
.more a{color:var(--ink);text-underline-offset:4px;text-decoration-color:var(--rose)}
.cta{margin-top:28px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:20px 48px;align-items:center;padding:30px 34px;border-radius:20px;background:var(--ink);color:var(--bg)}
.cta b{display:block;font-family:var(--serif);font-weight:400;font-size:24px;line-height:1.3;margin-bottom:8px}
html:lang(ja) .cta b,html:lang(zh) .cta b{font-size:20px;line-height:1.55}
.cta p{margin:0;color:#c9c6c2;font-size:15px;max-width:62ch}
.cta .go{display:flex;flex-direction:column;align-items:flex-start;gap:10px}
.cta .btn{background:var(--bg);color:var(--ink);border-color:var(--bg)}
.cta small{color:#a9a5a8;font-size:12px;max-width:26ch}
.fixme{display:inline-block;margin-top:12px;font-size:13px;color:var(--ink-soft);text-underline-offset:3px;text-decoration-color:var(--rose)}
.plans{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;margin-top:48px}
.plan{display:flex;flex-direction:column;padding:28px;border:1px solid var(--line);border-radius:18px;background:var(--card)}
.plan h3{font-family:var(--serif);font-size:24px;line-height:1.25;margin:0 0 8px}
html:lang(ja) .plan h3,html:lang(zh) .plan h3{font-size:20px;line-height:1.5}
.plan .tag{margin:0 0 16px;font-size:12px;letter-spacing:.06em;color:var(--slate)}
.plan ul{margin:0 0 20px;padding-left:1.1em;color:var(--ink-soft);font-size:14.5px;flex:1}
.plan li+li{margin-top:6px}
.honest{margin:28px 0 0;font-size:13px;color:var(--muted);max-width:80ch}
.hp{position:absolute!important;left:-10000px!important;width:1px;height:1px;overflow:hidden}
/* report */
.report-head{padding:72px 0 40px}
.report-head h1{font-family:var(--serif);font-size:clamp(36px,5.4vw,68px);line-height:1.05;margin:12px 0 8px;word-break:break-all;letter-spacing:-.01em}
.report-head .meta{color:var(--muted);font-size:13px;margin:0}
.summary{display:grid;grid-template-columns:300px minmax(0,1fr);gap:56px;align-items:center;padding:44px;background:var(--card);border:1px solid var(--line);border-radius:24px;box-shadow:0 40px 80px -60px rgba(30,29,31,.35)}
.ring{position:relative;width:220px;height:220px;margin:0 auto}
.ring svg{width:100%;height:100%;transform:rotate(-90deg)}
.ring .v{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
.ring .num{font-family:var(--serif);font-size:76px;line-height:1}
.ring .of{font-size:13px;color:var(--muted);letter-spacing:.1em}
.grade{text-align:center;margin-top:14px}
.grade b{font-family:var(--serif);font-weight:400;font-size:26px;color:var(--rose);margin-right:8px}
.grade span{color:var(--ink-soft);font-size:15px}
.bars{list-style:none;margin:0;padding:0}
.bars li{display:grid;grid-template-columns:minmax(0,1fr) 120px 64px;gap:16px;align-items:center;padding:13px 0;border-bottom:1px solid var(--line)}
.bars li:last-child{border-bottom:0}
.bars .name{font-size:15px}
.bars .track{height:4px;border-radius:4px;background:var(--bg-2);overflow:hidden}
.bars .track i{display:block;height:100%;border-radius:4px;background:var(--slate)}
.bars .track i.low{background:var(--rose)}
.bars .pts{text-align:right;font-family:var(--serif);font-size:20px}
.bars .pts small{font-size:13px;color:var(--muted)}
.top3{margin-top:64px}
.top3 h2,.sec h2{font-family:var(--serif);font-size:clamp(26px,3vw,36px);margin:0 0 6px}
html:lang(ja) .top3 h2,html:lang(zh) .top3 h2,html:lang(ja) .sec h2,html:lang(zh) .sec h2{font-size:clamp(22px,2.4vw,28px)}
.top3 ol{list-style:none;margin:24px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;counter-reset:t}
.top3 li{counter-increment:t;padding:26px;border:1px solid var(--line);border-radius:18px;background:var(--card);display:flex;flex-direction:column;gap:10px}
.top3 li::before{content:counter(t);font-family:var(--serif);font-style:italic;font-size:34px;line-height:1;color:var(--rose)}
.top3 b{font-family:var(--serif);font-weight:400;font-size:21px;line-height:1.3}
html:lang(ja) .top3 b,html:lang(zh) .top3 b{font-size:18px;line-height:1.5}
.top3 .imp{font-size:12px;letter-spacing:.08em;color:var(--slate)}
.top3 .d{font-size:14px;color:var(--ink-soft);margin:0;flex:1;word-break:break-word}
.top3 .text-link{font-size:13px}
.allgood{margin-top:18px;color:var(--ink-soft)}
.sec{margin-top:72px}
.sec .sub{display:flex;align-items:baseline;justify-content:space-between;gap:16px;border-bottom:1px solid var(--ink);padding-bottom:12px}
.sec .sub span{font-family:var(--serif);font-size:20px;color:var(--ink-soft);white-space:nowrap}
.item{border-bottom:1px solid var(--line)}
.item summary{display:grid;grid-template-columns:96px minmax(0,1fr) 20px;gap:4px 18px;align-items:baseline;padding:18px 0;cursor:pointer;list-style:none}
.item summary::-webkit-details-marker{display:none}
.item summary::after{content:"+";font-family:var(--serif);font-size:22px;color:var(--muted);line-height:1;transition:transform .2s;grid-column:3;grid-row:1}
.item[open] summary::after{transform:rotate(45deg)}
.st{display:inline-flex;align-items:center;gap:8px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-soft);grid-row:1/3}
html:lang(ja) .st,html:lang(zh) .st{letter-spacing:.04em}
.st::before{content:"";width:9px;height:9px;border-radius:50%;flex:none}
.st.pass::before{background:var(--slate)}
.st.warn::before{border:1.5px solid var(--rose)}
.st.fail::before{background:var(--rose)}
.st.fail{color:var(--ink)}
.item .t{font-size:16px;font-weight:500}
.item .dt{grid-column:2;font-size:14px;color:var(--muted);word-break:break-word}
.item .body{display:grid;grid-template-columns:96px minmax(0,1fr) minmax(0,1fr);gap:8px 36px;padding:0 0 26px}
.item .body>div{min-width:0}.item .body>div:first-child{grid-column:2}
.item h4{margin:0 0 6px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);font-weight:400}
.item .body p,.item .body div{font-size:15px;color:var(--ink-soft);margin:0}
code{font-family:var(--mono);font-size:.86em;background:var(--bg-2);padding:1px 5px;border-radius:4px;word-break:break-word}
pre{max-width:100%;font-family:var(--mono);font-size:12.5px;line-height:1.6;background:#efeeea;border:1px solid var(--line);border-radius:10px;padding:12px 14px;margin:10px 0 0;overflow-x:auto;white-space:pre;color:var(--ink)}
table.bots{width:100%;border-collapse:collapse;margin-top:8px;font-size:14px}
table.bots th{font-weight:400;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);text-align:left;padding:10px 12px 10px 0;border-bottom:1px solid var(--line)}
table.bots td{padding:11px 12px 11px 0;border-bottom:1px solid var(--line);color:var(--ink-soft)}
table.bots td:first-child{font-family:var(--mono);font-size:13px;color:var(--ink)}
.acc{display:inline-flex;align-items:center;gap:7px}
.acc::before{content:"";width:7px;height:7px;border-radius:50%;background:var(--slate)}
.acc.no{color:var(--ink)}.acc.no::before{background:var(--rose)}
.actions-row{display:flex;flex-wrap:wrap;gap:12px;margin-top:56px}
.disclaimer{margin-top:40px;font-size:13px;color:var(--muted);max-width:80ch}
footer{border-top:1px solid var(--line);padding:36px 0 44px;margin-top:40px}
footer .wrap{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;font-size:13px;color:var(--muted)}
footer .brand-name{font-size:18px;color:var(--ink)}
.flinks{display:flex;flex-wrap:wrap;gap:8px 22px}.flinks a{text-decoration:none;color:var(--ink-soft)}.flinks a:hover{color:var(--ink)}
.contact .privacy a{color:var(--ink-soft);text-underline-offset:3px;text-decoration-color:var(--rose)}
.policy{max-width:760px;padding:72px 0 40px}.policy h1{font-family:var(--serif);font-size:clamp(36px,5vw,60px);line-height:1.1;margin:14px 0 22px}
html:lang(ja) .policy h1,html:lang(zh) .policy h1{font-size:clamp(28px,3.6vw,44px);line-height:1.4}
.policy .lead{color:var(--ink-soft);font-size:17px;margin:0 0 40px}.policy section{padding:26px 0;border-top:1px solid var(--line)}
.policy h2{font-family:var(--serif);font-size:24px;margin:0 0 10px}html:lang(ja) .policy h2,html:lang(zh) .policy h2{font-size:20px}
.policy p,.policy li{color:var(--ink-soft);font-size:15px}.policy p{margin:0}.policy ul{margin:0;padding-left:1.2em}.policy li+li{margin-top:6px}.policy .meta{margin-top:32px;font-size:13px;color:var(--muted)}
.reveal{transition:opacity .8s ease,transform .8s cubic-bezier(.2,.7,.2,1)}
.reveal.pending{opacity:0;transform:translateY(14px)}
.ring circle.arc{transition:stroke-dashoffset 1.4s cubic-bezier(.2,.7,.2,1)}
@media (max-width:860px){
  .statement,.contact,.summary{grid-template-columns:1fr;gap:28px}
  .summary{padding:28px 22px}
  .cols,.top3 ol,.plans{grid-template-columns:1fr}
  .cta{grid-template-columns:1fr;padding:26px 22px}.more{margin-left:4px}
  .cols div,.cols div+div{padding:22px 0;border-left:0;border-bottom:1px solid var(--line)}
  .hero{padding:72px 0 80px}
  section.block{padding:80px 0}
  form.lead{grid-template-columns:1fr}
  .item summary{grid-template-columns:minmax(0,1fr) 20px}
  .st{grid-row:auto;grid-column:1}
  .item .t{grid-column:1}.item .dt{grid-column:1}
  .item summary::after{grid-row:1/3;grid-column:2;align-self:center}
  .item .body{grid-template-columns:1fr;gap:18px}.item .body>div:first-child{grid-column:1}
  .bars li{grid-template-columns:minmax(0,1fr) 54px;gap:6px 12px}
  .bars .track{grid-column:1/-1;grid-row:2}
  .brand-sub{display:none}
  .ring{width:190px;height:190px}.ring .num{font-size:64px}
  table.bots th:nth-child(2),table.bots td:nth-child(2){display:none}
}
@media (max-width:420px){.wrap{width:calc(100% - 32px)} form.scan{flex-direction:column;border-radius:20px;padding:10px}form.scan input{padding:8px 10px}.note{margin-left:4px}.brand-name{font-size:19px}}
@media (prefers-reduced-motion:reduce){.reveal,.reveal.pending{opacity:1;transform:none;transition:none}.progress i{animation:none}.ring circle.arc{transition:none}}
@media print{header.top .langs,.scan-again,.actions-row,#contact,footer,.progress{display:none!important}body{background:#fff}.summary,.top3 li{box-shadow:none}.item .body{display:grid}section.block{border:0;padding:20px 0}.reveal,.reveal.pending{opacity:1!important;transform:none!important}.fixme,.cta .btn{display:none!important}}
`;

function langLinks(lang, path, query = "") {
  return LANGS.map((l) => `<a href="${l === "en" ? "/en" : prefix(l)}${path}${query}" hreflang="${l}" lang="${l}" ${l === lang ? 'aria-current="true"' : ""}>${{ en: "EN", ja: "日本語", zh: "中文" }[l]}</a>`).join("");
}

function layout({ lang, title, desc, body, path = "/", query = "", indexable = true, origin, jsonld = "" }) {
  const t = UI[lang];
  const canonical = `${origin}${prefix(lang)}${path === "/" && lang !== "en" ? "" : path}`;
  return `<!doctype html>
<html lang="${lang === "zh" ? "zh-Hans" : lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(desc || t.desc)}">
<meta name="theme-color" content="#f5f4f2">
${indexable ? "" : '<meta name="robots" content="noindex, nofollow">\n'}<link rel="canonical" href="${esc(canonical)}">
${indexable ? LANGS.map((l) => `<link rel="alternate" hreflang="${l === "zh" ? "zh-Hans" : l}" href="${origin}${prefix(l)}${path === "/" ? (l === "en" ? "/" : "") : path}">`).join("\n") + `\n<link rel="alternate" hreflang="x-default" href="${origin}${path === "/" ? "/" : path}">` : ""}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc || t.desc)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="${{ en: "en_US", ja: "ja_JP", zh: "zh_CN" }[lang]}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
${FONTS(lang)}
<style>${CSS}</style>
${jsonld}
</head>
<body>
<script>document.documentElement.classList.add("js")</script>
<header class="top"><div class="wrap">
  <a class="brand" href="${prefix(lang) || "/"}" aria-label="Attention Alpha GEO">${AA_MARK}<span class="brand-name">Attention Alpha</span><span class="brand-sub">GEO</span></a>
  <nav class="langs" aria-label="Language">${langLinks(lang, path === "/" ? "" : path, query) .replace(/href=""/g, 'href="/"')}</nav>
</div></header>
<main>
${body}
</main>
<footer><div class="wrap">
  <a class="brand" href="https://attention-alpha.com${prefix(lang)}">${AA_MARK}<span class="brand-name">Attention Alpha</span></a>
  <nav class="flinks" aria-label="Footer"><a href="${prefix(lang)}/privacy">${t.fPrivacy}</a><a href="${prefix(lang)}/contact">${t.fContact}</a><a href="https://attention-alpha.com${prefix(lang)}">${t.fServices} ↗</a></nav>
  <span>${t.footer}</span>
</div></footer>
<script>
(() => {
  // Content is visible by default. Fade-in is added only to elements still below the fold when JS runs,
  // and everything is shown on print and after a short delay (so screenshots and PDFs are never blank).
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const els = [...document.querySelectorAll(".reveal")];
  const showAll = () => els.forEach((e) => e.classList.remove("pending"));
  if (!reduce && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.remove("pending"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((el) => { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add("pending"); io.observe(el); } });
    setTimeout(showAll, 2500);
  }
  addEventListener("beforeprint", showAll);
  // "Ask about this" / "fix this for me" links pre-select a service in the contact form.
  document.querySelectorAll("[data-plan]").forEach((a) => a.addEventListener("click", () => {
    const box = document.querySelector('form.lead input[name=plans][value="' + a.dataset.plan + '"]'); if (box) box.checked = true;
  }));
  document.querySelectorAll("form.scan").forEach((f) => f.addEventListener("submit", () => {
    const b = f.querySelector("button"); b.disabled = true; b.textContent = b.dataset.busy; document.body.classList.add("busy");
  }));
  addEventListener("pageshow", () => { document.body.classList.remove("busy"); document.querySelectorAll("form.scan button").forEach((b) => { b.disabled = false; b.textContent = b.dataset.idle; }); });
  const lead = document.querySelector("form.lead");
  if (lead) lead.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const b = lead.querySelector("button"), msg = lead.querySelector(".msg");
    b.disabled = true; const idle = b.textContent; b.textContent = b.dataset.busy; msg.textContent = "";
    try {
      const r = await fetch(lead.action, { method: "POST", body: new FormData(lead), headers: { accept: "application/json" } });
      const j = await r.json();
      if (j.ok) { lead.reset(); msg.textContent = j.message; b.textContent = idle; b.disabled = true; return; }
      msg.textContent = j.message;
    } catch { msg.textContent = lead.dataset.err; }
    b.disabled = false; b.textContent = idle;
  });
  const copy = document.querySelector("[data-copy]");
  if (copy) copy.addEventListener("click", async () => { try { await navigator.clipboard.writeText(location.href); copy.textContent = copy.dataset.done; } catch {} });
  const pr = document.querySelector("[data-print]");
  if (pr) pr.addEventListener("click", () => { document.querySelectorAll("details").forEach((d) => d.open = true); print(); });
  document.querySelectorAll("[data-open]").forEach((a) => a.addEventListener("click", () => { const d = document.getElementById(a.dataset.open); if (d) d.open = true; }));
  const arc = document.querySelector(".ring circle.arc");
  if (arc && !reduce) { arc.style.transition = "none"; arc.style.strokeDashoffset = arc.dataset.from; arc.getBoundingClientRect(); requestAnimationFrame(() => { arc.style.transition = ""; arc.style.strokeDashoffset = arc.dataset.to; }); }
})();
</script>
</body>
</html>`;
}

function scanForm(lang, value = "", error = "") {
  const t = UI[lang];
  return `<form class="scan" action="${prefix(lang)}/report" method="get" role="search">
  <label class="hp" for="u">${t.urlLabel}</label>
  <input id="u" name="url" type="text" inputmode="url" autocomplete="url" spellcheck="false" autocapitalize="off" required maxlength="2048" placeholder="${esc(t.placeholder)}" value="${esc(value)}" aria-label="${esc(t.urlLabel)}">
  <button class="btn" type="submit" data-idle="${esc(t.analyze)}" data-busy="${esc(t.analyzing)}">${t.analyze}</button>
</form>
<div class="progress" aria-hidden="true"><i></i></div>
${error ? `<p class="error" role="alert">${error}</p>` : `<p class="note">${t.note}</p>`}`;
}

function servicesBlock(lang) {
  const t = UI[lang];
  return `<section class="block" id="services"><div class="wrap">
  <div class="statement reveal"><p class="eyebrow">${t.servicesEyebrow}</p><div><h2>${t.servicesH}</h2><p>${t.servicesP}</p></div></div>
  <div class="plans reveal">${["full", "implement", "monitor"].map((id) => { const p = t.plans[id]; return `<div class="plan"><h3>${p.name}</h3><p class="tag">${p.tag}</p><ul>${p.items.map((x) => `<li>${x}</li>`).join("")}</ul><a class="text-link" href="#contact" data-plan="${id}">${t.askPlan} →</a></div>`; }).join("")}</div>
  <p class="honest">${t.honest}</p>
</div></section>`;
}

function contactBlock(lang, { website = "", score = "", plans = [] } = {}) {
  const t = UI[lang];
  return `<section class="block" id="contact"><div class="wrap contact">
  <div class="reveal">
    <p class="eyebrow">${t.contactEyebrow}</p>
    <h2>${t.contactH}</h2>
    <p>${t.contactP}</p>
    <p class="privacy">${t.privacy} <a href="${prefix(lang)}/privacy">${t.privacyMore} →</a></p>
  </div>
  <form class="lead reveal" action="/contact" method="post" data-err="${esc(t.err.generic)}">
    <input type="hidden" name="lang" value="${lang}">
    <input type="hidden" name="score" value="${esc(score)}">
    <div class="hp" aria-hidden="true"><label>Fax <input name="fax" tabindex="-1" autocomplete="off"></label></div>
    <label>${t.name}<input name="name" required maxlength="100" autocomplete="name"></label>
    <label>${t.email}<input name="email" type="email" required maxlength="200" autocomplete="email"></label>
    <label>${t.company} <small>${t.optional}</small><input name="company" maxlength="150" autocomplete="organization"></label>
    <label>${t.website} <small>${t.optional}</small><input name="website" maxlength="300" value="${esc(website)}" inputmode="url"></label>
    <fieldset class="full plan-pick"><legend>${t.plansLabel} <small>${t.optional}</small></legend><div class="chips">${PLAN_IDS.map((id) => `<label class="chk"><input type="checkbox" name="plans" value="${id}"${plans.includes(id) ? " checked" : ""}> <span>${t.planNames[id]}</span></label>`).join("")}</div></fieldset>
    <label class="full">${t.message} <small>${t.optional}</small><textarea name="message" maxlength="3000"></textarea></label>
    <label class="full">${t.timeLabel} <small>${t.optional}</small><input name="time" maxlength="200" placeholder="${esc(t.timePh)}"></label>
    <div class="actions"><button class="btn" type="submit" data-busy="${esc(t.sending)}">${t.send}</button><span class="msg" role="status" aria-live="polite"></span></div>
  </form>
</div></section>`;
}

function siteJsonLd(origin, lang) {
  const t = UI[lang];
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": "https://attention-alpha.com/#org", name: "Attention Alpha", url: "https://attention-alpha.com", logo: `${origin}/favicon.svg`, sameAs: ["https://attention-alpha.com", "https://ida.attention-alpha.com"] },
      { "@type": "WebSite", "@id": `${origin}/#site`, name: "Attention Alpha GEO", url: origin + "/", inLanguage: ["en", "ja", "zh-Hans"], publisher: { "@id": "https://attention-alpha.com/#org" } },
      { "@type": "WebApplication", name: "Attention Alpha GEO report", url: origin + prefix(lang) + "/", applicationCategory: "BusinessApplication", operatingSystem: "Web", description: t.desc.replace(/<[^>]+>/g, ""), offers: { "@type": "Offer", price: "0", priceCurrency: "JPY" }, publisher: { "@id": "https://attention-alpha.com/#org" } },
    ],
  };
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}

export function renderHome(lang, { origin, value = "", error = "" }) {
  const t = UI[lang];
  const body = `
<section class="hero"><div class="wrap">
  <p class="eyebrow">${t.eyebrow}</p>
  <h1>${t.h1}</h1>
  <p class="lede">${t.lede}</p>
  ${scanForm(lang, value, error)}
  <p class="more">${t.homeMore} <a href="#services">${t.homeMoreLink} →</a></p>
</div></section>

<section class="block" id="checks"><div class="wrap">
  <div class="statement reveal"><p class="eyebrow">01</p><div><h2>${t.whatH}</h2><p>${t.whatP}</p></div></div>
  <ul class="cats reveal">${CATEGORIES.map((c) => `<li><span class="w">${c.weight}<small>%</small></span><div><b>${t.cats[c.id]}</b><p>${t.catDesc[c.id]}</p></div></li>`).join("")}</ul>
</div></section>

<section class="block"><div class="wrap">
  <div class="statement reveal"><p class="eyebrow">02</p><div><h2>${t.howH}</h2></div></div>
  <div class="cols reveal">
    <div><h3><span class="n">i.</span>${t.how1h}</h3><p>${t.how1}</p></div>
    <div><h3><span class="n">ii.</span>${t.how2h}</h3><p>${t.how2}</p></div>
    <div><h3><span class="n">iii.</span>${t.how3h}</h3><p>${t.how3}</p></div>
  </div>
</div></section>

<section class="block"><div class="wrap">
  <div class="statement reveal"><p class="eyebrow">03</p><div><h2>${t.researchH}</h2><p>${t.researchP}</p>
  <p style="margin-top:18px"><a class="text-link" href="https://arxiv.org/abs/2311.09735" rel="noopener" target="_blank">${t.paper} — Aggarwal et al., “GEO: Generative Engine Optimization”, KDD 2024 ↗</a></p></div></div>
</div></section>
${servicesBlock(lang)}
${contactBlock(lang)}`;
  return layout({ lang, title: t.htmlTitle, body, origin, jsonld: siteJsonLd(origin, lang) });
}

const fmtDate = (iso, lang) => {
  try { return new Intl.DateTimeFormat({ en: "en-GB", ja: "ja-JP", zh: "zh-CN" }[lang], { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tokyo" }).format(new Date(iso)) + " JST"; }
  catch { return iso; }
};

export function renderReport(lang, r, { origin, query }) {
  const t = UI[lang];
  const T = (id) => CHECK_TEXT[id][lang];
  const detail = (c) => { try { return T(c.id).detail(escDeep(c.d)); } catch { return ""; } };
  const s = r.score;
  const C = 2 * Math.PI * 92;
  const offset = C * (1 - s.total / 100);
  const ringColor = s.total >= 70 ? "var(--slate)" : s.total >= 45 ? "#a7a2a6" : "var(--rose)";
  const host = esc(r.page.host);
  const byId = Object.fromEntries(r.checks.map((c) => [c.id, c]));

  const top = s.top.length
    ? `<ol>${s.top.map((id) => { const c = byId[id]; const d = detail(c); return `<li><span class="st ${c.status}">${t.status[c.status]}</span><b>${T(id).title}</b><span class="imp">${t.impact.replace("{n}", c.impact)}</span>${d ? `<p class="d">${d}</p>` : ""}<a class="text-link" href="#c-${id}" data-open="c-${id}">${t.howFix} →</a></li>`; }).join("")}</ol>`
    : `<p class="allgood">${t.allGood}</p>`;

  const sections = s.cats.map((cat) => {
    const items = r.checks.filter((c) => c.cat === cat.id);
    const extra = cat.id === "access" ? `
    <details class="item"><summary><span class="st ${r.bots.some((b) => !b.allowed) ? "warn" : "pass"}">${r.bots.filter((b) => b.allowed).length}/${r.bots.length}</span><span class="t">${t.botsH}</span><span class="dt">${r.bots.filter((b) => !b.allowed).map((b) => esc(b.token)).join(", ") || t.allowed}</span></summary>
    <div class="body"><div style="grid-column:2/-1"><table class="bots"><thead><tr><th>${t.botCol}</th><th>${t.ownerCol}</th><th>${t.purposeCol}</th><th>${t.accessCol}</th></tr></thead><tbody>
    ${r.bots.map((b) => `<tr><td>${esc(b.token)}</td><td>${esc(b.owner)}</td><td>${t.purpose[b.kind]}</td><td><span class="acc ${b.allowed ? "" : "no"}">${b.allowed ? t.allowed : t.blocked}</span></td></tr>`).join("")}
    </tbody></table></div></div></details>` : "";
    return `<section class="sec" id="cat-${cat.id}">
  <div class="sub"><h2>${t.cats[cat.id]}</h2><span>${Math.round(cat.points)} / ${cat.weight}</span></div>
  ${items.map((c) => `<details class="item" id="c-${c.id}"><summary><span class="st ${c.status}">${t.status[c.status]}</span><span class="t">${T(c.id).title}</span>${detail(c) ? `<span class="dt">${detail(c)}</span>` : ""}</summary>
  <div class="body"><div><h4>${t.why}</h4><p>${T(c.id).why}</p></div><div><h4>${t.howFix}</h4><div>${T(c.id).how}</div>${c.status !== "pass" ? `<a class="fixme" href="#contact" data-plan="implement">${t.fixForMe} →</a>` : ""}</div></div></details>`).join("")}
  ${extra}
</section>`;
  }).join("");

  const body = `
<div class="wrap">
  <div class="report-head">
    <p class="eyebrow">${t.reportFor}</p>
    <h1>${host}</h1>
    <p class="meta">${t.analyzedAt}: ${fmtDate(r.analyzedAt, lang)}${r.page.final !== r.url ? ` · ${esc(r.page.final)}` : ""}</p>
  </div>
  <div class="summary">
    <div>
      <div class="ring" role="img" aria-label="${t.score} ${s.total}/100">
        <svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="92" fill="none" stroke="var(--bg-2)" stroke-width="6"/><circle class="arc" cx="100" cy="100" r="92" fill="none" stroke="${ringColor}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" style="stroke-dashoffset:${offset.toFixed(1)}" data-from="${C.toFixed(1)}" data-to="${offset.toFixed(1)}"/></svg>
        <div class="v"><span class="num">${s.total}</span><span class="of">/ 100</span></div>
      </div>
      <p class="grade"><b>${s.grade}</b><span>${t.gradeText[s.grade]}</span></p>
    </div>
    <ul class="bars">${s.cats.map((c) => `<li><a class="name" href="#cat-${c.id}" style="text-decoration:none">${t.cats[c.id]}</a><span class="track"><i class="${c.ratio < 0.5 ? "low" : ""}" style="width:${Math.round(c.ratio * 100)}%"></i></span><span class="pts">${Math.round(c.points)}<small> / ${c.weight}</small></span></li>`).join("")}</ul>
  </div>
  ${r.page.truncated ? `<p class="disclaimer">${t.truncated}</p>` : ""}
  <section class="top3"><h2>${t.top3}</h2>${top}</section>
  <aside class="cta">
    <div><b>${s.total >= 70 ? t.ctaHighH : t.ctaLowH}</b><p>${s.total >= 70 ? t.ctaHighP : t.ctaLowP}</p></div>
    <div class="go"><a class="btn" href="#contact" data-plan="full">${t.ctaBtn}</a><small>${t.ctaNote}</small></div>
  </aside>
  ${sections}
  <div class="actions-row">
    <a class="btn ghost" href="${prefix(lang) || "/"}">${t.again}</a>
    <button class="btn ghost" type="button" data-copy data-done="${esc(t.copied)}">${t.copy}</button>
    <button class="btn ghost" type="button" data-print>${t.print}</button>
    <a class="btn" href="#contact">${t.contactH}</a>
  </div>
  <p class="disclaimer">${t.disclaimer}</p>
</div>
${servicesBlock(lang)}
${contactBlock(lang, { website: r.page.final, score: s.total })}`;
  // The report must be complete in screenshots, PDFs and non-scrolling captures: no fade-in at all here.
  return layout({ lang, title: `${host} — ${s.total}/100 · GEO report | Attention Alpha`, desc: `${t.reportFor} ${r.page.host}: ${s.total}/100`, body: body.replace(/ reveal(?=["\s])/g, "").replace(/ class="reveal"/g, ""), path: "/report", query, indexable: false, origin });
}

export function renderMessage(lang, { origin, title, text, status = 200 }) {
  const t = UI[lang];
  const body = `<section class="hero"><div class="wrap"><p class="eyebrow">Attention Alpha GEO</p><h1>${title}</h1><p class="lede">${text}</p><p style="margin-top:36px"><a class="btn ghost" href="${prefix(lang) || "/"}">${t.back}</a></p></div></section>`;
  return layout({ lang, title: `${title.replace(/<[^>]+>/g, "")} | Attention Alpha GEO`, body, indexable: false, origin });
}

export function renderPrivacy(lang, { origin }) {
  const p = PRIVACY[lang];
  const body = `<div class="wrap"><article class="policy">
  <p class="eyebrow">Attention Alpha GEO</p>
  <h1>${p.title}</h1>
  <p class="lead">${p.lead}</p>
  ${p.sections.map(([h, b]) => `<section><h2>${h}</h2>${b.startsWith("<ul>") ? b : `<p>${b}</p>`}</section>`).join("\n  ")}
  <p class="meta">${p.updated}<br>${p.note}</p>
</article></div>`;
  return layout({ lang, title: `${p.title} | Attention Alpha GEO`, desc: p.lead, body, path: "/privacy", origin });
}

export function renderContact(lang, { origin, website = "", score = "", plans = [] }) {
  const t = UI[lang];
  const body = contactBlock(lang, { website, score, plans }).replace('<section class="block" id="contact">', '<section class="block contact-page" id="contact">')
    .replace(`<h2>${t.contactH}</h2>`, `<h1>${t.contactH}</h1>`); // the contact page's main heading
  return layout({ lang, title: t.contactPageTitle, desc: t.contactP, body, path: "/contact", origin });
}
