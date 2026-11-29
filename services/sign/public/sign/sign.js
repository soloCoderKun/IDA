import { InkPad, inkSvg } from "/shared/ink-pad.js";
import { placeMark, renderPdf } from "/shared/pdf-view.js";
import { createViewer } from "/sign/viewer.js";

const $ = (id) => document.getElementById(id);
const token = location.hash.slice(1);
const MESSAGES = {
  link_invalid: "このリンクは無効です。再発行された場合は、新しいリンクからお開きください。",
  not_signable: "この文書は、現在署名できません。",
  cancelled: "この署名依頼は取り消されました。",
  already_signed: "この文書はすでに署名済みです。",
  document_changed: "文書を確認できませんでした。送信元の会社へお問い合わせください。",
  signature_blank: "署名を書いてください。",
  passcode_wrong: "暗証番号が正しくありません。",
  passcode_locked: "入力の誤りが続いたため、ロックされました。担当者に新しい暗証番号をご依頼ください。",
  passcode_expired: "この暗証番号は使用済み、または期限切れです。担当者に新しい暗証番号をご依頼ください。",
  too_many_requests: "アクセスが集中しています。しばらくしてからお試しください。",
};
async function api(path, options = {}) {
  const r = await fetch(`/sign-api${path}`, {
    ...options,
    headers: { Authorization: `Signing ${token}`, ...(options.body ? { "Content-Type": "application/json" } : {}) },
  });
  if (r.ok) return r;
  const { code, detail } = (await r.json().catch(() => null))?.error ?? {};
  if (code === "passcode_required") {
    gate(detail?.state);
    throw Object.assign(new Error("暗証番号を入力してください。"), { known: true, gate: true });
  }
  throw Object.assign(
    new Error(MESSAGES[code] ?? "うまく処理できませんでした。時間をおいてもう一度お試しください。"),
    { known: true, code },
  );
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
        placeMark(el, f, d.signedAt ? "署名済み" : "署名欄").classList.toggle("mine", !d.signedAt);
    }, { onFail, width: $("pages").clientWidth }),
});
// 正文画不出来：收起签名区，给「もう一度表示」；重新显示成功才能签。
function failed(text = "文書を表示できませんでした。もう一度表示してください。") {
  $("signBox").hidden = true;
  $("retry").hidden = false;
  say(text, "error");
  refresh();
}

function say(text, kind = "") {
  $("state").textContent = text;
  $("state").className = `note ${kind}`;
}
const todo = () => (info?.documents ?? []).filter((d) => d.fields.length && !d.signedAt);
const canSign = (d) =>
  info.contractStatus === "awaiting_signature" && info.role === "signer" && d.fields.length && !d.signedAt;

function refresh() {
  $("sign").disabled = busy || !viewer.shown || pad.length < 0.3 || !$("agree").checked;
  for (const mark of document.querySelectorAll(".mark.mine"))
    mark.replaceChildren(pad.strokes.length ? inkSvg(pad.ink) : "署名欄");
}
function summary() {
  if (info.contractStatus === "cancelled") return say("この署名依頼は取り消されました。署名はできません。", "warn");
  if (info.contractStatus === "concluded")
    return say("すべての署名が完了し、締結済みです。文書の確認と保存ができます。");
  if (info.role === "viewer") return say("この文書は閲覧のみです。");
  const left = todo().length;
  say(left ? `内容を確認し、署名してください。未署名の文書：${left} 件` : "署名が完了しました。ほかの方の署名をお待ちください。");
}
function label(d) {
  if (d.kind === "attachment") return "添付";
  if (d.signedAt) return "署名済み";
  return d.fields.length ? (info.contractStatus === "awaiting_signature" ? "未署名" : "") : "閲覧";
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
    $("signTitle").textContent = info.documents.length > 1 ? `署名：${d.name}` : "署名";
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
  $("sign").textContent = "送信しています…";
  $("error").hidden = true;
  try {
    await api("/sign", {
      method: "POST",
      body: JSON.stringify({
        consent: $("agree").checked,
        consentVersion: info.consent.version,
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
    $("sign").textContent = "署名する";
    refresh();
  }
});
async function load() {
  info = await (await api("/open", { method: "POST" })).json();
  $("company").textContent = info.company;
  $("title").textContent = info.title;
  document.title = info.title;
  $("who").textContent = `${info.name} 様`;
  $("consent").textContent = info.consent.text;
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
  for (const id of ["company", "title", "who"]) $(id).textContent = id === "title" ? "電子署名" : "";
  document.title = "電子署名";
  for (const id of ["signBox", "docHead", "docs", "retry"]) $(id).hidden = true;
  $("docs").replaceChildren();
  $("docName").textContent = $("signTitle").textContent = "";
  $("gate").hidden = false;
  const dead = { locked: "passcode_locked", used: "passcode_expired", expired: "passcode_expired" }[state];
  say(dead ? MESSAGES[dead] : "内容を確認するには、暗証番号の入力が必要です。", dead ? "warn" : "");
}
$("gate").addEventListener("submit", async (e) => {
  e.preventDefault();
  // 日文输入法常输成全角数字，也容易带空格和连字符。
  const passcode = $("code").value.normalize("NFKC").replace(/[\s-]/g, "");
  $("gateError").hidden = true;
  try {
    if (!/^\d{8}$/.test(passcode)) throw new Error("数字 8 桁で入力してください。");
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
load().catch((cause) => cause.gate || say(cause.message, "error"));
