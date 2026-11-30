import { SELF, runInDurableObject } from "cloudflare:test";
import worker from "../src/index";
import { beforeAll, describe, expect, it } from "vitest";
import { formStamp } from "../src/core";
import { LANGS, SITE } from "../src/site/i18n";
import { PRIVACY, TERMS } from "../src/site/legal";
import { admin, draft, env, prepareDirectory, send, tenant } from "./helpers";

beforeAll(prepareDirectory);
const get = (path: string, headers: Record<string, string> = {}) =>
  SELF.fetch(`https://sign.test${path}`, { headers, redirect: "manual" });
let ip = 0;
const apply = (fields: Record<string, string | string[]>, stamp = formStamp(env, Date.now() - 10_000)) => {
  const body = new URLSearchParams();
  for (const [k, v] of Object.entries({ ui: "ja", ts: stamp, ...fields }))
    for (const x of Array.isArray(v) ? v : [v]) body.append(k, x);
  return SELF.fetch("https://sign.test/api/apply", {
    method: "POST",
    redirect: "manual",
    headers: { "Content-Type": "application/x-www-form-urlencoded", "CF-Connecting-IP": `192.0.2.${++ip}` },
    body,
  });
};
const valid = { company: "テスト商事", name: "山田 花子", email: "hanako@example.test", volume: "4-30", tools: ["slack", "kintone"], lang: "en", consent: "yes" };

describe("产品页", () => {
  it("三种语言的文案键一致", () => {
    const keys = (o: object) => Object.keys(o).sort();
    for (const l of LANGS) {
      expect(keys(SITE[l])).toEqual(keys(SITE.ja));
      expect(PRIVACY[l].body.match(/<h2>/g)?.length).toBe(PRIVACY.ja.body.match(/<h2>/g)?.length);
      expect(TERMS[l].body.match(/<h2>/g)?.length).toBe(TERMS.ja.body.match(/<h2>/g)?.length);
    }
  });
  it("/ 按浏览器语言跳转；三语页面都能打开，lang、hreflang 对应", async () => {
    expect((await get("/", { "Accept-Language": "zh-CN,zh;q=0.9" })).headers.get("location")).toBe("/zh");
    expect((await get("/", { "Accept-Language": "en-US" })).headers.get("location")).toBe("/en");
    expect((await get("/")).headers.get("location")).toBe("/ja");
    expect((await get("/privacy", { "Accept-Language": "en" })).headers.get("location")).toBe("/en/privacy");
    for (const [l, tag] of [["ja", "ja"], ["en", "en"], ["zh", "zh-Hans"]]) {
      for (const page of ["", "/privacy", "/terms", "/thanks"]) {
        const r = await get(`/${l}${page}`);
        expect(r.status).toBe(200);
        const html = await r.text();
        expect(html).toContain(`<html lang="${tag}">`);
        expect(html).not.toContain("{{");
        expect(html).toContain('hreflang="zh-Hans"');
        expect(r.headers.get("content-security-policy")).toContain("form-action 'self'");
        // 测试环境不是正式站：noindex
        expect(r.headers.get("x-robots-tag")).toContain("noindex");
      }
    }
    expect((await get("/ja/nope")).status).toBe(404);
  });
  it("不宣称合规；页面没有脚本、没有外部字体", async () => {
    for (const l of LANGS) {
      const html = await (await get(`/${l}`)).text();
      // 只有同源的语言菜单脚本，没有内联脚本、没有外部脚本
      expect(html.match(/<script[^>]*>/gi)).toEqual(['<script src="/site/lang.js" defer>']);
      expect(html).toContain('<details class="lang">');
      expect(html).not.toContain("fonts.googleapis");
      expect(html).not.toMatch(/準拠|合规|compliant/i);
    }
  });
  it("产品页允许 Cloudflare Web Analytics，签署页不允许", async () => {
    expect((await get("/ja")).headers.get("content-security-policy")).toContain("script-src 'self' https://static.cloudflareinsights.com");
    expect((await get("/sign/")).headers.get("content-security-policy")).not.toContain("cloudflareinsights");
  });
  it("通知邮件：主题、回信地址、预览前缀；头部不能被注入", async () => {
    const { buildApplicationMail } = await import("../src/site/notify");
    const m = buildApplicationMail(
      { id: "a1", company: "テスト\r\nBcc: x@evil.test", name: "山田", email: "y@example.test", volume: "4-30", tools: ["slack"], lang: "en", pageLang: "ja", message: "よろしく" },
      { preview: true, now: new Date("2026-11-29T00:00:00Z") },
    );
    expect(m.subject).toBe("[preview] [Alpha Sign] 試用申請: テスト Bcc: x@evil.test");
    expect([m.from, m.to]).toEqual(["noreply@attention-alpha.com", "kunjob1024@gmail.com"]);
    const head = m.raw.split("\r\n\r\n")[0];
    expect(head).toContain("Reply-To: =?UTF-8?B?");
    expect(head).toContain("<y@example.test>");
    expect(head.split("\r\n").some((l) => l.startsWith("Bcc"))).toBe(false);
  });
  it("语言菜单：details 下拉，真实链接带 hreflang，当前语言标记；脚本是同源的", async () => {
    const html = await (await get("/zh/terms")).text();
    expect(html).toContain('<summary aria-label="语言: 中文">');
    expect(html).toContain('<a href="/en/terms" hreflang="en" lang="en" data-lang="en">English</a>');
    expect(html).toContain('<a href="/zh/terms" hreflang="zh-Hans" lang="zh" data-lang="zh" aria-current="true">中文</a>');
    // 选过的语言（cookie）优先于浏览器语言
    expect((await get("/", { "Accept-Language": "ja", Cookie: "x=1; as_lang=en" })).headers.get("location")).toBe("/en");
    expect((await get("/terms", { "Accept-Language": "en", Cookie: "as_lang=fr" })).headers.get("location")).toBe("/en/terms");
    const js = await get("/site/lang.js");
    expect([js.status, js.headers.get("content-type")]).toEqual([200, "text/javascript; charset=utf-8"]);
  });
  it("robots.txt 在非正式环境禁止抓取", async () => {
    expect(await (await get("/robots.txt")).text()).toContain("Disallow: /");
  });
});

describe("试用申请", () => {
  it("正常提交：存进 D1，跳到感谢页；管理接口能看、能改状态", async () => {
    const r = await apply({ ...valid, company: "正常商事" });
    expect([r.status, r.headers.get("location")]).toEqual([303, "/ja/thanks"]);
    const list = (await (await admin("/applications", "GET")).json()) as any;
    const row = list.applications.find((a: any) => a.company === "正常商事");
    expect(row).toMatchObject({ name: "山田 花子", email: "hanako@example.test", volume: "4-30", tools: ["slack", "kintone"], lang: "en", status: "new" });
    expect(JSON.stringify(row)).not.toContain("192.0.2");
    expect([row.mailOk, row.mailError]).toEqual([1, null]);
    expect((await admin(`/applications/${row.id}`, "PATCH", { status: "contacted", note: "电话已联系" })).status).toBe(200);
    expect((await admin("/applications/none", "PATCH", { status: "contacted" })).status).toBe(404);
  });
  it("缺必填、邮箱不对、没同意：原页面带错误返回，填过的内容还在", async () => {
    const r = await apply({ ...valid, email: "bad" });
    expect(r.status).toBe(422);
    const html = await r.text();
    expect(html).toContain(SITE.ja.errInvalid);
    expect(html).toContain('value="テスト商事"');
    const n = await apply({ ...valid, consent: "" });
    expect(await n.text()).toContain(SITE.ja.errConsent);
  });
  it("机器人：填了隐藏栏或秒交，假装成功但不存；没有或伪造的时间戳被拒", async () => {
    const before = ((await (await admin("/applications?limit=200", "GET")).json()) as any).applications.length;
    expect((await apply({ ...valid, website: "http://spam" })).status).toBe(303);
    expect((await apply(valid, formStamp(env))).status).toBe(303);
    expect((await apply(valid, "1700000000000.forged")).status).toBe(422);
    expect((await apply(valid, formStamp(env, Date.now() - 3 * 86400_000))).status).toBe(422);
    const after = ((await (await admin("/applications?limit=200", "GET")).json()) as any).applications.length;
    expect(after).toBe(before);
  });
  it("同一 IP 一天最多 5 次", async () => {
    const send1 = (n: number) =>
      SELF.fetch("https://sign.test/api/apply", {
        method: "POST",
        redirect: "manual",
        headers: { "Content-Type": "application/x-www-form-urlencoded", "CF-Connecting-IP": "198.51.100.200" },
        body: new URLSearchParams({ ui: "en", ts: formStamp(env, Date.now() - 10_000), ...valid, tools: "api", company: `IP${n}` }),
      }).then((r) => r.status);
    const results = [];
    for (let i = 0; i < 6; i++) results.push(await send1(i));
    expect(results.slice(0, 5).every((s) => s === 303)).toBe(true);
    expect(results[5]).toBe(429);
  });
  it("管理接口要 ADMIN_TOKEN", async () => {
    expect((await SELF.fetch("https://sign.test/admin/applications")).status).toBe(401);
  });
});

describe("按件计量", () => {
  it("每次发起记 1 件（多份文件也是 1 件），同步进 D1，租户和管理都能查", async () => {
    const t = await tenant();
    const a = await draft(t, 2);
    const b = await draft(t, 1);
    await send(t, a.id);
    await send(t, b.id);
    await draft(t, 1); // 没发起的不算
    const month = new Date().toISOString().slice(0, 7);
    expect((await t.ok(`/usage?month=${month}`)).usage).toEqual([{ month, kind: "envelope.sent", quantity: 2 }]);
    // alarm 同步到 D1；跑两次也不会多算
    const stub = env.TENANTS.getByName(t.id);
    for (let i = 0; i < 2; i++) await runInDurableObject(stub, (instance) => (instance as any).alarm());
    await runInDurableObject(stub, (_, state) => {
      state.storage.sql.exec("UPDATE usage SET synced_at=NULL");
    });
    await runInDurableObject(stub, (instance) => (instance as any).alarm());
    const all = (await (await admin(`/usage?month=${month}&tenant=${t.id}`, "GET")).json()) as any;
    expect(all.usage).toEqual([{ tenantId: t.id, month, kind: "envelope.sent", quantity: 2, records: 2 }]);
  });
});

describe("签署人语言（服务端）", () => {
  it("签署人设 en：链接带 ?lang=en，打开时给三语同意文言，签名记下英文文言，邮件是英文", async () => {
    const { tokenOf, signing, INK } = await import("./helpers");
    const t = await tenant();
    const { id } = await t.ok("/contracts", "POST", { title: "NDA", metadata: { counterparty: "ACME" } });
    const doc = (await t.ok(`/contracts/${id}/documents?name=nda`, "POST", await (await import("./helpers")).makePdf())).documentId;
    const { recipients } = await t.ok(`/contracts/${id}/recipients`, "PUT", {
      recipients: [{ role: "signer", name: "Alex", email: "alex@example.test", locale: "en" }, { role: "signer", name: "王", email: "wang@example.test" }],
    });
    expect(recipients.map((r: any) => r.locale)).toEqual(["en", null]);
    expect((await t.call(`/contracts/${id}/recipients`, "PUT", { recipients: [{ role: "signer", name: "x", locale: "fr" }] })).status).toBe(422);
    await t.ok(`/contracts/${id}/fields`, "PUT", { fields: recipients.map((r: any, i: number) => ({ documentId: doc, recipientId: r.id, page: 1, x: 0.1 + i * 0.4, y: 0.8, width: 0.3, height: 0.08 })) });
    const out = await t.ok(`/contracts/${id}/send`, "POST", { delivery: "email", passcode: false });
    const [en, ja] = out.links.map((l: any) => l.url as string);
    expect(en).toContain("/sign/?lang=en#");
    expect(ja).toContain("/sign/#");
    const info = (await (await signing(tokenOf(en), "/open", "POST", {})).json()) as any;
    expect([info.locale, info.consent.text, Object.keys(info.consent.texts)]).toEqual(["en", info.consent.texts.en, ["ja", "en", "zh"]]);
    const r = await signing(tokenOf(en), "/sign", "POST", { consent: true, consentVersion: info.consent.version, consentLocale: "en", documentId: doc, documentSha256: info.documents[0].sha256, ink: INK });
    expect(r.status).toBe(200);
    const audit = await t.ok(`/contracts/${id}/audit`);
    const signedEvent = audit.events.find((e: any) => e.type === "document.signed");
    expect(JSON.parse(signedEvent.detail)).toMatchObject({ consentLocale: "en", consent: info.consent.texts.en });
    const mail = (await t.ok("/dev/mail")).mail;
    expect(mail.find((m: any) => m.to === "alex@example.test").subject).toBe("[Signature requested] NDA");
    expect(mail.find((m: any) => m.to === "wang@example.test").subject).toBe("【電子署名のお願い】NDA");
    expect((await t.ok(`/contracts/${id}`)).metadata).toEqual({ counterparty: "ACME" });
  });
});

describe("演示版", () => {
  const demoEnv = { ...env, DEMO: "true" } as any;
  const fetchDemo = (path: string) => worker.fetch(new Request(`https://sign.test${path}`), demoEnv);
  it("产品页、签署页顶部有「演示、无法律效力」提示；不是演示环境就没有", async () => {
    for (const l of LANGS) expect(await (await fetchDemo(`/${l}`)).text()).toContain(SITE[l].demoNotice);
    expect(await (await fetchDemo("/ja/privacy")).text()).toContain(SITE.ja.demoNotice);
    const sign = await (await fetchDemo("/sign/")).text();
    expect(sign).toContain('class="demo"');
    expect(sign).not.toContain("<!--DEMO-->");
    expect(await (await get("/ja")).text()).not.toContain(SITE.ja.demoNotice);
    expect(await (await get("/sign/")).text()).not.toContain('class="demo"');
  });
  it("成品 PDF 每页写明 DEMO；每个租户每天发起次数有上限", async () => {
    const t = await tenant();
    await runInDurableObject(env.TENANTS.getByName(t.id), (instance) => {
      const target = instance as any;
      target.env = { ...target.env, DEMO: "true", DEMO_SENDS_PER_DAY: "1" };
    });
    const d = await draft(t);
    const { signAll } = await import("./helpers");
    for (const token of await send(t, d.id)) await signAll(token);
    const pdf = await (await t.call(`/contracts/${d.id}/documents/${d.documentIds[0]}/final.pdf`)).arrayBuffer();
    const { PDFDocument, PDFArray, PDFName, PDFRawStream, decodePDFRawStream } = await import("pdf-lib");
    const doc = await PDFDocument.load(pdf);
    // 标准字体的文字以十六进制写进内容流："Alpha Sign DEMO"
    const marker = [..."Alpha Sign DEMO"].map((ch) => ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")).join("");
    for (const page of doc.getPages()) {
      const contents = page.node.get(PDFName.of("Contents"));
      const refs = contents instanceof PDFArray ? contents.asArray() : [contents];
      const text = refs
        .map((ref) => doc.context.lookup(ref))
        .map((stream) => (stream instanceof PDFRawStream ? new TextDecoder("latin1").decode(decodePDFRawStream(stream).decode()) : ""))
        .join("");
      expect(text.toUpperCase()).toContain(marker);
    }
    const e = await draft(t);
    const r = await t.call(`/contracts/${e.id}/send`, "POST", { passcode: false });
    expect(r.status).toBe(429);
    expect(((await r.json()) as any).error.code).toBe("demo_daily_limit");
  });
});
