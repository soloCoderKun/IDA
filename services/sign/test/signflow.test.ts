import { runDurableObjectAlarm, runInDurableObject, SELF } from "cloudflare:test";
import { PDFDocument, PDFName, PDFString } from "pdf-lib";
import { beforeAll, describe, expect, it } from "vitest";
import { sha256 } from "../src/core";
import { toPdfPoint } from "../src/pdf";
import { ADMIN, INK, admin, code, draft, env, makePdf, prepareDirectory, send, signAll, signing, tenant } from "./helpers";

beforeAll(prepareDirectory);
const store = (id: string) => env.TENANTS.getByName(id);

describe("CONTRACT-01 状态与签署人进度", () => {
  it("全员签完自动缔结；未全员签完不缔结", async () => {
    const t = await tenant();
    const d = await draft(t);
    const [a, b] = await send(t, d.id);
    expect((await t.ok(`/contracts/${d.id}`)).recipients.map((r: any) => r.status)).toEqual(["unopened", "unopened"]);
    await signing(a, "/open", "POST", {});
    expect((await t.ok(`/contracts/${d.id}`)).recipients[0].status).toBe("viewed");
    expect(await signAll(a)).toEqual({ status: "signed", contractStatus: "awaiting_signature" });
    expect(await signAll(b)).toEqual({ status: "signed", contractStatus: "concluded" });
    const done = await t.ok(`/contracts/${d.id}`);
    expect(done.status).toBe("concluded");
    expect(done.documents[0].finalSha256).toMatch(/^[0-9a-f]{64}$/);
  });
  it("缔结、取消都是终态", async () => {
    const t = await tenant();
    const d = await draft(t);
    for (const token of await send(t, d.id)) await signAll(token);
    expect(await code(await t.call(`/contracts/${d.id}/cancel`, "POST", { reason: "x" }))).toEqual([409, "already_final"]);
    const c = await draft(t);
    await t.ok(`/contracts/${c.id}/cancel`, "POST", { reason: "x" });
    expect(await code(await t.call(`/contracts/${c.id}/send`, "POST", {}))).toEqual([409, "not_draft"]);
  });
  it("没打开过不能签；同一份不能签两次", async () => {
    const t = await tenant();
    const d = await draft(t);
    const [a] = await send(t, d.id);
    const sha = (await t.ok(`/contracts/${d.id}`)).documents[0].sha256;
    const body = { consent: true, consentVersion: "2026-11-29", documentId: d.documentIds[0], documentSha256: sha, ink: INK };
    expect(await code(await signing(a, "/sign", "POST", body))).toEqual([409, "open_first"]);
    await signAll(a);
    expect(await code(await signing(a, "/sign", "POST", body))).toEqual([409, "already_signed"]);
  });
  it("数据库兜底：绕过代码也改不回去", async () => {
    const t = await tenant();
    const d = await draft(t);
    for (const token of await send(t, d.id)) await signAll(token);
    await runInDurableObject(store(t.id), (_, state) => {
      const run = (sql: string) => () => state.storage.sql.exec(sql);
      expect(run("UPDATE contracts SET status='draft'")).toThrow();
      expect(run("UPDATE contracts SET title='x'")).toThrow();
      expect(run("DELETE FROM contracts")).toThrow();
      expect(run("UPDATE recipients SET status='viewed'")).toThrow();
      expect(run("UPDATE documents SET final_key='x'")).toThrow();
      expect(run("UPDATE events SET detail='{}'")).toThrow();
      expect(run("DELETE FROM events")).toThrow();
      expect(run("DELETE FROM signatures")).toThrow();
      expect(run("UPDATE signatures SET ink='{}'")).toThrow();
    });
  });
});

describe("CONTRACT-02 可修改的范围", () => {
  it("草稿能改填写项，正文不在可改字段里", async () => {
    const t = await tenant();
    const d = await draft(t);
    expect((await t.ok(`/contracts/${d.id}`, "PATCH", { metadata: { amount: "¥185,000", contractDate: "2026-12-01" } })).metadata.amount).toBe("¥185,000");
    expect((await t.call(`/contracts/${d.id}`, "PATCH", { body: "条文" })).status).toBe(422);
  });
  it("发起后全部锁定", async () => {
    const t = await tenant();
    const d = await draft(t);
    await send(t, d.id);
    for (const [path, method, body] of [
      ["", "PATCH", { metadata: { amount: "1" } }],
      ["/fields", "PUT", { fields: [] }],
      ["/recipients", "PUT", { recipients: [] }],
      ["/documents?name=x", "POST", await makePdf()],
      [`/documents/${d.documentIds[0]}`, "DELETE", undefined],
    ] as const)
      expect(await code(await t.call(`/contracts/${d.id}${path}`, method, body))).toEqual([409, "not_draft"]);
  });
});

describe("CONTRACT-03 签署链接", () => {
  it("每人一条；token 只在 # 后面；不入库", async () => {
    const t = await tenant();
    const d = await draft(t, 1, { viewer: true });
    const out = await t.ok(`/contracts/${d.id}/send`, "POST", {});
    const urls = out.links.map((l: any) => l.url as string);
    expect(new Set(urls).size).toBe(3);
    for (const u of urls) {
      expect(u.startsWith("https://sign.test/sign/#")).toBe(true);
      const mac = u.split(".").at(-1)!;
      await runInDurableObject(store(t.id), (_, state) => {
        for (const table of ["recipients", "events", "outbox"])
          expect(JSON.stringify(state.storage.sql.exec(`SELECT * FROM ${table}`).toArray())).not.toContain(mac);
      });
    }
  });
  it("重新生成后旧链接失效，新链接可用", async () => {
    const t = await tenant();
    const d = await draft(t);
    const [old] = await send(t, d.id);
    const { url } = await t.ok(`/contracts/${d.id}/recipients/${d.recipients[0].id}/link`, "POST", {});
    expect(await code(await signing(old, "/open", "POST", {}))).toEqual([404, "link_invalid"]);
    expect((await signing(url.split("#")[1], "/open", "POST", {})).status).toBe(200);
  });
  it("只看到这一份：别人的文件、邮箱、姓名都拿不到", async () => {
    const t = await tenant();
    const d = await draft(t);
    const other = await draft(t);
    const [a] = await send(t, d.id);
    await send(t, other.id);
    const text = await (await signing(a, "/open", "POST", {})).text();
    expect(text).not.toContain("example.test");
    expect(text).not.toContain("鈴木");
    expect(text).not.toContain("case-1");
    expect((await signing(a, `/documents/${other.documentIds[0]}`)).status).toBe(404);
  });
  it("不勾选同意、空白签名、文件对不上都不能签", async () => {
    const t = await tenant();
    const d = await draft(t);
    const [a] = await send(t, d.id);
    const info = (await (await signing(a, "/open", "POST", {})).json()) as any;
    const good = { consent: true, consentVersion: info.consent.version, documentId: info.documents[0].id, documentSha256: info.documents[0].sha256, ink: INK };
    expect((await signing(a, "/sign", "POST", { ...good, consent: false })).status).toBe(422);
    expect(await code(await signing(a, "/sign", "POST", { ...good, consentVersion: "old" }))).toEqual([422, "consent_required"]);
    expect(await code(await signing(a, "/sign", "POST", { ...good, ink: { aspect: 3, strokes: [[[0.5, 0.5]]] } }))).toEqual([422, "signature_blank"]);
    expect(await code(await signing(a, "/sign", "POST", { ...good, documentSha256: "0".repeat(64) }))).toEqual([409, "document_changed"]);
  });
  it("取消后不能签也看不到文件；缔结后能看不能签", async () => {
    const t = await tenant();
    const d = await draft(t);
    const [a] = await send(t, d.id);
    const info = (await (await signing(a, "/open", "POST", {})).json()) as any;
    await t.ok(`/contracts/${d.id}/cancel`, "POST", { reason: "金額の誤り" });
    const body = { consent: true, consentVersion: info.consent.version, documentId: info.documents[0].id, documentSha256: info.documents[0].sha256, ink: INK };
    expect(await code(await signing(a, "/sign", "POST", body))).toEqual([409, "not_signable"]);
    expect(await code(await signing(a, `/documents/${d.documentIds[0]}`))).toEqual([409, "cancelled"]);
    const gone = (await (await signing(a, "/open", "POST", {})).json()) as any;
    expect(gone.documents).toEqual([]);

    const e = await draft(t);
    const tokens = await send(t, e.id);
    for (const token of tokens) await signAll(token);
    expect((await signing(tokens[0], `/documents/${e.documentIds[0]}`)).status).toBe(200);
  });
  it("只读共享人不能签", async () => {
    const t = await tenant();
    const d = await draft(t, 1, { viewer: true });
    const tokens = await send(t, d.id);
    const info = (await (await signing(tokens[2], "/open", "POST", {})).json()) as any;
    const r = await signing(tokens[2], "/sign", "POST", { consent: true, consentVersion: info.consent.version, documentId: info.documents[0].id, documentSha256: info.documents[0].sha256, ink: INK });
    expect(await code(r)).toEqual([403, "viewer_cannot_sign"]);
  });
  it("乱写的 token 一律同样的结果", async () => {
    for (const token of ["", "a.b.c", `${"x".repeat(16)}.${"y".repeat(22)}.${"z".repeat(43)}`])
      expect(await code(await signing(token, "/open", "POST", {}))).toEqual([404, "link_invalid"]);
  });
});

describe("CONTRACT-04 发起", () => {
  it("缺签名框时点名；没有签署人、没有文件不能发起", async () => {
    const t = await tenant();
    const d = await draft(t);
    const c = await t.ok(`/contracts/${d.id}`);
    await t.ok(`/contracts/${d.id}/fields`, "PUT", { fields: c.fields.filter((f: any) => f.recipientId === d.recipients[0].id) });
    const r = await t.call(`/contracts/${d.id}/send`, "POST", {});
    const body = (await r.json()) as any;
    expect([r.status, body.error.code, body.error.detail.recipients[0].name]).toEqual([422, "signer_without_field", "鈴木"]);
    const { id } = await t.ok("/contracts", "POST", { title: "空" });
    expect(await code(await t.call(`/contracts/${id}/send`, "POST", {}))).toEqual([422, "no_document_to_sign"]);
  });
  it("草稿没有链接", async () => {
    const t = await tenant();
    const d = await draft(t);
    expect(await code(await t.call(`/contracts/${d.id}/links`))).toEqual([409, "not_sent"]);
  });
  it("默认只给链接、不发邮件；指定 email 才发，文案固定", async () => {
    const t = await tenant();
    const d = await draft(t);
    await send(t, d.id);
    expect((await t.ok("/dev/mail")).mail).toEqual([]);
    const e = await draft(t);
    await send(t, e.id, "email");
    await runDurableObjectAlarm(store(t.id));
    const { mail } = await t.ok("/dev/mail");
    expect(mail.map((m: any) => m.to).sort()).toEqual(["suzuki@example.test", "wang@example.test"]);
    expect(mail[0].subject).toBe("【電子署名のお願い】業務委託契約書");
    expect((await t.ok(`/contracts/${e.id}`)).recipients[0].inviteMail).toBe("local_only");
  });
  it("要发邮件却没邮箱：点名，不发起", async () => {
    const t = await tenant();
    const d = await draft(t, 1, { emails: false });
    expect(await code(await t.call(`/contracts/${d.id}/send`, "POST", { delivery: "email" }))).toEqual([422, "recipient_without_email"]);
    expect((await t.ok(`/contracts/${d.id}`)).status).toBe("draft");
  });
  it("标题不能塞换行（防邮件头注入）", async () => {
    const t = await tenant();
    expect((await t.call("/contracts", "POST", { title: "a\r\nBcc: x@example.test" })).status).toBe(422);
  });
  it("取消后还没发出的邮件不再发", async () => {
    const t = await tenant();
    const d = await draft(t);
    await send(t, d.id, "email");
    // 让邮件停在「还没发」的状态（本地的 alarm 可能已经抢先发了）。
    await runInDurableObject(store(t.id), (_, state) => {
      state.storage.sql.exec("UPDATE outbox SET status='queued',next_at=? WHERE kind='invite'", Date.now() + 3600_000);
    });
    await t.ok(`/contracts/${d.id}/cancel`, "POST", { reason: "x" });
    await runDurableObjectAlarm(store(t.id));
    expect((await t.ok("/dev/mail")).mail.every((m: any) => m.status === "dropped")).toBe(true);
  });
});

describe("CONTRACT-03／04 邮件与链接版本", () => {
  /** 让邀请停在排队（等待重试）的状态。 */
  const holdInvites = (id: string) =>
    runInDurableObject(store(id), (_, state) => {
      state.storage.sql.exec("UPDATE outbox SET status='queued',next_at=? WHERE kind='invite'", Date.now() + 3600_000);
    });
  const releaseAll = async (id: string) => {
    await runInDurableObject(store(id), (_, state) => {
      state.storage.sql.exec("UPDATE outbox SET next_at=0 WHERE status='queued'");
    });
    await runDurableObjectAlarm(store(id));
  };
  it("邀请还在排队时改成只复制：新链接不会出现在任何外发邮件里", async () => {
    const t = await tenant();
    const d = await draft(t);
    await send(t, d.id, "email");
    await holdInvites(t.id);
    const { url } = await t.ok(`/contracts/${d.id}/recipients/${d.recipients[0].id}/link`, "POST", {});
    await releaseAll(t.id);
    const { mail } = await t.ok("/dev/mail");
    expect(JSON.stringify(mail)).not.toContain(url);
    expect(mail.find((m: any) => m.to === "wang@example.test").status).toBe("dropped");
    expect(mail.find((m: any) => m.to === "suzuki@example.test").status).toBe("local_only");
  });
  it("任务已被取出、链接随后才换：寄出前按版本再挡一次", async () => {
    const t = await tenant();
    const d = await draft(t);
    await send(t, d.id, "email");
    const { url } = await t.ok(`/contracts/${d.id}/recipients/${d.recipients[0].id}/link`, "POST", {});
    // 模拟旧任务没被作废、仍在重试
    await runInDurableObject(store(t.id), (_, state) => {
      state.storage.sql.exec("UPDATE outbox SET status='queued' WHERE kind='invite'");
    });
    await releaseAll(t.id);
    const { mail } = await t.ok("/dev/mail");
    expect(mail.find((m: any) => m.to === "wang@example.test").status).toBe("dropped");
    expect(JSON.stringify(mail)).not.toContain(url);
  });
  it("只换版本不换投递方式：旧邀请也不会带着新链接寄出", async () => {
    const t = await tenant();
    const d = await draft(t);
    await send(t, d.id, "email");
    await t.ok(`/contracts/${d.id}/recipients/${d.recipients[0].id}/link`, "POST", { delivery: "email" });
    await runInDurableObject(store(t.id), (_, state) => {
      state.storage.sql.exec("UPDATE outbox SET status='queued' WHERE kind='invite'");
    });
    await releaseAll(t.id);
    const wang = (await t.ok("/dev/mail")).mail.filter((m: any) => m.to === "wang@example.test");
    expect(wang.map((m: any) => m.status).sort()).toEqual(["dropped", "local_only"]);
  });
  it("改成只复制的人，缔结通知也不寄（通知里带链接）", async () => {
    const t = await tenant();
    const d = await draft(t);
    const [, b] = await send(t, d.id, "email");
    const { url } = await t.ok(`/contracts/${d.id}/recipients/${d.recipients[0].id}/link`, "POST", {});
    await signAll(url.split("#")[1]);
    await signAll(b);
    await releaseAll(t.id);
    const { mail } = await t.ok("/dev/mail");
    const done = mail.filter((m: any) => m.subject.startsWith("【締結完了】"));
    expect(done.map((m: any) => m.to)).toEqual(["suzuki@example.test"]);
    expect(JSON.stringify(mail)).not.toContain(url);
  });
});

describe("CONTRACT-03 看 A 签 B 服务端也拒绝", () => {
  it("提交 B 的编号、A 的哈希", async () => {
    const t = await tenant();
    const d = await draft(t, 2);
    const [a] = await send(t, d.id);
    const info = (await (await signing(a, "/open", "POST", {})).json()) as any;
    const r = await signing(a, "/sign", "POST", { consent: true, consentVersion: info.consent.version, documentId: info.documents[1].id, documentSha256: info.documents[0].sha256, ink: INK });
    expect(await code(r)).toEqual([409, "document_changed"]);
  });
});

describe("CONTRACT-05 取消与删除", () => {
  it("取消必须写理由，记录保留", async () => {
    const t = await tenant();
    const d = await draft(t);
    await send(t, d.id);
    expect((await t.call(`/contracts/${d.id}/cancel`, "POST", { reason: " " })).status).toBe(422);
    const c = await t.ok(`/contracts/${d.id}/cancel`, "POST", { reason: "金額の誤り" });
    expect([c.status, c.cancelReason, c.cancelledBy]).toEqual(["cancelled", "金額の誤り", "鈴木"]);
    expect((await t.ok("/contracts")).contracts.some((x: any) => x.id === d.id)).toBe(true);
  });
  it("只有草稿能删", async () => {
    const t = await tenant();
    const d = await draft(t);
    const c = await draft(t);
    await send(t, d.id);
    await t.ok(`/contracts/${c.id}/cancel`, "POST", { reason: "x" });
    for (const id of [d.id, c.id])
      expect(await code(await t.call(`/contracts/${id}`, "DELETE"))).toEqual([409, "not_draft"]);
    const e = await draft(t);
    expect((await t.call(`/contracts/${e.id}`, "DELETE")).status).toBe(200);
    expect((await t.call(`/contracts/${e.id}`)).status).toBe(404);
    expect((await env.FILES.list({ prefix: `work/t/${t.id}/${e.id}/` })).objects).toEqual([]);
  });
});

describe("CONTRACT-06 留存与签署记录", () => {
  it("记录齐全、可验证，成品可下载且哈希一致", async () => {
    const t = await tenant();
    const d = await draft(t);
    const tokens = await send(t, d.id);
    await t.ok(`/contracts/${d.id}/recipients/${d.recipients[0].id}/link`, "POST", {});
    const links = (await t.ok(`/contracts/${d.id}/links`)).links;
    await signAll(links[0].url.split("#")[1]);
    await signAll(tokens[1]);
    const log = await t.ok(`/contracts/${d.id}/audit`);
    expect(log.intact).toBe(true);
    const types = log.events.map((e: any) => e.type);
    for (const type of ["contract.created", "contract.sent", "link.regenerated", "recipient.opened", "document.signed", "recipient.signed", "contract.concluded"])
      expect(types).toContain(type);
    expect(log.events.find((e: any) => e.type === "contract.sent")).toMatchObject({ actorId: "user-1", actorName: "鈴木" });
    expect(log.events.find((e: any) => e.type === "document.signed").detail).toContain("203.0.113.");
    const r = await t.call(`/contracts/${d.id}/documents/${d.documentIds[0]}/final.pdf`);
    const bytes = await r.arrayBuffer();
    expect(sha256(bytes)).toBe((await t.ok(`/contracts/${d.id}`)).documents[0].finalSha256);
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(2);
    expect((await (await t.call(`/contracts/${d.id}/audit.html`)).text())).toContain("署名記録");
  });
  it("没有操作人就不能写", async () => {
    const t = await tenant();
    expect(await code(await t.call("/contracts", "POST", { title: "x" }, { "X-Actor-Id": "" }))).toEqual([400, "actor_required"]);
  });
  it("存储里的文件被换过：不给看、不能签", async () => {
    const t = await tenant();
    const d = await draft(t);
    const [a] = await send(t, d.id);
    const { objects } = await env.FILES.list({ prefix: `sealed/t/${t.id}/${d.id}/` });
    await env.FILES.put(objects[0].key, await makePdf({ text: "tampered" }));
    expect(await code(await signing(a, `/documents/${d.documentIds[0]}`))).toEqual([409, "document_changed"]);
    await expect(signAll(a)).rejects.toThrow("document_changed");
  });
  it("生成成品失败时签名不丢，恢复后自动缔结", async () => {
    const t = await tenant();
    const d = await draft(t, 2);
    const [a, b] = await send(t, d.id);
    await signAll(a);
    const info = (await (await signing(b, "/open", "POST", {})).json()) as any;
    const put = (x: any) => ({ consent: true, consentVersion: info.consent.version, documentId: x.id, documentSha256: x.sha256, ink: INK });
    await signing(b, "/sign", "POST", put(info.documents[0]));
    const key = (await env.FILES.list({ prefix: `sealed/t/${t.id}/${d.id}/${d.documentIds[0]}` })).objects[0].key;
    const saved = await (await env.FILES.get(key))!.arrayBuffer();
    await env.FILES.delete(key);
    const last = (await (await signing(b, "/sign", "POST", put(info.documents[1]))).json()) as any;
    expect(last).toEqual({ status: "signed", contractStatus: "awaiting_signature" });
    expect(await code(await t.call(`/contracts/${d.id}/cancel`, "POST", { reason: "x" }))).toEqual([409, "all_signed"]);
    await env.FILES.put(key, saved);
    await runDurableObjectAlarm(store(t.id));
    expect((await t.ok(`/contracts/${d.id}`)).status).toBe("concluded");
  });
});

describe("多份文件与附件（Issue #59 A2）", () => {
  it("一条链接逐份签；全部签完才缔结；附件只读、一起封存", async () => {
    const t = await tenant();
    const d = await draft(t, 2);
    const att = (await t.ok(`/contracts/${d.id}/documents?name=図面&kind=attachment`, "POST", await makePdf())).documentId;
    const [a, b] = await send(t, d.id);
    const info = (await (await signing(a, "/open", "POST", {})).json()) as any;
    expect(info.documents.map((x: any) => [x.kind, x.fields.length])).toEqual([["sign", 1], ["sign", 1], ["attachment", 0]]);
    const put = (x: any) => ({ consent: true, consentVersion: info.consent.version, documentId: x.id, documentSha256: x.sha256, ink: INK });
    expect(await (await signing(a, "/sign", "POST", put(info.documents[0]))).json()).toEqual({ status: "viewed", contractStatus: "awaiting_signature" });
    expect(await code(await signing(a, "/sign", "POST", put(info.documents[2])))).toEqual([403, "no_field_on_document"]);
    await signing(a, "/sign", "POST", put(info.documents[1]));
    await signAll(b);
    const c = await t.ok(`/contracts/${d.id}`);
    expect(c.status).toBe("concluded");
    expect(c.documents.map((x: any) => !!x.finalSha256)).toEqual([true, true, false]);
    const sent = (await t.ok(`/contracts/${d.id}/audit`)).events.find((e: any) => e.type === "contract.sent");
    expect(sent.detail).toContain(att);
    expect((await signing(a, `/documents/${att}`)).status).toBe(200);
  });
  it("附件不能放签名框；要签的文件没有签名框不能发起", async () => {
    const t = await tenant();
    const d = await draft(t);
    const att = (await t.ok(`/contracts/${d.id}/documents?name=a&kind=attachment`, "POST", await makePdf())).documentId;
    const field = { documentId: att, recipientId: d.recipients[0].id, page: 1, x: 0.1, y: 0.1, width: 0.2, height: 0.1 };
    expect(await code(await t.call(`/contracts/${d.id}/fields`, "PUT", { fields: [field] }))).toEqual([422, "attachment_has_no_fields"]);
    await t.ok(`/contracts/${d.id}/documents?name=b`, "POST", await makePdf());
    expect(await code(await t.call(`/contracts/${d.id}/send`, "POST", {}))).toEqual([422, "document_without_field"]);
  });
});

describe("CONTRACT-07 服务只发事件", () => {
  it("事件只有编号和状态，不含姓名、邮箱", async () => {
    const t = await tenant();
    const d = await draft(t);
    for (const token of await send(t, d.id)) await signAll(token);
    const { events } = await t.ok("/events");
    expect(events.map((e: any) => e.type)).toContain("contract.concluded");
    expect(events[0]).toMatchObject({ contractId: d.id, externalRef: "case-1" });
    const text = JSON.stringify(events);
    for (const secret of ["王様", "example.test", "203.0.113."]) expect(text).not.toContain(secret);
    const after = events.at(-1).id;
    expect((await t.ok(`/events?after=${after}`)).events).toEqual([]);
  });
  it("webhook 地址只收 https，且不许带账号密码", async () => {
    for (const url of ["http://example.test/x", "https://u:p@example.test/x", "ftp://example.test"])
      expect((await admin("/tenants", "POST", { id: `w${Math.random()}`.replace(".", ""), name: "x", webhookUrl: url })).status).toBe(422);
  });
});

describe("CONTRACT-08 租户隔离", () => {
  it("B 公司拿着 A 公司的编号，什么都拿不到，和不存在一样", async () => {
    const a = await tenant();
    const b = await tenant();
    const d = await draft(a);
    const [token] = await send(a, d.id);
    const doc = d.documentIds[0];
    const missing = crypto.randomUUID();
    for (const [path, method, body] of [
      ["", "GET", undefined],
      ["", "PATCH", { title: "x" }],
      ["", "DELETE", undefined],
      ["/audit", "GET", undefined],
      ["/audit.html", "GET", undefined],
      ["/links", "GET", undefined],
      [`/documents/${doc}/source.pdf`, "GET", undefined],
      [`/documents/${doc}/final.pdf`, "GET", undefined],
      ["/recipients", "PUT", { recipients: [] }],
      ["/fields", "PUT", { fields: [] }],
      ["/send", "POST", {}],
      ["/cancel", "POST", { reason: "x" }],
      [`/recipients/${d.recipients[0].id}/link`, "POST", {}],
      ["/documents?name=x", "POST", await makePdf()],
    ] as const) {
      const cross = await code(await b.call(`/contracts/${d.id}${path}`, method, body));
      expect([path, ...cross]).toEqual([path, 404, "not_found"]);
      expect(await code(await b.call(`/contracts/${missing}${path}`, method, body))).toEqual(cross);
    }
    expect((await b.ok("/contracts")).contracts).toEqual([]);
    expect((await b.ok("/events")).events).toEqual([]);
    // 把 A 的签署 token 换上 B 的路由也不通
    const bd = await draft(b);
    const [bToken] = await send(b, bd.id);
    const mixed = [bToken.split(".")[0], ...token.split(".").slice(1)].join(".");
    expect(await code(await signing(mixed, "/open", "POST", {}))).toEqual([404, "link_invalid"]);
  });
  it("新公司列表为空，没有内置模板", async () => {
    expect((await (await tenant()).ok("/contracts")).contracts).toEqual([]);
  });
  it("密钥吊销、租户停用后立即失效（链接也失效）", async () => {
    const t = await tenant();
    const d = await draft(t);
    const [token] = await send(t, d.id);
    await admin(`/tenants/${t.id}`, "PATCH", { status: "suspended" });
    expect((await t.call("/contracts")).status).toBe(401);
    expect((await signing(token, "/open", "POST", {})).status).toBe(404);
    await admin(`/tenants/${t.id}`, "PATCH", { status: "active" });
    await admin(`/tenants/${t.id}/keys/${t.keyId}`, "DELETE");
    expect((await t.call("/contracts")).status).toBe(401);
    expect((await signing(token, "/open", "POST", {})).status).toBe(200);
  });
  it("实例只认自己的租户", async () => {
    const a = await tenant();
    await draft(a);
    const reply = await store(a.id).list("someone-else", null, 10, null);
    expect(reply).toMatchObject({ ok: false, status: 404 });
  });
  it("没有密钥、密钥不对都进不去；管理接口要管理令牌", async () => {
    expect((await SELF.fetch("https://sign.test/v1/contracts")).status).toBe(401);
    expect((await SELF.fetch("https://sign.test/v1/contracts", { headers: { Authorization: `Bearer ${ADMIN}` } })).status).toBe(401);
    expect((await SELF.fetch("https://sign.test/admin/tenants", { method: "POST", body: "{}" })).status).toBe(401);
  });
  it("测试台默认关闭", async () => {
    expect((await SELF.fetch("https://sign.test/console/")).status).toBe(404);
  });
});

describe("PDF 检查", () => {
  const upload = async (bytes: Uint8Array) => {
    const t = await tenant();
    const { id } = await t.ok("/contracts", "POST", { title: "x" });
    return code(await t.call(`/contracts/${id}/documents?name=x`, "POST", bytes));
  };
  it("不是 PDF、坏文件、太大", async () => {
    expect(await upload(new TextEncoder().encode("hello"))).toEqual([422, "not_a_pdf"]);
    expect(await upload(new TextEncoder().encode("%PDF-1.7\ngarbage"))).toEqual([422, "pdf_unreadable"]);
    expect(await upload(new Uint8Array(11 * 1024 * 1024))).toEqual([413, "too_large"]);
  });
  it("带脚本、附件、已签名的拒收", async () => {
    const js = await PDFDocument.create();
    js.addPage();
    js.addJavaScript("x", "app.alert(1)");
    expect(await upload(new Uint8Array(await js.save()))).toEqual([422, "pdf_has_active_content"]);
    const file = await PDFDocument.create();
    file.addPage();
    await file.attach(new Uint8Array([1, 2, 3]), "a.bin");
    expect(await upload(new Uint8Array(await file.save()))).toEqual([422, "pdf_has_active_content"]);
    const signed = await PDFDocument.create();
    signed.addPage();
    signed.context.register(
      signed.context.obj({ FT: PDFName.of("Sig"), V: signed.context.obj({ Contents: PDFString.of("x") }) }),
    );
    expect(await upload(new Uint8Array(await signed.save()))).toEqual([422, "pdf_already_signed"]);
  });
  it("旋转页的坐标换算：看到的左上角落在正确的位置", () => {
    const box = { x: 0, y: 0, width: 600, height: 800 };
    expect(toPdfPoint(box, 0, 0, 0)).toEqual([0, 800]);
    expect(toPdfPoint(box, 90, 0, 0)).toEqual([0, 0]);
    expect(toPdfPoint(box, 180, 0, 0)).toEqual([600, 0]);
    expect(toPdfPoint(box, 270, 0, 0)).toEqual([600, 800]);
    expect(toPdfPoint(box, 90, 1, 0)).toEqual([0, 800]);
    expect(toPdfPoint(box, -90, 1, 0)).toEqual([600, 0]);
  });
});

describe("CONTRACT-11 签署口令", () => {
  /** 发起（默认带口令），返回第一个签署人的 token 和口令。 */
  async function locked(t: Awaited<ReturnType<typeof tenant>>, body: Record<string, unknown> = {}) {
    const d = await draft(t, 1, { viewer: true });
    const out = await t.ok(`/contracts/${d.id}/send`, "POST", body);
    const tokens = out.links.map((l: any) => l.url.split("#")[1] as string);
    return { ...d, out, tokens, token: tokens[0], code: out.passcodes[0]?.passcode as string };
  }
  const wrong = (c: string) => c.replace(/.$/, (x) => String((Number(x) + 1) % 10));
  const enter = (token: string, passcode: string) => signing(token, "/passcode", "POST", { passcode });
  const cookieOf = (r: Response) => r.headers.get("set-cookie")!.split(";")[0];
  const events = async (t: any, id: string) => (await t.ok(`/contracts/${id}/audit`)).events;

  it("默认开启；签署人和只读共享人各有一个；只在发起时给一次", async () => {
    const t = await tenant();
    const d = await locked(t);
    expect(d.out.passcodes).toHaveLength(3);
    for (const p of d.out.passcodes) expect(p.passcode).toMatch(/^\d{8}$/);
    const again = JSON.stringify([await t.ok(`/contracts/${d.id}`), await t.ok(`/contracts/${d.id}/links`), await t.ok(`/contracts/${d.id}/audit`), await t.ok("/events")]);
    for (const p of d.out.passcodes) expect(again).not.toContain(p.passcode);
  });
  it("通过之前什么都看不到、什么都做不了，也不算打开过", async () => {
    const t = await tenant();
    const d = await locked(t);
    for (const [path, method, body] of [["/open", "POST", {}], [`/documents/${d.documentIds[0]}`, "GET", undefined], ["/sign", "POST", { consent: true, consentVersion: "2026-11-29", documentId: d.documentIds[0], documentSha256: "0".repeat(64), ink: INK }]] as const) {
      const r = await signing(d.token, path, method, body);
      const text = await r.text();
      expect([r.status, JSON.parse(text).error.code]).toEqual([403, "passcode_required"]);
      for (const secret of ["業務委託", "王様", "テスト商事", "doc1"]) expect(text).not.toContain(secret);
    }
    expect((await t.ok(`/contracts/${d.id}`)).recipients[0].status).toBe("unopened");
  });
  it("输对后能看能签；cookie 读不到、只发给签署接口", async () => {
    const t = await tenant();
    const d = await locked(t);
    const r = await enter(d.token, d.code);
    expect(r.status).toBe(200);
    for (const part of ["HttpOnly", "Secure", "SameSite=Strict", "Path=/sign-api", "Max-Age=86400"])
      expect(r.headers.get("set-cookie")).toContain(part);
    const cookie = cookieOf(r);
    const info = (await (await signing(d.token, "/open", "POST", {}, cookie)).json()) as any;
    expect(info.name).toBe("王様");
    expect((await signing(d.token, `/documents/${d.documentIds[0]}`, "GET", undefined, cookie)).status).toBe(200);
    const s = await signing(d.token, "/sign", "POST", { consent: true, consentVersion: info.consent.version, documentId: info.documents[0].id, documentSha256: info.documents[0].sha256, ink: INK }, cookie);
    expect(((await s.json()) as any).status).toBe("signed");
    expect((await events(t, d.id)).map((e: any) => e.type)).toContain("passcode.verified");
  });
  it("用过即失效；别人的通过状态不能用", async () => {
    const t = await tenant();
    const d = await locked(t);
    const cookie = cookieOf(await enter(d.token, d.code));
    expect(await code(await enter(d.token, d.code))).toEqual([403, "passcode_expired"]);
    const id = (token: string) => token.split(".")[1];
    const moved = cookie.replace(id(d.token), id(d.tokens[1]));
    expect(await code(await signing(d.tokens[1], "/open", "POST", {}, moved))).toEqual([403, "passcode_required"]);
  });
  it("连续错 5 次锁定，锁定后输对也不行；重新生成后解除", async () => {
    const t = await tenant();
    const d = await locked(t);
    for (let i = 0; i < 4; i++) expect(await code(await enter(d.token, wrong(d.code)))).toEqual([403, "passcode_wrong"]);
    expect(await code(await enter(d.token, wrong(d.code)))).toEqual([423, "passcode_locked"]);
    expect(await code(await enter(d.token, d.code))).toEqual([423, "passcode_locked"]);
    expect((await t.ok(`/contracts/${d.id}`)).recipients[0].passcode).toBe("locked");
    const types = (await events(t, d.id)).map((e: any) => e.type);
    expect(types.filter((x: string) => x === "passcode.failed")).toHaveLength(5);
    expect(types).toContain("passcode.locked");
    const { passcode } = await t.ok(`/contracts/${d.id}/recipients/${d.recipients[0].id}/passcode`, "POST", {});
    expect((await enter(d.token, passcode)).status).toBe(200);
  });
  it("同时猜很多次也只给 5 次机会", async () => {
    const t = await tenant();
    const d = await locked(t);
    const results = await Promise.all(Array.from({ length: 20 }, () => enter(d.token, wrong(d.code)).then(code)));
    expect(results.filter(([, c]) => c === "passcode_wrong")).toHaveLength(4);
    expect(await code(await enter(d.token, d.code))).toEqual([423, "passcode_locked"]);
  });
  it("重新生成口令：旧口令和旧的通过状态都作废", async () => {
    const t = await tenant();
    const d = await locked(t);
    const cookie = cookieOf(await enter(d.token, d.code));
    const { passcode } = await t.ok(`/contracts/${d.id}/recipients/${d.recipients[0].id}/passcode`, "POST", {});
    expect(await code(await signing(d.token, "/open", "POST", {}, cookie))).toEqual([403, "passcode_required"]);
    expect(await code(await enter(d.token, d.code))).toEqual([403, "passcode_wrong"]);
    expect((await enter(d.token, passcode)).status).toBe(200);
  });
  it("重新生成链接：口令一并重新生成，旧的通过状态作废", async () => {
    const t = await tenant();
    const d = await locked(t);
    const cookie = cookieOf(await enter(d.token, d.code));
    const out = await t.ok(`/contracts/${d.id}/recipients/${d.recipients[0].id}/link`, "POST", {});
    const token = out.url.split("#")[1];
    expect(out.passcode).toMatch(/^\d{8}$/);
    expect(await code(await signing(token, "/open", "POST", {}, cookie))).toEqual([403, "passcode_required"]);
    expect((await enter(token, out.passcode)).status).toBe(200);
  });
  it("72 小时没用失效；通过 24 小时后要重新给", async () => {
    const t = await tenant();
    const d = await locked(t);
    const run = (sql: string) => runInDurableObject(store(t.id), (_, state) => void state.storage.sql.exec(sql));
    const left = await runInDurableObject(store(t.id), (_, state) => (state.storage.sql.exec("SELECT MIN(expires_at) AS e FROM passcodes").one().e as number) - Date.now());
    expect(Math.round(left / 3600_000)).toBe(72);
    const cookie = cookieOf(await enter(d.token, d.code));
    await run("UPDATE passes SET expires_at=1");
    expect(await code(await signing(d.token, "/open", "POST", {}, cookie))).toEqual([403, "passcode_required"]);
    await run("UPDATE passcodes SET expires_at=1");
    expect(await code(await enter(d.tokens[1], d.out.passcodes[1].passcode))).toEqual([403, "passcode_expired"]);
  });
  it("发起时可以关闭，关闭记入签署记录；关了就不能要口令", async () => {
    const t = await tenant();
    const d = await locked(t, { passcode: false });
    expect(d.out.passcodes).toEqual([]);
    expect((await signing(d.token, "/open", "POST", {})).status).toBe(200);
    expect((await events(t, d.id)).map((e: any) => e.type)).toContain("passcode.disabled");
    expect(await code(await t.call(`/contracts/${d.id}/recipients/${d.recipients[0].id}/passcode`, "POST", {}))).toEqual([409, "passcode_not_used"]);
  });
  it("邮件里没有口令；库里没有明文", async () => {
    const t = await tenant();
    const d = await locked(t, { delivery: "email" });
    await runDurableObjectAlarm(store(t.id));
    const { mail } = await t.ok("/dev/mail");
    expect(mail.length).toBeGreaterThan(0);
    expect(mail[0].text).toContain("暗証番号");
    const dump = await runInDurableObject(store(t.id), (_, state) =>
      JSON.stringify(["passcodes", "passes", "events", "outbox", "recipients", "contracts"].map((x) => state.storage.sql.exec(`SELECT * FROM ${x}`).toArray())),
    );
    for (const p of d.out.passcodes) {
      expect(JSON.stringify(mail)).not.toContain(p.passcode);
      expect(dump).not.toContain(p.passcode);
    }
  });
  it("缔结后仍能重新给口令来看成品；取消后不能", async () => {
    const t = await tenant();
    const d = await locked(t);
    for (const i of [0, 1]) {
      const cookie = cookieOf(await enter(d.tokens[i], d.out.passcodes[i].passcode));
      const info = (await (await signing(d.tokens[i], "/open", "POST", {}, cookie)).json()) as any;
      await signing(d.tokens[i], "/sign", "POST", { consent: true, consentVersion: info.consent.version, documentId: info.documents[0].id, documentSha256: info.documents[0].sha256, ink: INK }, cookie);
    }
    expect((await t.ok(`/contracts/${d.id}`)).status).toBe("concluded");
    const { passcode } = await t.ok(`/contracts/${d.id}/recipients/${d.recipients[0].id}/passcode`, "POST", {});
    const cookie = cookieOf(await enter(d.token, passcode));
    expect((await signing(d.token, `/documents/${d.documentIds[0]}`, "GET", undefined, cookie)).status).toBe(200);
    expect((await t.ok(`/contracts/${d.id}/audit`)).intact).toBe(true);
    const e = await locked(t);
    await t.ok(`/contracts/${e.id}/cancel`, "POST", { reason: "x" });
    expect(await code(await t.call(`/contracts/${e.id}/recipients/${e.recipients[0].id}/passcode`, "POST", {}))).toEqual([409, "not_awaiting"]);
  });
  it("别的租户不能重新给口令", async () => {
    const t = await tenant();
    const d = await locked(t);
    const other = await tenant();
    expect(await code(await other.call(`/contracts/${d.id}/recipients/${d.recipients[0].id}/passcode`, "POST", {}))).toEqual([404, "not_found"]);
  });
});
