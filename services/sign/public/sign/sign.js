import { InkPad, inkSvg } from "/shared/ink-pad.js";
import { placeMark, renderPdf } from "/shared/pdf-view.js";
import { HTML_LANG, LABEL, LANGS, TEXT, fill, pickLang } from "/sign/i18n.js";
import { createViewer } from "/sign/viewer.js";

const $ = (id) => document.getElementById(id);
const token = location.hash.slice(1);
// 语言：网址 ?lang= ＞ 签署人设定（打开后才知道）＞ 浏览器。用户在页面上切换后写回 ?lang=。
let lang = pickLang(location.search, null, navigator.languages ?? [navigator.language]);
const T = (key, vars) => fill(TEXT[lang][key] ?? TEXT.ja[key] ?? key, vars);
const KNOWN = new Set(["link_invalid", "not_signable", "cancelled", "already_signed", "document_changed", "signature_blank", "passcode_wrong", "passcode_locked", "passcode_expired", "too_many_requests"]);
// 最近一次状态提示：换语言时按 key 重新显示。
let said = null;
async function api(path, options = {}) {
  const r = await fetch(`/sign-api${path}`, {
    ...options,
    headers: { Authorization: `Signing ${token}`, ...(options.body ? { "Content-Type": "application/json" } : {}) },
  });
  if (r.ok) return r;
  const { code, detail } = (await r.json().catch(() => null))?.error ?? {};
  if (code === "passcode_required") {
    gate(detail?.state);
    throw Object.assign(new Error(T("codePrompt")), { known: true, gate: true });
  }
  throw Object.assign(new Error(T(KNOWN.has(code) ? code : "generic")), { known: true, code });
}
let info;
let current;
let busy = false;
const pad = new InkPad($("pad"), refresh);
const viewer = createViewer({
  load: (d) => bytesOf(d.id),
  digest: async (bytes) =>
    [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join(""),
  createHost: () => Object.assign(document.createElement("div"), { className: "pages" }),
  mount: (host) => $("pages").replaceChildren(...(host ? [host] : [])),
  onFail: () => failed(),
  render: (host, d, bytes, onFail) =>
    // pdf.js 会拿走缓冲区，所以给它一份拷贝。
    renderPdf(host, bytes.slice(0), (el, n) => {
      if (info.contractStatus === "concluded") return;
      for (const f of d.fields.filter((x) => x.page === n))
        placeMark(el, f, d.signedAt ? T("fieldDone") : T("field")).classList.toggle("mine", !d.signedAt);
    }, { onFail, width: $("pages").clientWidth }),
});
// 正文画不出来：收起签名区，给「もう一度表示」；重新显示成功才能签。
function failed(text) {
  $("signBox").hidden = true;
  $("retry").hidden = false;
  if (text) say(text, "error");
  else sayKey("renderFailed", {}, "error");
  refresh();
}

function say(text, kind = "") {
  said = null;
  $("state").textContent = text;
  $("state").className = `note ${kind}`;
}
function sayKey(key, vars = {}, kind = "") {
  say(T(key, vars), kind);
  said = { key, vars, kind };
}
const todo = () => (info?.documents ?? []).filter((d) => d.fields.length && !d.signedAt);
const canSign = (d) =>
  info.contractStatus === "awaiting_signature" && info.role === "signer" && d.fields.length && !d.signedAt;

function refresh() {
  $("sign").disabled = busy || !viewer.shown || pad.length < 0.3 || !$("agree").checked;
  for (const mark of document.querySelectorAll(".mark.mine"))
    mark.replaceChildren(pad.strokes.length ? inkSvg(pad.ink) : T("field"));
}
function summary() {
  if (info.contractStatus === "cancelled") return sayKey("cancelledSummary", {}, "warn");
  if (info.contractStatus === "concluded") return sayKey("concludedSummary");
  if (info.role === "viewer") return sayKey("viewerSummary");
  const left = todo().length;
  if (left) sayKey("todoSummary", { n: left });
  else sayKey("doneSummary");
}
function label(d) {
  if (d.kind === "attachment") return T("tagAttachment");
  if (d.signedAt) return T("tagSigned");
  return d.fields.length ? (info.contractStatus === "awaiting_signature" ? T("tagUnsigned") : "") : T("tagView");
}
function tabs() {
  $("docs").hidden = info.documents.length < 2;
  $("docs").replaceChildren(
    ...info.documents.map((d) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-current", String(d.id === current));
      const tag = document.createElement("span");
      tag.className = "tag";
      tag.textContent = label(d);
      b.append(d.name, ...(tag.textContent ? [tag] : []));
      b.addEventListener("click", () => show(d.id));
      return b;
    }),
  );
}
// 不缓存：每次查看、保存都向服务端要，由服务端判断现在还有没有权限（口令可能已失效或换过）。
async function bytesOf(id) {
  return (await api(`/documents/${id}`)).arrayBuffer();
}
async function show(id) {
  if (busy) return;
  current = id;
  const d = info.documents.find((x) => x.id === id);
  tabs();
  $("docHead").hidden = false;
  $("docName").textContent = d.name;
  $("signBox").hidden = true;
  $("retry").hidden = true;
  $("error").hidden = true;
  // 同意和笔迹都只属于一份文件，换文件（含自动进入下一份）就清掉。
  $("agree").checked = false;
  pad.clear();
  summary();
  try {
    // 被后来的选择取代时返回 null：什么都不显示，也不能签。
    if (!(await viewer.open(d))) return;
    $("agree").checked = false;
    $("signBox").hidden = !canSign(d);
    $("signTitle").textContent = info.documents.length > 1 ? T("signFor", { name: d.name }) : T("sign");
    pad.resize();
    refresh();
  } catch (cause) {
    if (current === id && !cause.gate) failed(cause.known ? cause.message : undefined);
  }
}
$("retry").addEventListener("click", () => show(current));
$("clear").addEventListener("click", () => pad.clear());
$("agree").addEventListener("change", refresh);
$("save").addEventListener("click", async () => {
  const d = info?.documents.find((x) => x.id === current);
  if (!d) return;
  try {
    const bytes = await bytesOf(d.id);
    // 等待期间已经回到口令页的，不再导出。
    if (!info) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    a.download = `${d.name.replace(/\.pdf$/i, "")}.pdf`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  } catch (cause) {
    if (!cause.gate) say(cause.message, "error");
  }
});
$("sign").addEventListener("click", async () => {
  const { shown } = viewer;
  if (!shown || busy) return;
  busy = true;
  refresh();
  $("sign").textContent = T("sending");
  $("error").hidden = true;
  try {
    await api("/sign", {
      method: "POST",
      body: JSON.stringify({
        consent: $("agree").checked,
        consentVersion: info.consent.version,
        consentLocale: lang,
        documentId: shown.id,
        documentSha256: shown.sha256,
        ink: pad.ink,
      }),
    });
    busy = false;
    await load();
    window.scrollTo({ top: 0 });
  } catch (cause) {
    if (cause.gate) return;
    $("error").textContent = cause.message;
    $("error").hidden = false;
  } finally {
    busy = false;
    $("sign").textContent = T("submit");
    refresh();
  }
});
async function load() {
  info = await (await api("/open", { method: "POST" })).json();
  // 网址里没指定语言时，按发起方给这位签署人设的语言。
  if (!new URLSearchParams(location.search).has("lang") && LANGS.includes(info.locale) && info.locale !== lang) {
    lang = info.locale;
    applyStatic();
  }
  $("company").textContent = info.company;
  $("title").textContent = info.title;
  document.title = info.title;
  personal();
  summary();
  const next = todo()[0] ?? info.documents.find((d) => d.id === current) ?? info.documents[0];
  if (next) await show(next.id);
  else $("signBox").hidden = true;
}
/** 口令通过之前（或通过状态过期后）：什么内容都不留在页面上。 */
function gate(state) {
  current = null;
  info = null;
  viewer.close();
  pad.clear();
  for (const id of ["company", "title", "who"]) $(id).textContent = id === "title" ? T("pageTitle") : "";
  document.title = T("pageTitle");
  for (const id of ["signBox", "docHead", "docs", "retry"]) $(id).hidden = true;
  $("docs").replaceChildren();
  $("docName").textContent = $("signTitle").textContent = "";
  $("gate").hidden = false;
  const dead = { locked: "passcode_locked", used: "passcode_expired", expired: "passcode_expired" }[state];
  if (dead) sayKey(dead, {}, "warn");
  else sayKey("codeNeeded");
}
$("gate").addEventListener("submit", async (e) => {
  e.preventDefault();
  // 日文输入法常输成全角数字，也容易带空格和连字符。
  const passcode = $("code").value.normalize("NFKC").replace(/[\s-]/g, "");
  $("gateError").hidden = true;
  try {
    if (!/^\d{8}$/.test(passcode)) throw new Error(T("codeFormat"));
    await api("/passcode", { method: "POST", body: JSON.stringify({ passcode }) });
    $("code").value = "";
    $("gate").hidden = true;
    await load();
  } catch (cause) {
    if (cause.gate) return;
    $("code").value = "";
    $("gateError").textContent = cause.message;
    $("gateError").hidden = false;
  }
});
addEventListener("hashchange", () => location.reload());

/** 页面上固定的文字（data-t：正文，data-t-aria：aria-label）。 */
function applyStatic() {
  document.documentElement.lang = HTML_LANG[lang];
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = T(el.dataset.t);
  for (const el of document.querySelectorAll("[data-t-aria]")) el.setAttribute("aria-label", T(el.dataset.tAria));
  for (const b of document.querySelectorAll("#langs button")) b.setAttribute("aria-current", String(b.dataset.lang === lang));
  $("langCurrent").textContent = SHORT[lang];
  $("langSummary").setAttribute("aria-label", `${MENU_LABEL[lang]}: ${LABEL[lang]}`);
  if (!info) {
    $("title").textContent = T("pageTitle");
    document.title = T("pageTitle");
  }
}
/** 和签署人、文件有关的文字：换语言时重画。 */
function personal() {
  if (!info) return;
  $("who").textContent = T("honorific", { name: info.name });
  $("consent").textContent = info.consent.texts?.[lang] ?? info.consent.text;
}
function relabel() {
  applyStatic();
  personal();
  if (said) sayKey(said.key, said.vars, said.kind);
  if (info) {
    tabs();
    const d = info.documents.find((x) => x.id === current);
    if (d && !$("signBox").hidden) $("signTitle").textContent = info.documents.length > 1 ? T("signFor", { name: d.name }) : T("sign");
    for (const mark of document.querySelectorAll(".mark:not(.mine)")) mark.textContent = T("fieldDone");
    refresh();
  }
}
const SHORT = { en: "EN", ja: "日本語", zh: "中文" };
const MENU_LABEL = { en: "Language", ja: "言語", zh: "语言" };
// 与主页同样：点外面或按 Esc 关闭。
document.addEventListener("click", (e) => {
  if ($("langMenu").open && !$("langMenu").contains(e.target)) $("langMenu").open = false;
});
$("langMenu").addEventListener("keydown", (e) => {
  if (e.key === "Escape" && $("langMenu").open) {
    $("langMenu").open = false;
    $("langSummary").focus();
  }
});
$("langs").replaceChildren(
  ...["en", "ja", "zh"].map((l) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    li.append(b);
    b.type = "button";
    b.dataset.lang = l;
    b.lang = HTML_LANG[l];
    b.textContent = LABEL[l];
    b.addEventListener("click", () => {
      $("langMenu").open = false;
      if (l === lang) return;
      // 同意的文字跟着语言变，所以换语言要重新勾选。
      $("agree").checked = false;
      lang = l;
      const url = new URL(location.href);
      url.searchParams.set("lang", l);
      history.replaceState(null, "", url);
      relabel();
    });
    return li;
  }),
);
applyStatic();
sayKey("loading");
load().catch((cause) => cause.gate || say(cause.message, "error"));
