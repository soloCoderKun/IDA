import { runInDurableObject } from "cloudflare:test";
import * as asn1js from "asn1js";
import * as pkijs from "pkijs";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { draft, env, prepareDirectory, send, signAll, tenant } from "./helpers";
import { fakeTsa, makeCert } from "./pki";

beforeAll(prepareDirectory);
afterEach(() => vi.restoreAllMocks());
const TSA = "https://tsa.example.test/tsr";

async function enableSigning(tenantId: string, signer: Awaited<ReturnType<typeof makeCert>>) {
  await runInDurableObject(env.TENANTS.getByName(tenantId), (instance) => {
    const target = instance as any;
    target.env = { ...target.env, PDF_SIGNING: "local", SIGNING_KEY: signer.keyPkcs8, SIGNING_CERT: signer.certPem, TSA_URL: TSA };
  });
}
/** 从签好的 PDF 里取出 ByteRange 和 CMS，核对摘要和签名。 */
async function inspect(pdf: Uint8Array) {
  const text = new TextDecoder("latin1").decode(pdf);
  const [, a, b, c, d] = /\/ByteRange \[ (\d+) (\d+) (\d+) (\d+)/.exec(text)!.map(Number);
  const covered = new Uint8Array(b + d);
  covered.set(pdf.subarray(a, b), 0);
  covered.set(pdf.subarray(c, c + d), b);
  // /Contents 后面补的 0 不属于 DER：按 ASN.1 长度只取前面那段。
  const padded = Uint8Array.from(text.slice(b + 1, c - 1).match(/../g)!.map((x) => parseInt(x, 16)));
  const info = new pkijs.ContentInfo({ schema: asn1js.fromBER(padded).result });
  const signed = new pkijs.SignedData({ schema: info.content });
  const ok = await signed.verify({ signer: 0, data: covered.buffer, checkChain: false }).catch(() => false);
  const attrs = signed.signerInfos[0].unsignedAttrs?.attributes.map((x) => x.type) ?? [];
  return { wholeFile: a === 0 && c + d === pdf.length, ok, attrs, subFilter: /\/SubFilter \/ETSI\.CAdES\.detached/.test(text) };
}

describe("PDF 电子签名（PAdES）与时间戳", () => {
  it("开启后：成品带 PAdES B-T 签名，覆盖整份文件，签名可验；记录里有签名级别和时间戳", async () => {
    const signer = await makeCert("Alpha Sign Test Signer");
    const tsa = await makeCert("Test TSA", { tsa: true });
    const tsaFetch = fakeTsa(tsa);
    const real = globalThis.fetch;
    vi.spyOn(globalThis, "fetch").mockImplementation((url: any, init?: any) => (String(url) === TSA ? tsaFetch(url, init) : real(url, init)));
    const t = await tenant();
    const d = await draft(t);
    await enableSigning(t.id, signer);
    for (const token of await send(t, d.id)) await signAll(token);
    expect((await t.ok(`/contracts/${d.id}`)).status).toBe("concluded");
    const pdf = new Uint8Array(await (await t.call(`/contracts/${d.id}/documents/${d.documentIds[0]}/final.pdf`)).arrayBuffer());
    const got = await inspect(pdf);
    expect(got).toEqual({ wholeFile: true, ok: true, attrs: ["1.2.840.113549.1.9.16.2.14"], subFilter: true });
    const concluded = (await t.ok(`/contracts/${d.id}/audit`)).events.find((e: any) => e.type === "contract.concluded");
    const pades = JSON.parse(concluded.detail).documents[0].pades;
    expect(pades.level).toBe("B-T");
    expect(Date.parse(pades.timestamp)).toBeGreaterThan(Date.now() - 60_000);
    // 改一个字节：签名不再成立
    const tampered = pdf.slice();
    tampered[100] ^= 1;
    expect((await inspect(tampered)).ok).toBe(false);
  });
  it("时间戳拿不到：不缔结、不出成品；TSA 恢复后 alarm 补上", async () => {
    const signer = await makeCert("Alpha Sign Test Signer");
    const tsa = await makeCert("Test TSA", { tsa: true });
    let up = false;
    const tsaFetch = fakeTsa(tsa);
    const real = globalThis.fetch;
    vi.spyOn(globalThis, "fetch").mockImplementation((url: any, init?: any) =>
      String(url) === TSA ? (up ? tsaFetch(url, init) : Promise.resolve(new Response("down", { status: 503 }))) : real(url, init),
    );
    const t = await tenant();
    const d = await draft(t);
    await enableSigning(t.id, signer);
    for (const token of await send(t, d.id)) await signAll(token);
    expect((await t.ok(`/contracts/${d.id}`)).status).toBe("awaiting_signature");
    up = true;
    await runInDurableObject(env.TENANTS.getByName(t.id), (instance) => (instance as any).alarm());
    expect((await t.ok(`/contracts/${d.id}`)).status).toBe("concluded");
  });
  it("TSA 回的时间戳对不上（印记不同）就拒收", async () => {
    const { requestTimestamp } = await import("../src/pades");
    const tsa = await makeCert("Test TSA", { tsa: true });
    const honest = fakeTsa(tsa);
    // 把请求里的印记换掉再转给 TSA：回来的时间戳是给别的数据的
    const liar = (async (url: any, init: any) => {
      const req = pkijs.TimeStampReq.fromBER(new Uint8Array(init.body));
      req.messageImprint.hashedMessage = new asn1js.OctetString({ valueHex: new Uint8Array(32) });
      return honest(url, { ...init, body: req.toSchema().toBER() });
    }) as typeof fetch;
    await expect(requestTimestamp(TSA, new Uint8Array([1, 2, 3]), liar)).rejects.toThrow("tsa_imprint_mismatch");
    const t = await requestTimestamp(TSA, new Uint8Array([1, 2, 3]), honest);
    expect(t.time).toMatch(/^\d{4}-/);
  });
  it("doc-timestamp 模式：不需要私钥，成品带文档时间戳（ETSI.RFC3161），印记就是覆盖范围的摘要", async () => {
    const tsa = await makeCert("Test TSA", { tsa: true });
    const tsaFetch = fakeTsa(tsa);
    const real = globalThis.fetch;
    vi.spyOn(globalThis, "fetch").mockImplementation((url: any, init?: any) => (String(url) === TSA ? tsaFetch(url, init) : real(url, init)));
    const t = await tenant();
    const d = await draft(t);
    await runInDurableObject(env.TENANTS.getByName(t.id), (instance) => {
      const target = instance as any;
      target.env = { ...target.env, PDF_SIGNING: "doc-timestamp", TSA_URL: TSA };
    });
    for (const token of await send(t, d.id)) await signAll(token);
    const pdf = new Uint8Array(await (await t.call(`/contracts/${d.id}/documents/${d.documentIds[0]}/final.pdf`)).arrayBuffer());
    const text = new TextDecoder("latin1").decode(pdf);
    expect(text).toContain("/SubFilter /ETSI.RFC3161");
    expect(text).toContain("/Type /DocTimeStamp");
    const [, a, b, c, dd] = /\/ByteRange \[ (\d+) (\d+) (\d+) (\d+)/.exec(text)!.map(Number);
    expect([a, c + dd]).toEqual([0, pdf.length]);
    const covered = new Uint8Array(b + dd);
    covered.set(pdf.subarray(0, b), 0);
    covered.set(pdf.subarray(c, c + dd), b);
    const padded = Uint8Array.from(text.slice(b + 1, c - 1).match(/../g)!.map((x) => parseInt(x, 16)));
    const token = new pkijs.ContentInfo({ schema: asn1js.fromBER(padded.buffer).result });
    const tst = pkijs.TSTInfo.fromBER(new pkijs.SignedData({ schema: token.content }).encapContentInfo.eContent!.getValue());
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", covered));
    expect([...new Uint8Array(tst.messageImprint.hashedMessage.getValue())]).toEqual([...digest]);
    const concluded = (await t.ok(`/contracts/${d.id}/audit`)).events.find((e: any) => e.type === "contract.concluded");
    expect(JSON.parse(concluded.detail).documents[0].pades.level).toBe("DocTimeStamp");
  });
  it("没开（默认）：成品照旧不带电子签名", async () => {
    const t = await tenant();
    const d = await draft(t);
    for (const token of await send(t, d.id)) await signAll(token);
    const pdf = new TextDecoder("latin1").decode(await (await t.call(`/contracts/${d.id}/documents/${d.documentIds[0]}/final.pdf`)).arrayBuffer());
    expect(pdf).not.toContain("/ByteRange");
  });
});
