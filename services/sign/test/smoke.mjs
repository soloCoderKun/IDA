// 对跑起来的服务走一遍真实流程，并验证两家公司互相看不到。用合成数据，结束后停用测试租户。
// BASE=http://localhost:8799 ADMIN_TOKEN=… npm run smoke
// 有 Cloudflare Access 时另给 ACCESS_JWT（浏览器登录后取得，不要写进文件或仓库）。
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { PDFDocument } from "pdf-lib";

const { BASE, ADMIN_TOKEN, ACCESS_JWT } = process.env;
assert.ok(BASE && ADMIN_TOKEN, "需要 BASE 和 ADMIN_TOKEN");
const access = ACCESS_JWT ? `CF_Authorization=${ACCESS_JWT}` : "";
const http = (path, { method = "GET", auth, body, type, cookie, actor } = {}) =>
  fetch(BASE + path, {
    method,
    redirect: "manual",
    headers: {
      ...(auth ? { Authorization: auth } : {}),
      ...(actor ? { "X-Actor-Id": "smoke", "X-Actor-Name": encodeURIComponent("スモーク") } : {}),
      ...(body === undefined ? {} : { "Content-Type": type ?? "application/json" }),
      ...(access || cookie ? { Cookie: [access, cookie].filter(Boolean).join("; ") } : {}),
    },
    body: body === undefined || type ? body : JSON.stringify(body),
  });
const ok = async (r, status = 200) => {
  assert.equal(r.status, status, `${r.url} ${r.status} ${status === r.status ? "" : await r.text()}`);
  return r.json();
};
const step = (name) => console.log("✓", name);
const stamp = Date.now().toString(36);
const tenants = [];
let cleaned = true;
const admin = (path, method, body) => http(`/admin${path}`, { method, auth: `Bearer ${ADMIN_TOKEN}`, body });
async function tenant(n) {
  const id = `smoke-${stamp}-${n}`;
  const made = await ok(await admin("/tenants", "POST", { id, name: `スモーク${n}` }), 201);
  tenants.push(id);
  return (path, method = "GET", body, type) =>
    http(`/v1${path}`, { method, body, type, auth: `Bearer ${made.apiKey}`, actor: true });
}
async function pdf(pages, size = 0) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([595, 842]).drawText(`smoke ${i + 1}`, { x: 60, y: 760 });
  // 用不可压缩的内容撑到接近上限，测大文件的内存。
  if (size) {
    const noise = new Uint8Array(size);
    for (let i = 0; i < size; i += 65536) crypto.getRandomValues(noise.subarray(i, Math.min(i + 65536, size)));
    doc.context.register(doc.context.stream(noise));
  }
  return new Uint8Array(await doc.save());
}
try {
  const ready = await (await http("/health/ready")).json();
  assert.equal(ready.ready, true, JSON.stringify(ready));
  step("健康检查");
  assert.equal((await http("/v1/contracts")).status, 401);
  assert.equal((await http("/admin/tenants", { method: "POST", body: {} })).status, 401);
  step("没有密钥进不去");

  const a = await tenant("a");
  const b = await tenant("b");
  const { id } = await ok(await a("/contracts", "POST", { title: "スモーク契約", externalRef: "smoke" }), 201);
  const upload = async (name, kind, bytes) =>
    (await ok(await a(`/contracts/${id}/documents?name=${name}&kind=${kind}`, "POST", bytes, "application/pdf"), 201)).documentId;
  const one = await upload("one.pdf", "sign", await pdf(2));
  const two = await upload("two.pdf", "sign", await pdf(1, 9 * 1024 * 1024));
  await upload("plan.pdf", "attachment", await pdf(1));
  step("上传两份要签的（一份 9 MB）和一份附件");
  const { recipients } = await ok(
    await a(`/contracts/${id}/recipients`, "PUT", {
      recipients: ["甲", "乙"].map((name) => ({ role: "signer", name })),
    }),
  );
  const fields = [one, two].flatMap((documentId) =>
    recipients.map((r, i) => ({ documentId, recipientId: r.id, page: 1, x: 0.1 + i * 0.4, y: 0.8, width: 0.3, height: 0.08 })),
  );
  const missing = await a(`/contracts/${id}/send`, "POST", {});
  assert.equal((await missing.json()).error.code, "signer_without_field");
  await ok(await a(`/contracts/${id}/fields`, "PUT", { fields }));
  const sent = await ok(await a(`/contracts/${id}/send`, "POST", {}));
  assert.equal(sent.passcodes.length, 2);
  step("缺签名框拦下；放好后发起，拿到口令");

  for (const path of ["", "/audit", "/links", `/documents/${one}/source.pdf`, `/documents/${one}/final.pdf`])
    assert.equal((await b(`/contracts/${id}${path}`)).status, 404, path);
  assert.deepEqual((await (await b("/contracts")).json()).contracts, []);
  assert.deepEqual((await (await b("/events")).json()).events, []);
  step("另一家公司什么都看不到");

  const ink = { aspect: 3, strokes: [[[0.1, 0.5], [0.4, 0.2], [0.6, 0.8], [0.9, 0.4]]] };
  for (const [i, link] of sent.links.entries()) {
    const auth = `Signing ${link.url.split("#")[1]}`;
    const call = (path, body, cookie) =>
      http(`/sign-api${path}`, { method: body === undefined ? "GET" : "POST", auth, body, cookie });
    assert.equal((await call("/open", {})).status, 403);
    assert.equal((await call("/passcode", { passcode: "00000000" === sent.passcodes[i].passcode ? "1".repeat(8) : "00000000" })).status, 403);
    const entered = await call("/passcode", { passcode: sent.passcodes[i].passcode });
    await ok(entered);
    const cookie = entered.headers.getSetCookie().find((c) => c.startsWith("sf_")).split(";")[0];
    const info = await ok(await call("/open", {}, cookie));
    for (const d of info.documents.filter((x) => x.fields.length)) {
      const bytes = await (await call(`/documents/${d.id}`, undefined, cookie)).arrayBuffer();
      assert.equal(createHash("sha256").update(Buffer.from(bytes)).digest("hex"), d.sha256);
      const t = Date.now();
      await ok(await call("/sign", { consent: true, consentVersion: info.consent.version, documentId: d.id, documentSha256: d.sha256, ink }, cookie));
      console.log(`  ${link.name} ${d.name} ${Date.now() - t}ms`);
    }
  }
  const done = await ok(await a(`/contracts/${id}`));
  assert.equal(done.status, "concluded");
  for (const d of done.documents.filter((x) => x.kind === "sign")) {
    const bytes = await (await a(`/contracts/${id}/documents/${d.id}/final.pdf`)).arrayBuffer();
    assert.equal(createHash("sha256").update(Buffer.from(bytes)).digest("hex"), d.finalSha256);
    await PDFDocument.load(bytes);
  }
  assert.equal((await ok(await a(`/contracts/${id}/audit`))).intact, true);
  assert.equal((await a(`/contracts/${id}`, "DELETE")).status, 409);
  step("口令 → 签署 → 自动缔结；成品哈希一致、记录完整、不能删");
} finally {
  // 清理也是结果的一部分：逐个停用，一个失败不影响其余，最后报出没停用的。
  const left = [];
  for (const id of tenants) {
    const reason = await admin(`/tenants/${id}`, "PATCH", { status: "suspended" })
      .then((r) => (r.status === 200 ? null : `HTTP ${r.status}`))
      .catch((cause) => cause.message);
    if (reason) left.push(`${id}（${reason}）`);
  }
  if (left.length) {
    console.error("测试租户没有停用，请手工处理：\n" + left.join("\n"));
    process.exitCode = 1;
    cleaned = false;
  }
}
if (cleaned) console.log("全部通过，测试租户已停用");
