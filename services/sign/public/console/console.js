import { participantsChanged } from "/console/participants.js";
import { placeMark, renderPdf } from "/shared/pdf-view.js";

const $ = (id) => document.getElementById(id);
let key = sessionStorage.getItem("signflow") ?? "";
// 这个页面用过密钥没有：用过的，再换就要整页重新加载。
let used = !!key;
/** 认出密钥就用（粘整条网址也认）。认不出时返回 false，由调用处决定怎么办。 */
function takeKey(text) {
  const found = /sfk_[\w-]{20,120}/.exec(text)?.[0];
  if (!found) return false;
  sessionStorage.setItem("signflow", found);
  if (used && found !== key) {
    // 换公司：先清空，再从干净的页面重新开始，没做完的旧操作全部终止。
    reset();
    key = "";
    location.reload();
    return true;
  }
  key = found;
  used = true;
  return true;
}
/** 明确给了密钥但认不出（例如被截短）：不能悄悄沿用上一家，清掉一切，要求重新填。 */
function refuseKey() {
  reset();
  key = "";
  sessionStorage.removeItem("signflow");
  $("keyForm").hidden = false;
  say("密钥不完整或认不出，已退出原来的公司。请重新粘贴完整的密钥或网址", "error");
}
/** 地址里没带密钥返回 "none"；认出 "ok"；带了但认不出 "bad"。 */
function fromAddress() {
  if (!location.hash) return "none";
  const result = takeKey(location.hash) ? "ok" : "bad";
  history.replaceState(null, "", location.pathname);
  return result;
}
const STATUS = { draft: "下書き", awaiting_signature: "署名待ち", concluded: "締結済み", cancelled: "取消" };
const PASSCODE = { issued: "未使用", used: "已使用", expired: "已过期", locked: "已锁定" };
const PROGRESS = { unopened: "未開封", viewed: "閲覧済み", signed: "署名済み" };
const ERRORS = {
  signer_without_field: "还有签署人没放签名框",
  document_without_field: "还有要签的文件没放签名框",
  no_document_to_sign: "还没上传要签的文件",
  no_signer: "还没有签署人",
  recipient_without_email: "有人没填邮箱，不能用邮件发",
  mail_not_configured: "还没配置发信",
  pdf_has_active_content: "PDF 里有脚本或附件，不能收",
  pdf_already_signed: "PDF 已经带电子签名，不能收",
  pdf_encrypted: "PDF 加了密，不能收",
  not_a_pdf: "不是 PDF",
  too_large: "文件太大",
  unauthorized: "密钥不对或已失效，请重新粘贴",
  demo_daily_limit: "演示版：这个租户今天的发起次数已到上限",
  too_many_requests: "操作太频繁，请稍后再试",
};
let contract;
let docId;
let placing = null;
let drawing = 0;
// 刚拿到的口令，只在这次页面里显示一次，不保存。
let codes = null;

const say = (text, kind = "") => {
  $("msg").textContent = text;
  $("msg").className = `note ${kind}`;
};
// 换公司（换密钥）：立刻清空上一家的一切。换之前发出的请求晚回来也作废，不能再写进页面。
let epoch = 0;
class Stale extends Error {}
function reset() {
  epoch++;
  drawing++;
  contract = docId = placing = codes = null;
  for (const id of ["view", "pages", "docTabs", "list", "mail", "side"]) $(id).replaceChildren();
  $("side").hidden = true;
}
async function fresh(promise, mine) {
  const result = await promise.then(
    (value) => ({ value }),
    (cause) => ({ cause }),
  );
  if (mine !== epoch) throw new Stale();
  if (result.cause) throw result.cause;
  return result.value;
}
async function raw(path, method = "GET", body, type) {
  if (!key) throw new Stale();
  const mine = epoch;
  const r = await fresh(fetch(`/v1${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${key}`,
      "X-Actor-Id": "console",
      "X-Actor-Name": encodeURIComponent("测试台"),
      ...(body === undefined ? {} : { "Content-Type": type ?? "application/json" }),
    },
    body: body === undefined || type ? body : JSON.stringify(body),
  }), mine);
  if (r.ok) return r;
  // 错误正文里可能有姓名、文件名，读完也要核对还是不是同一家。
  const e = (await fresh(r.json().catch(() => null), mine))?.error ?? {};
  const names = [...(e.detail?.recipients ?? []), ...(e.detail?.documents ?? [])].map((x) => x.name).join("、");
  throw new Error(`${ERRORS[e.code] ?? e.code ?? r.status}${names ? `：${names}` : ""}`);
}
const call = async (...args) => {
  const mine = epoch;
  return fresh((await raw(...args)).json(), mine);
};
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const button = (text, fn, cls = "") =>
  el("button", { type: "button", textContent: text, className: cls, onclick: () => run(fn) });
async function run(fn, done) {
  // 期间换了公司，不管成败都不再往页面上写。
  const mine = epoch;
  try {
    await fn();
    if (done && mine === epoch) say(done);
  } catch (cause) {
    if (mine === epoch && !(cause instanceof Stale)) say(cause.message, "error");
  }
}
async function refreshList() {
  const { contracts } = await call("/contracts");
  $("list").replaceChildren(
    ...contracts.map((c) =>
      el(
        "button",
        { type: "button", onclick: () => run(() => open(c.id)) },
        el("span", { className: "name", textContent: c.title }),
        el("span", { className: "tag", textContent: `${STATUS[c.status]} ${c.signed}/${c.signers}` }),
      ),
    ),
  );
  const { mail } = await call("/dev/mail").catch((cause) => {
    if (cause instanceof Stale) throw cause;
    return { mail: [] };
  });
  $("mail").replaceChildren(
    ...mail.map((m) => el("details", {}, el("summary", { textContent: `${m.to}｜${m.subject}（${m.status}）` }), el("pre", { textContent: m.text }))),
  );
}
async function open(id, fresh = null) {
  codes = fresh;
  contract = await call(`/contracts/${id}`);
  if (!contract.documents.some((d) => d.id === docId)) docId = contract.documents[0]?.id;
  placing = null;
  await draw();
  await refreshList();
}
async function download(path, name) {
  const mine = epoch;
  const blob = await fresh((await raw(path)).blob(), mine);
  const a = el("a", { href: URL.createObjectURL(blob), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
async function draw() {
  const mine = ++drawing;
  const c = contract;
  const isDraft = c.status === "draft";
  say(`当前：${c.title}（${STATUS[c.status]}）`);
  const view = [el("h2", { textContent: c.title }), el("p", {}, el("span", { className: "tag", textContent: STATUS[c.status] }))];
  if (c.cancelReason) view.push(el("p", { className: "muted", textContent: `取消理由：${c.cancelReason}（${c.cancelledBy}）` }));
  for (const d of c.documents) {
    const row = el("div", { className: "row" }, el("span", { textContent: `${d.kind === "sign" ? "要签" : "附件"}｜${d.name}（${d.pageCount} 页）` }));
    if (isDraft) row.append(button("移除", async () => { contract = await call(`/contracts/${c.id}/documents/${d.id}`, "DELETE"); await open(c.id); }));
    if (d.finalSha256) row.append(button("下载成品", () => download(`/contracts/${c.id}/documents/${d.id}/final.pdf`, `${d.name}-締結済み.pdf`)));
    view.push(row);
  }
  if (isDraft) {
    const upload = (kind, text) => {
      const input = el("input", { type: "file", accept: "application/pdf", multiple: true, hidden: true });
      input.onchange = () =>
        run(async () => {
          for (const f of input.files)
            await call(`/contracts/${c.id}/documents?kind=${kind}&name=${encodeURIComponent(f.name)}`, "POST", f, "application/pdf");
          await open(c.id);
        });
      return el("label", { className: "file", textContent: text }, input);
    };
    view.push(el("div", { className: "row" }, upload("sign", "上传要签的 PDF（可多选）"), upload("attachment", "上传附件 PDF")));
  } else
    view.push(el("div", { className: "row" }, button("下载签署记录", () => download(`/contracts/${c.id}/audit.html`, "署名記録.html"))));
  $("view").replaceChildren(...view);
  drawSide();
  $("docTabs").replaceChildren(
    ...c.documents.map((d) => button(`${d.id === docId ? "● " : ""}${d.name}`, async () => { docId = d.id; placing = null; await draw(); })),
  );
  $("pages").replaceChildren();
  if (docId) {
    const d = c.documents.find((x) => x.id === docId);
    const at = epoch;
    const bytes = await fresh((await raw(`/contracts/${c.id}/documents/${d.id}/${d.finalSha256 ? "final" : "source"}.pdf`)).arrayBuffer(), at);
    const host = el("div", { className: "pages" });
    await renderPdf(host, bytes, (pageEl, n) => {
      // 签名框跟着这一页所属的文件走，不看当前选中的是哪份。
      pageEl.addEventListener("click", (e) => placing && run(() => place(d.id, pageEl, n, e)));
      if (d.finalSha256) return;
      for (const f of c.fields.filter((x) => x.documentId === d.id && x.page === n)) {
        const who = c.recipients.find((r) => r.id === f.recipientId)?.name ?? "";
        const mark = placeMark(pageEl, f, `${who} 署名欄`, isDraft ? "button" : "div");
        if (isDraft) {
          mark.title = "点一下移除";
          mark.onclick = (e) => { e.stopPropagation(); run(() => setFields(c.fields.filter((x) => x !== f))); };
        }
      }
    }, { onFail: () => at === epoch && say("这份 PDF 有页面画不出来", "error"), width: $("pages").clientWidth });
    if (mine !== drawing) return;
    $("pages").replaceChildren(host);
  }
}
async function place(documentId, pageEl, page, e) {
  const r = pageEl.getBoundingClientRect();
  const width = 0.28;
  const height = Math.min(0.5, (width * r.width) / 3 / r.height);
  const clamp = (v, max) => Math.min(max, Math.max(0, v));
  const x = clamp((e.clientX - r.left) / r.width - width / 2, 1 - width);
  const y = clamp((e.clientY - r.top) / r.height - height / 2, 1 - height);
  await setFields([...contract.fields, { documentId, recipientId: placing, page, x, y, width, height }]);
}
async function setFields(fields) {
  contract = await call(`/contracts/${contract.id}/fields`, "PUT", { fields });
  const top = scrollY;
  await draw();
  scrollTo({ top });
}
function drawSide() {
  const c = contract;
  const side = $("side");
  side.hidden = false;
  if (c.status === "draft") {
    const people = el("div");
    const add = (r = { role: "signer", name: "", email: "", locale: null }) => {
      const role = el("select", { ariaLabel: "角色" }, el("option", { value: "signer", textContent: "签署人" }), el("option", { value: "viewer", textContent: "只看" }));
      role.value = r.role;
      // 签署页和邮件的语言；空＝按签署人的浏览器
      const lang = el("select", { ariaLabel: "语言" }, el("option", { value: "", textContent: "语言：按浏览器" }), el("option", { value: "ja", textContent: "日本語" }), el("option", { value: "en", textContent: "English" }), el("option", { value: "zh", textContent: "中文" }));
      lang.value = r.locale ?? "";
      const row = el("div", { className: "person" }, role, el("input", { placeholder: "姓名", value: r.name, ariaLabel: "姓名" }), el("input", { placeholder: "邮箱（可空）", value: r.email ?? "", ariaLabel: "邮箱", type: "email" }), lang);
      row.dataset.id = r.id ?? "";
      people.append(row);
    };
    c.recipients.forEach(add);
    if (!c.recipients.length) add();
    const rows = () =>
      [...people.children].map((row) => ({ ...(row.dataset.id ? { id: row.dataset.id } : {}), role: row.children[0].value, name: row.children[1].value.trim(), email: row.children[2].value.trim() || null, locale: row.children[3].value || null }));
    const changed = () => participantsChanged(c.recipients, rows());
    const save = async () => {
      const recipients = rows().filter((r) => r.name);
      await call(`/contracts/${c.id}/recipients`, "PUT", { recipients });
      await open(c.id);
    };
    const pick = c.recipients
      .filter((r) => r.role === "signer")
      .map((r) => button(`给 ${r.name} 放签名框`, async () => { placing = r.id; for (const p of document.querySelectorAll(".page")) p.classList.add("placing"); say(`在页面上点一下，给 ${r.name} 放签名框（可放多个）`); }));
    const passcode = el("input", { type: "checkbox", checked: true, id: "usePasscode", style: "width:22px;min-height:22px" });
    const send = (delivery) => async () => {
      if (changed()) throw new Error("参与人有修改还没保存，请先点「保存参与人」，核对后再发起");
      const out = await call(`/contracts/${c.id}/send`, "POST", { delivery, passcode: passcode.checked });
      await open(c.id, out.passcodes);
      say(delivery === "email" ? `已发起，邮件排队中（${out.links.length} 人）` : "已发起，没有发邮件，请复制链接");
      setTimeout(() => run(refreshList), 1500);
    };
    const sendLink = button("发起（只给链接）", send("link"), "primary");
    const sendMail = button("发起并发邮件", send("email"));
    const unsaved = el("p", { className: "note warn", textContent: "参与人有修改还没保存，保存后才能发起。", hidden: true });
    const check = () => {
      unsaved.hidden = !(sendLink.disabled = sendMail.disabled = changed());
    };
    people.addEventListener("input", check);
    people.addEventListener("change", check);
    side.replaceChildren(
      el("h2", { textContent: "参与人" }), people,
      el("div", { className: "row" }, button("加一人", async () => { add(); check(); }), button("保存参与人", save)), unsaved,
      el("h2", { textContent: "签名框", style: "margin-top:12px" }), el("div", { className: "row" }, ...pick),
      el("h2", { textContent: "发起", style: "margin-top:12px" }),
      el("label", { className: "row" }, passcode, "要口令（对方打开链接先输口令）"),
      el("div", { className: "row" }, sendLink, sendMail),
      el("div", { className: "row", style: "margin-top:8px" }, button("删除草稿", async () => { if (confirm("删除这份草稿？不能恢复。")) { await call(`/contracts/${c.id}`, "DELETE"); location.reload(); } }, "danger")),
    );
    return;
  }
  const nodes = [];
  if (codes?.length)
    nodes.push(
      el("div", { className: "note warn" }, el("b", { textContent: "口令只显示这一次，请用电话或当面告诉对方，不要写进邮件" }),
        ...codes.map((x) => el("p", { textContent: `${x.name}：${x.passcode}` }))),
    );
  nodes.push(el("h2", { textContent: "签署进度" }));
  if (!c.passcode) nodes.push(el("p", { className: "muted", textContent: "这份合同没有用口令" }));
  for (const r of c.recipients) {
    const signed = r.documents.filter((d) => d.signedAt).length;
    nodes.push(
      el("div", { className: "row" }, el("b", { textContent: r.name }), el("span", { className: "tag", textContent: r.status ? PROGRESS[r.status] : "只看" }),
        ...(r.role === "signer" ? [el("small", { textContent: `${signed}/${r.documents.length} 份` })] : []),
        ...(r.passcode ? [el("small", { textContent: `口令：${PASSCODE[r.passcode]}` })] : []),
        ...(c.passcode && c.status !== "cancelled"
          ? [button("重新给口令", async () => {
              const out = await call(`/contracts/${c.id}/recipients/${r.id}/passcode`, "POST", {});
              await open(c.id, [{ name: r.name, passcode: out.passcode }]);
            })]
          : []),
        ...(r.inviteMail ? [el("small", { textContent: `邮件：${r.inviteMail}` })] : [])),
    );
  }
  if (c.status !== "cancelled")
    nodes.push(
      button("显示链接", async () => {
        const { links } = await call(`/contracts/${c.id}/links`);
        box.replaceChildren(
          ...links.map((l) =>
            el("div", { className: "row" }, el("a", { href: l.url, target: "_blank", rel: "noopener", textContent: `打开 ${l.name} 的签署页` }),
              button("复制", async () => { const at = epoch; await fresh(navigator.clipboard.writeText(l.url), at); say(`已复制 ${l.name} 的链接`); }),
              ...(c.status === "awaiting_signature"
                ? [button("重新生成", async () => { const out = await call(`/contracts/${c.id}/recipients/${l.recipientId}/link`, "POST", {}); await open(c.id, out.passcode ? [{ name: l.name, passcode: out.passcode }] : null); say(`${l.name} 的旧链接已失效`); })]
                : [])),
          ),
        );
      }),
    );
  const box = el("div");
  nodes.push(box, el("div", { className: "row" }, button("刷新", () => open(c.id))));
  if (c.status === "awaiting_signature")
    nodes.push(button("取消合同", async () => {
      const reason = prompt("取消理由（必填）");
      if (reason?.trim()) { await call(`/contracts/${c.id}/cancel`, "POST", { reason }); await open(c.id); }
    }, "danger"));
  side.replaceChildren(...nodes);
}
$("create").addEventListener("click", () =>
  run(async () => {
    const c = await call("/contracts", "POST", { title: $("newTitle").value });
    docId = undefined;
    await open(c.id);
  }),
);
$("keyForm").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!takeKey($("key").value)) return refuseKey();
  $("key").value = "";
  start();
});
/** 打开页面和同页换网址走同一条路。 */
function enter(result) {
  if (result === "bad") refuseKey();
  else start();
}
addEventListener("hashchange", () => location.hash && enter(fromAddress()));
async function start() {
  // 没有密钥就不去请求，免得把「没填」显示成「不对」。
  $("keyForm").hidden = false;
  if (!key && sessionStorage.getItem("signflow")) return; // 正在重新加载
  if (!key) return say("先填测试公司的密钥：粘贴密钥，或整条测试台网址", "warn");
  say("读取中…");
  const mine = epoch;
  try {
    await refreshList();
    $("keyForm").hidden = true;
    say("准备好了");
  } catch (cause) {
    if (mine === epoch && !(cause instanceof Stale)) say(cause.message, "error");
  }
}
enter(fromAddress());
