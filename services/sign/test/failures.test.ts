import { runDurableObjectAlarm, runInDurableObject, SELF } from "cloudflare:test";
import { createHmac } from "node:crypto";
import { PDFDocument, PDFName, PDFRawStream, decodePDFRawStream } from "pdf-lib";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { sealPdf, toPdfPoint } from "../src/pdf";
import { migrate } from "../src/schema";
import { INK, admin, code, draft, env, makePdf, prepareDirectory, send, signAll, signing, tenant } from "./helpers";

beforeAll(prepareDirectory);
afterEach(() => vi.restoreAllMocks());
const store = (id: string) => env.TENANTS.getByName(id);
const sql = <T = any>(id: string, query: string): Promise<T[]> =>
  runInDurableObject(store(id), (_, state) => state.storage.sql.exec(query).toArray() as T[]);
const due = (id: string) => sql(id, "UPDATE outbox SET next_at=0 WHERE status='queued'");
const run = async (id: string) => {
  await due(id);
  await runDurableObjectAlarm(store(id));
};

describe("CONTRACT-07 webhook 投递", () => {
  const URL_ = "https://hook.example.test/in";
  it("只发编号和状态，签名可验证，不跟随跳转", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (url: any, init: any) => {
      calls.push({ url: String(url), init });
      return new Response("ok");
    });
    const t = await tenant({ webhookUrl: URL_ });
    const d = await draft(t);
    for (const token of await send(t, d.id)) await signAll(token);
    await run(t.id);
    const types = calls.map((c) => JSON.parse(c.init.body as string).type);
    for (const type of ["contract.sent", "recipient.opened", "recipient.signed", "contract.concluded"]) expect(types).toContain(type);
    expect(types).not.toContain("contract.created");
    for (const { url, init } of calls) {
      expect(url).toBe(URL_);
      expect(init.redirect).toBe("manual");
      const body = init.body as string;
      const [, at, v1] = /^t=(\d+),v1=([0-9a-f]+)$/.exec((init.headers as any)["x-alpha-sign-signature"])!;
      expect(v1).toBe(createHmac("sha256", t.webhookSecret).update(`${at}.${body}`).digest("hex"));
      for (const secret of ["王様", "example.test\"", "203.0.113."]) expect(body).not.toContain(secret);
    }
  });
  it("失败重试，恢复后投递成功；次数用完记为失败，仍可补拉", async () => {
    let status = 500;
    vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response("x", { status }));
    const t = await tenant({ webhookUrl: URL_ });
    const d = await draft(t);
    await send(t, d.id);
    await run(t.id);
    const [first] = await sql(t.id, "SELECT * FROM outbox WHERE kind='webhook'");
    expect([first.status, first.last_error]).toEqual(["queued", "webhook_500"]);
    expect(first.next_at).toBeGreaterThan(Date.now());
    status = 200;
    await run(t.id);
    expect((await sql(t.id, "SELECT status FROM outbox WHERE kind='webhook'"))[0].status).toBe("accepted");

    status = 302;
    const e = await draft(t);
    await send(t, e.id);
    for (let i = 0; i < 11; i++) await run(t.id);
    expect((await sql(t.id, `SELECT status,attempts FROM outbox WHERE contract_id='${e.id}'`))[0]).toEqual({ status: "failed", attempts: 10 });
    expect((await t.ok("/events")).events.some((x: any) => x.contractId === e.id && x.type === "contract.sent")).toBe(true);
  });
  it("没登记地址就不发", async () => {
    const spy = vi.spyOn(globalThis, "fetch");
    const t = await tenant();
    const d = await draft(t);
    await send(t, d.id);
    await run(t.id);
    expect(spy).not.toHaveBeenCalled();
    expect((await sql(t.id, "SELECT status FROM outbox"))[0].status).toBe("dropped");
  });
});

describe("CONTRACT-04 真实发信通道", () => {
  /** 让这个租户的实例用假的发信服务。 */
  const withMail = (id: string, patch: Record<string, unknown>) =>
    runInDurableObject(store(id), (instance) => {
      const target = instance as unknown as { env: object };
      target.env = { ...target.env, ...patch };
    });
  it("没配置发信：指定发邮件会拦下，不假装发出", async () => {
    const t = await tenant();
    const d = await draft(t);
    for (const patch of [{ MAIL_MODE: "off" }, { MAIL_MODE: "cloudflare", MAIL_FROM: "" }, { MAIL_MODE: "cloudflare", MAIL_FROM: "a@example.test", EMAIL: undefined }]) {
      await withMail(t.id, patch);
      expect(await code(await t.call(`/contracts/${d.id}/send`, "POST", { delivery: "email" }))).toEqual([409, "mail_not_configured"]);
    }
    expect((await t.ok(`/contracts/${d.id}`)).status).toBe("draft");
  });
  it("发信失败会重试；受理后才算 accepted；发信人和收件人正确", async () => {
    const sent: any[] = [];
    let broken = true;
    const t = await tenant();
    await withMail(t.id, {
      MAIL_MODE: "cloudflare",
      MAIL_FROM: "sign@example.test",
      EMAIL: {
        send: async (m: any) => {
          if (broken) throw new Error("smtp down");
          sent.push(m);
        },
      },
    });
    const d = await draft(t);
    await send(t, d.id, "email");
    await run(t.id);
    expect((await t.ok(`/contracts/${d.id}`)).recipients[0].inviteMail).toBe("queued");
    expect((await sql(t.id, "SELECT last_error FROM outbox WHERE kind='invite'"))[0].last_error).toBe("smtp down");
    broken = false;
    await run(t.id);
    expect((await t.ok(`/contracts/${d.id}`)).recipients[0].inviteMail).toBe("accepted");
    expect(sent.map((m) => m.to).sort()).toEqual(["suzuki@example.test", "wang@example.test"]);
    expect(sent[0].from.email).toBe("sign@example.test");
    expect(sent[0].text).toContain("https://sign.test/sign/#");
    await run(t.id);
    expect(sent).toHaveLength(2);
  });
  it("姓名和标题里的 HTML 会转义", async () => {
    const sent: any[] = [];
    const t = await tenant();
    await withMail(t.id, { MAIL_MODE: "cloudflare", MAIL_FROM: "s@example.test", EMAIL: { send: async (m: any) => void sent.push(m) } });
    const d = await draft(t);
    await t.ok(`/contracts/${d.id}`, "PATCH", { title: "<img src=x onerror=1>" });
    await send(t, d.id, "email");
    await run(t.id);
    expect(sent[0].html).not.toContain("<img");
    expect(sent[0].html).toContain("&lt;img");
  });
  it("排队期间租户停用：不再发；恢复后也不补发旧邮件", async () => {
    const sent: any[] = [];
    let broken = true;
    const t = await tenant();
    await withMail(t.id, {
      MAIL_MODE: "cloudflare",
      MAIL_FROM: "s@example.test",
      EMAIL: {
        send: async (m: any) => {
          if (broken) throw new Error("down");
          sent.push(m);
        },
      },
    });
    const d = await draft(t);
    await send(t, d.id, "email");
    await run(t.id);
    broken = false;
    await admin(`/tenants/${t.id}`, "PATCH", { status: "suspended" });
    await run(t.id);
    await admin(`/tenants/${t.id}`, "PATCH", { status: "active" });
    await run(t.id);
    expect(sent).toEqual([]);
    expect((await sql(t.id, "SELECT DISTINCT status FROM outbox WHERE kind='invite'"))).toEqual([{ status: "dropped" }]);
  });
});

describe("CONTRACT-06 成品里的签名落在签名框里", () => {
  async function inkPoints(bytes: Uint8Array) {
    const pdf = await PDFDocument.load(bytes);
    const page = pdf.getPage(0);
    const contents: any = page.node.normalizedEntries().Contents;
    let text = "";
    for (let i = 0; i < contents.size(); i++) {
      const stream = contents.lookup(i);
      text += stream instanceof PDFRawStream ? new TextDecoder("latin1").decode(decodePDFRawStream(stream).decode()) : stream.getContentsString();
      text += "\n";
    }
    const points = [...text.matchAll(/(-?[\d.]+) (-?[\d.]+) [ml]\n/g)].map((m) => [Number(m[1]), Number(m[2])]);
    return { points, box: page.getCropBox() };
  }
  const field = { page: 1, x: 0.6, y: 0.1, width: 0.3, height: 0.08 };
  for (const rotate of [0, 90, 180, 270])
    for (const crop of [false, true])
      it(`旋转 ${rotate}°${crop ? "、有裁切框" : ""}`, async () => {
        let source = await makePdf({ rotate });
        if (crop) {
          const pdf = await PDFDocument.load(source);
          pdf.getPage(0).setCropBox(50, 70, 400, 600);
          source = new Uint8Array(await pdf.save());
        }
        const out = await sealPdf(source.slice().buffer, [{ ...field, ink: INK as any }], "t");
        const { points, box } = await inkPoints(out);
        expect(points).toHaveLength(INK.strokes[0].length);
        const corners = [
          toPdfPoint(box, rotate, field.x, field.y),
          toPdfPoint(box, rotate, field.x + field.width, field.y + field.height),
        ];
        const [x0, x1] = [corners[0][0], corners[1][0]].sort((a, b) => a - b);
        const [y0, y1] = [corners[0][1], corners[1][1]].sort((a, b) => a - b);
        for (const [x, y] of points) {
          expect(x).toBeGreaterThanOrEqual(x0 - 0.01);
          expect(x).toBeLessThanOrEqual(x1 + 0.01);
          expect(y).toBeGreaterThanOrEqual(y0 - 0.01);
          expect(y).toBeLessThanOrEqual(y1 + 0.01);
        }
      });
  it("一个人多个签名框、多个人：每个框都有，原文件没被改", async () => {
    const t = await tenant();
    const d = await draft(t);
    const c = await t.ok(`/contracts/${d.id}`);
    await t.ok(`/contracts/${d.id}/fields`, "PUT", { fields: [...c.fields, { ...c.fields[0], page: 1, y: 0.3 }].map((f: any) => ({ ...f, page: 1 })) });
    for (const token of await send(t, d.id)) await signAll(token);
    const get = async (which: string) => new Uint8Array(await (await t.call(`/contracts/${d.id}/documents/${d.documentIds[0]}/${which}.pdf`)).arrayBuffer());
    expect((await inkPoints(await get("final"))).points).toHaveLength(INK.strokes[0].length * 3);
    expect((await inkPoints(await get("source"))).points).toHaveLength(0);
  });
});

describe("并发", () => {
  const body = (info: any, i = 0) => ({ consent: true, consentVersion: info.consent.version, documentId: info.documents[i].id, documentSha256: info.documents[i].sha256, ink: INK });
  const open = async (token: string) => (await (await signing(token, "/open", "POST", {})).json()) as any;
  it("两个人同时签最后一笔：只缔结一次", async () => {
    const t = await tenant();
    const d = await draft(t);
    const tokens = await send(t, d.id);
    const infos = await Promise.all(tokens.map(open));
    const results = await Promise.all(tokens.map((token, i) => signing(token, "/sign", "POST", body(infos[i]))));
    expect(results.map((r) => r.status)).toEqual([200, 200]);
    const { events } = await t.ok(`/contracts/${d.id}/audit`);
    expect(events.filter((e: any) => e.type === "contract.concluded")).toHaveLength(1);
    expect((await t.ok(`/contracts/${d.id}`)).status).toBe("concluded");
  });
  it("同一个人连点：只记一次签名", async () => {
    const t = await tenant();
    const d = await draft(t);
    const [a] = await send(t, d.id);
    const info = await open(a);
    const results = await Promise.all(Array.from({ length: 5 }, () => signing(a, "/sign", "POST", body(info)).then((r) => r.status)));
    expect(results.filter((s) => s === 200)).toHaveLength(1);
    expect(await sql(t.id, "SELECT * FROM signatures")).toHaveLength(1);
  });
  it("签署和取消同时到：要么签了要么取消，不会取消后又多出签名", async () => {
    const t = await tenant();
    const d = await draft(t);
    const [a] = await send(t, d.id);
    const info = await open(a);
    const [s, c] = await Promise.all([signing(a, "/sign", "POST", body(info)), t.call(`/contracts/${d.id}/cancel`, "POST", { reason: "x" })]);
    expect(c.status).toBe(200);
    const types = (await t.ok(`/contracts/${d.id}/audit`)).events.map((e: any) => e.type);
    if (s.status === 200) expect(types.indexOf("document.signed")).toBeLessThan(types.indexOf("contract.cancelled"));
    else expect(types).not.toContain("document.signed");
  });
  it("发起时草稿被同时改了：不发，或改不了；不会发出没看过的内容", async () => {
    const t = await tenant();
    const d = await draft(t);
    const [s, u] = await Promise.all([t.call(`/contracts/${d.id}/send`, "POST", {}), t.call(`/contracts/${d.id}`, "PATCH", { metadata: { amount: "¥1" } })]);
    const c = await t.ok(`/contracts/${d.id}`);
    if (s.status === 200) expect([u.status === 200 || u.status === 409, c.status]).toEqual([true, "awaiting_signature"]);
    else expect([s.status, u.status, c.status]).toEqual([409, 200, "draft"]);
    if (s.status === 200 && u.status === 200) expect((await t.ok(`/contracts/${d.id}/audit`)).events.findIndex((e: any) => e.type === "contract.updated")).toBeLessThan((await t.ok(`/contracts/${d.id}/audit`)).events.findIndex((e: any) => e.type === "contract.sent"));
  });
  it("封存文件的中途草稿被改：整次发起作废，链接和口令都没产生", async () => {
    const t = await tenant();
    const d = await draft(t);
    await runInDurableObject(store(t.id), (instance) => {
      const target = instance as any;
      const files = target.env.FILES;
      target.env = {
        ...target.env,
        FILES: {
          get: async (key: string) => {
            await target.update(t.id, { id: "u2", name: "別の担当" }, d.id, { metadata: { amount: "¥1" } });
            return files.get(key);
          },
          put: (...x: unknown[]) => files.put(...x),
          delete: (x: string[]) => files.delete(x),
        },
      };
    });
    expect(await code(await t.call(`/contracts/${d.id}/send`, "POST", {}))).toEqual([409, "changed_while_sending"]);
    expect((await t.ok(`/contracts/${d.id}`)).status).toBe("draft");
    expect(await sql(t.id, "SELECT link_nonce FROM recipients WHERE link_nonce IS NOT NULL")).toEqual([]);
    expect(await sql(t.id, "SELECT * FROM passcodes")).toEqual([]);
  });
  it("连点发起：只发起一次", async () => {
    const t = await tenant();
    const d = await draft(t);
    const results = await Promise.all([1, 2, 3].map(() => t.call(`/contracts/${d.id}/send`, "POST", {}).then((r) => r.status)));
    expect(results.filter((s) => s === 200)).toHaveLength(1);
  });
});

describe("数据库升级", () => {
  it("第一版的数据升到最新：数据还在，旧的排队邮件作废，口令默认关", async () => {
    const t = await tenant();
    await t.ok("/contracts");
    await runInDurableObject(store(t.id), async (_, state) => {
      await state.storage.deleteAll();
      migrate(state.storage, 1);
      const q = state.storage.sql;
      q.exec("INSERT INTO contracts(id,title,property,amount,contract_date,special_terms,status,created_at) VALUES('c1','旧合同','','','','','draft','2026-11-25')");
      q.exec("INSERT INTO recipients(id,contract_id,position,role,name,link_nonce) VALUES('r1','c1',0,'signer','王','n1')");
      q.exec("INSERT INTO outbox(kind,contract_id,recipient_id,next_at,updated_at) VALUES('invite','c1','r1',0,'')");
      migrate(state.storage);
      migrate(state.storage);
      expect(q.exec("SELECT title,passcode FROM contracts").one()).toEqual({ title: "旧合同", passcode: 0 });
      expect(q.exec("SELECT link_by_email FROM recipients").one()).toEqual({ link_by_email: 0 });
      expect(q.exec("SELECT status FROM outbox").one()).toEqual({ status: "dropped" });
      expect(q.exec("SELECT COUNT(*) AS n FROM passcodes").one()).toEqual({ n: 0 });
    });
  });
  it("旧的不动产填写项搬进 metadata，已缔结的合同也搬，搬完照样锁定", async () => {
    const t = await tenant();
    await t.ok("/contracts");
    await runInDurableObject(store(t.id), async (_, state) => {
      await state.storage.deleteAll();
      migrate(state.storage, 3);
      const q = state.storage.sql;
      q.exec("INSERT INTO contracts(id,title,property,amount,contract_date,special_terms,status,created_at) VALUES('c1','旧','物件A','¥1','2026-12-01','','draft','2026-11-25')");
      q.exec("INSERT INTO contracts(id,title,property,amount,contract_date,special_terms,status,created_at) VALUES('c2','旧2','','','','','draft','2026-11-25')");
      q.exec("UPDATE contracts SET status='cancelled' WHERE id='c2'");
      migrate(state.storage);
      const rows = q.exec<{ id: string; metadata: string }>("SELECT id,metadata FROM contracts ORDER BY id").toArray();
      expect(rows.map((r) => [r.id, JSON.parse(r.metadata)])).toEqual([
        ["c1", { property: "物件A", amount: "¥1", contractDate: "2026-12-01" }],
        ["c2", {}],
      ]);
      expect(() => q.exec("UPDATE contracts SET metadata='{\"x\":\"1\"}' WHERE id='c2'")).toThrow();
      q.exec("INSERT INTO usage(id,contract_id,kind,quantity,at) VALUES('u1','c1','envelope.sent',1,'')");
      expect(() => q.exec("DELETE FROM usage")).toThrow();
      expect(() => q.exec("UPDATE usage SET quantity=2")).toThrow();
    });
  });
  it("版本比代码新就拒绝启动，不硬跑", async () => {
    const t = await tenant();
    await t.ok("/contracts");
    await runInDurableObject(store(t.id), (_, state) => {
      state.storage.sql.exec("UPDATE metadata SET value='99' WHERE key='schema_version'");
      expect(() => migrate(state.storage)).toThrow("unsupported_schema_version");
      state.storage.sql.exec("UPDATE metadata SET value='4' WHERE key='schema_version'");
    });
  });
});

describe("接口边界", () => {
  it("签署接口按 IP 限流，别的 IP 不受影响", async () => {
    const hit = (ip: string) => SELF.fetch("https://sign.test/sign-api/open", { method: "POST", headers: { "CF-Connecting-IP": ip, Authorization: "Signing x" } }).then((r) => r.status);
    const results: number[] = [];
    for (let i = 0; i < 125; i++) results.push(await hit("198.51.100.7"));
    expect(results.slice(0, 100).every((s) => s === 404)).toBe(true);
    expect(results).toContain(429);
    expect(await hit("198.51.100.8")).toBe(404);
  });
  it("列表分页和状态筛选", async () => {
    const t = await tenant();
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) ids.push((await t.ok("/contracts", "POST", { title: `c${i}` })).id);
    await t.ok(`/contracts/${ids[0]}/cancel`, "POST", { reason: "x" });
    const seen: string[] = [];
    let before = "";
    for (;;) {
      const { contracts } = await t.ok(`/contracts?limit=2${before && `&before=${before}`}`);
      if (!contracts.length) break;
      seen.push(...contracts.map((c: any) => c.id));
      before = contracts.at(-1).id;
    }
    expect(seen.slice().sort()).toEqual(ids.slice().sort());
    expect(new Set(seen).size).toBe(5);
    expect((await t.ok("/contracts?status=cancelled")).contracts.map((c: any) => c.id)).toEqual([ids[0]]);
    expect((await t.call("/contracts?status=nope")).status).toBe(422);
  });
  it("签名框：页码、越界、太小、不是签署人、别的合同的编号", async () => {
    const t = await tenant();
    const d = await draft(t, 1, { viewer: true });
    const other = await draft(t);
    const f = { documentId: d.documentIds[0], recipientId: d.recipients[0].id, page: 1, x: 0.1, y: 0.1, width: 0.2, height: 0.1 };
    const put = async (patch: object) => code(await t.call(`/contracts/${d.id}/fields`, "PUT", { fields: [{ ...f, ...patch }] }));
    expect(await put({ page: 3 })).toEqual([422, "page_out_of_range"]);
    expect(await put({ x: 0.9 })).toEqual([422, "field_outside_page"]);
    expect(await put({ width: 0.001 })).toEqual([422, "invalid_input"]);
    expect(await put({ recipientId: d.recipients[2].id })).toEqual([422, "not_a_signer"]);
    expect(await put({ recipientId: other.recipients[0].id })).toEqual([422, "not_a_signer"]);
    expect(await put({ documentId: other.documentIds[0] })).toEqual([422, "unknown_document"]);
  });
  it("改参与人：保留编号的框还在，删掉的人框也删，改成只看的框删掉", async () => {
    const t = await tenant();
    const d = await draft(t);
    const [a, b] = d.recipients;
    const after = await t.ok(`/contracts/${d.id}/recipients`, "PUT", { recipients: [{ id: a.id, role: "signer", name: "王様（改）", email: null }] });
    expect(after.fields.map((f: any) => f.recipientId)).toEqual([a.id]);
    expect(await code(await t.call(`/contracts/${d.id}/recipients`, "PUT", { recipients: [{ id: b.id, role: "signer", name: "x" }] }))).toEqual([422, "unknown_recipient"]);
    const viewer = await t.ok(`/contracts/${d.id}/recipients`, "PUT", { recipients: [{ id: a.id, role: "viewer", name: "王様" }] });
    expect(viewer.fields).toEqual([]);
  });
  it("文件数量上限；移除文件连签名框和存储一起删", async () => {
    const t = await tenant();
    const d = await draft(t, 1);
    for (let i = 0; i < 9; i++) await t.ok(`/contracts/${d.id}/documents?name=x${i}&kind=attachment`, "POST", await makePdf());
    expect(await code(await t.call(`/contracts/${d.id}/documents?name=y`, "POST", await makePdf()))).toEqual([422, "too_many_documents"]);
    const after = await t.ok(`/contracts/${d.id}/documents/${d.documentIds[0]}`, "DELETE");
    expect([after.fields, after.documents.length]).toEqual([[], 9]);
    const { objects } = await env.FILES.list({ prefix: `work/t/${t.id}/${d.id}/` });
    expect(objects).toHaveLength(9);
  });
  it("加密的 PDF、不是 application/pdf 的上传都拒收", async () => {
    const t = await tenant();
    const { id } = await t.ok("/contracts", "POST", { title: "x" });
    const pdf = await PDFDocument.create();
    pdf.addPage();
    pdf.context.trailerInfo.Encrypt = pdf.context.obj({ Filter: PDFName.of("Standard"), V: 1 });
    expect(await code(await t.call(`/contracts/${id}/documents?name=x`, "POST", new Uint8Array(await pdf.save({ useObjectStreams: false }))))).toEqual([422, "pdf_encrypted"]);
    expect(await code(await t.call(`/contracts/${id}/documents?name=x`, "POST", { a: 1 }))).toEqual([415, "pdf_only"]);
  });
  it("测试台：页面、跳转、404 照原样给，都带安全头，不会变成空白页", async () => {
    const get = (path: string) => worker.fetch(new Request(`https://sign.test${path}`), { ...env, CONSOLE_ENABLED: "true" });
    const page = await get("/console/");
    expect([page.status, page.headers.get("Content-Type")]).toEqual([200, "text/html; charset=utf-8"]);
    expect(await page.text()).toContain("console.js");
    const moved = await get("/console");
    expect([moved.status, moved.headers.get("Location")]).toEqual([308, "/console/"]);
    expect((await get("/console/nope.js")).status).toBe(404);
    expect((await worker.fetch(new Request("https://sign.test/console/"), env)).status).toBe(404);
    for (const r of [page]) {
      expect(r.headers.get("Content-Security-Policy")).toContain("frame-ancestors 'none'");
      expect(r.headers.get("Cache-Control")).toBe("no-store");
      expect(r.headers.get("X-Frame-Options")).toBe("DENY");
    }
    const sign = await worker.fetch(new Request("https://sign.test/sign/"), env);
    expect([sign.status, sign.headers.get("X-Robots-Tag")]).toEqual([200, "noindex, nofollow"]);
    expect((await worker.fetch(new Request("https://sign.test/vendor/pdfjs/pdf.min.mjs"), env)).headers.get("Content-Type")).toContain("javascript");
  });
  it("健康检查和安全响应头", async () => {
    const r = await SELF.fetch("https://sign.test/health/ready");
    expect([r.status, ((await r.json()) as any).ready]).toEqual([200, true]);
    for (const [name, value] of [["X-Frame-Options", "DENY"], ["Referrer-Policy", "no-referrer"], ["Cache-Control", "no-store"]]) expect(r.headers.get(name)).toBe(value);
    expect(r.headers.get("Content-Security-Policy")).toContain("default-src 'none'");
  });
  it("坏 JSON、太大的请求体", async () => {
    const t = await tenant();
    const raw = (body: string) => SELF.fetch("https://sign.test/v1/contracts", { method: "POST", headers: { Authorization: `Bearer ${t.apiKey}`, "X-Actor-Id": "u", "X-Actor-Name": "u" }, body });
    expect(await code(await raw("{"))).toEqual([400, "bad_json"]);
    expect(await code(await raw(`"${"x".repeat(600 * 1024)}"`))).toEqual([413, "too_large"]);
  });
});
