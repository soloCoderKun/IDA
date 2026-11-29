// 成品 PDF 的电子签名（PAdES，事業者署名型：由本服务以自己的证书签）与 RFC 3161 时间戳。
// - 签名：CMS SignedData（detached，SubFilter ETSI.CAdES.detached），带 signingCertificateV2 → PAdES B-B
// - 时间戳：对签名值向 TSA 要时间戳，放进 unsigned attribute signatureTimeStampToken → PAdES B-T
// 私钥在哪里签由 DocumentSigner 决定：现在是 Worker secret 里的密钥（预览用自签证书）；
// 正式的 AATL 证书私钥必须放在 HSM 里，届时换成调用远程签名服务的实现，这里的其余部分不变。
import * as asn1js from "asn1js";
import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNumber, PDFString } from "pdf-lib";
import * as pkijs from "pkijs";
import { type Env, Fault, need } from "./core";

const OID = {
  data: "1.2.840.113549.1.7.1",
  signedData: "1.2.840.113549.1.7.2",
  contentType: "1.2.840.113549.1.9.3",
  messageDigest: "1.2.840.113549.1.9.4",
  signingCertificateV2: "1.2.840.113549.1.9.16.2.47",
  signatureTimeStampToken: "1.2.840.113549.1.9.16.2.14",
  sha256: "2.16.840.1.101.3.4.2.1",
  sha256WithRSA: "1.2.840.113549.1.1.11",
};
/** /Contents 预留的字节数（十六进制要两倍）。证书链＋时间戳一般 6–10 KB。 */
const RESERVED = 24_000;
const BYTE_RANGE_PLACEHOLDER = "[ 0 9999999999 9999999999 9999999999 ]";

export interface DocumentSigner {
  /** 签名证书在前，后面是中间证书（DER）。 */
  certificates: Uint8Array[];
  /** 对 DER 编码的 signedAttrs 做 SHA256withRSA，返回签名值。 */
  sign(data: Uint8Array): Promise<Uint8Array>;
}
export interface SignOptions {
  signer: DocumentSigner;
  /** 设了就必须拿到时间戳，否则抛错（由调用方稍后重试）。 */
  tsaUrl?: string;
  reason: string;
  name: string;
  location?: string;
  fetcher?: typeof fetch;
  now?: Date;
}
export interface SignResult {
  bytes: Uint8Array;
  level: "B-B" | "B-T";
  timestamp: string | null;
  certificateSha256: string;
}

const sha256 = async (data: Uint8Array) => new Uint8Array(await crypto.subtle.digest("SHA-256", data));
const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
const alg = (id: string, params = true) =>
  new pkijs.AlgorithmIdentifier({ algorithmId: id, ...(params ? { algorithmParams: new asn1js.Null() } : {}) });
const sameBytes = (a: ArrayBuffer | Uint8Array, b: ArrayBuffer | Uint8Array) => {
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  return x.length === y.length && x.every((v, i) => v === y[i]);
};

export function pemToDer(pem: string): Uint8Array[] {
  return [...pem.matchAll(/-----BEGIN CERTIFICATE-----([\s\S]+?)-----END CERTIFICATE-----/g)].map((m) =>
    Uint8Array.from(atob(m[1].replace(/\s+/g, "")), (c) => c.charCodeAt(0)),
  );
}

/** Worker secret 里的 PKCS#8 私钥（base64 或 PEM）＋ PEM 证书链。预览环境用自签证书。 */
export async function localSigner(keyText: string, certPem: string): Promise<DocumentSigner> {
  const body = keyText.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const certificates = pemToDer(certPem);
  need(certificates.length, 503, "signing_cert_missing");
  return {
    certificates,
    sign: async (data) => new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, data)),
  };
}

/**
 * 成品的封印方式（PDF_SIGNING）：
 * - off：不加（默认）
 * - doc-timestamp：只加文档时间戳（需要 TSA_URL；不需要私钥）
 * - local：本服务的证书签名（PAdES；TSA_URL 有就加时间戳 → B-T）。私钥在 Worker secret，只用于预览／测试
 */
export type Sealing =
  | { mode: "doc-timestamp"; tsaUrl: string }
  | { mode: "local"; signer: DocumentSigner; tsaUrl?: string };
export async function sealingFromEnv(env: Env): Promise<Sealing | null> {
  const mode = env.PDF_SIGNING ?? "off";
  if (mode === "off") return null;
  if (mode === "doc-timestamp") {
    need(env.TSA_URL, 503, "tsa_not_configured");
    return { mode, tsaUrl: env.TSA_URL };
  }
  need(mode === "local", 503, "pdf_signing_mode_unknown");
  need(env.SIGNING_KEY && env.SIGNING_CERT, 503, "signing_key_not_configured");
  return { mode, signer: await localSigner(env.SIGNING_KEY, env.SIGNING_CERT), tsaUrl: env.TSA_URL || undefined };
}

function signingCertificateV2(cert: pkijs.Certificate, certHash: Uint8Array) {
  // SigningCertificateV2 { certs SEQUENCE OF ESSCertIDv2 { certHash, issuerSerial { GeneralNames(directoryName), serial } } }
  const issuerSerial = new asn1js.Sequence({
    value: [
      new asn1js.Sequence({
        value: [new asn1js.Constructed({ idBlock: { tagClass: 3, tagNumber: 4 }, value: [cert.issuer.toSchema()] })],
      }),
      cert.serialNumber,
    ],
  });
  return new asn1js.Sequence({
    value: [new asn1js.Sequence({ value: [new asn1js.Sequence({ value: [new asn1js.OctetString({ valueHex: certHash }), issuerSerial] })] })],
  });
}

/** 向 TSA 要 RFC 3161 时间戳，核对印记和 nonce 后返回 TimeStampToken（ContentInfo）。 */
export async function requestTimestamp(url: string, signature: Uint8Array, fetcher: typeof fetch = fetch) {
  return timestampDigest(url, await sha256(signature), fetcher);
}
/** 对给定的 SHA-256 摘要要时间戳。 */
export async function timestampDigest(url: string, imprint: Uint8Array, fetcher: typeof fetch = fetch) {
  const nonce = crypto.getRandomValues(new Uint8Array(8));
  nonce[0] &= 0x7f;
  const request = new pkijs.TimeStampReq({
    version: 1,
    messageImprint: new pkijs.MessageImprint({ hashAlgorithm: alg(OID.sha256), hashedMessage: new asn1js.OctetString({ valueHex: imprint }) }),
    nonce: new asn1js.Integer({ valueHex: nonce }),
    certReq: true,
  });
  const response = await fetcher(url, {
    method: "POST",
    headers: { "Content-Type": "application/timestamp-query", Accept: "application/timestamp-reply" },
    body: request.toSchema().toBER(),
    signal: AbortSignal.timeout(15_000),
  });
  need(response.ok, 502, "tsa_http_error", { status: response.status });
  const reply = pkijs.TimeStampResp.fromBER(await response.arrayBuffer());
  need(reply.status.status <= 1 && reply.timeStampToken, 502, "tsa_rejected", { status: reply.status.status });
  const token = reply.timeStampToken;
  const signed = new pkijs.SignedData({ schema: token.content });
  const tst = pkijs.TSTInfo.fromBER(signed.encapContentInfo.eContent!.getValue());
  need(sameBytes(tst.messageImprint.hashedMessage.getValue(), imprint), 502, "tsa_imprint_mismatch");
  need(tst.nonce && sameBytes(tst.nonce.valueBlock.valueHexView, new asn1js.Integer({ valueHex: nonce }).valueBlock.valueHexView), 502, "tsa_nonce_mismatch");
  return { token, time: tst.genTime.toISOString() };
}

async function buildCms(digest: Uint8Array, options: SignOptions) {
  const certs = options.signer.certificates.map((der) => pkijs.Certificate.fromBER(der));
  const [cert] = certs;
  const certHash = await sha256(options.signer.certificates[0]);
  const signerInfo = new pkijs.SignerInfo({
    version: 1,
    sid: new pkijs.IssuerAndSerialNumber({ issuer: cert.issuer, serialNumber: cert.serialNumber }),
    digestAlgorithm: alg(OID.sha256),
    signatureAlgorithm: alg(OID.sha256WithRSA),
    // PAdES 不放 signing-time（时间以 /M 和时间戳为准）。
    signedAttrs: new pkijs.SignedAndUnsignedAttributes({
      type: 0,
      attributes: [
        new pkijs.Attribute({ type: OID.contentType, values: [new asn1js.ObjectIdentifier({ value: OID.data })] }),
        new pkijs.Attribute({ type: OID.messageDigest, values: [new asn1js.OctetString({ valueHex: digest })] }),
        new pkijs.Attribute({ type: OID.signingCertificateV2, values: [signingCertificateV2(cert, certHash)] }),
      ],
    }),
  });
  // 签的是 signedAttrs 的 DER（标签换成 SET）。
  const attrs = new Uint8Array(signerInfo.signedAttrs!.toSchema().toBER());
  attrs[0] = 0x31;
  const signature = await options.signer.sign(attrs);
  signerInfo.signature = new asn1js.OctetString({ valueHex: signature });
  let timestamp: string | null = null;
  if (options.tsaUrl) {
    const { token, time } = await requestTimestamp(options.tsaUrl, signature, options.fetcher);
    timestamp = time;
    signerInfo.unsignedAttrs = new pkijs.SignedAndUnsignedAttributes({
      type: 1,
      attributes: [new pkijs.Attribute({ type: OID.signatureTimeStampToken, values: [token.toSchema()] })],
    });
  }
  const signedData = new pkijs.SignedData({
    version: 1,
    digestAlgorithms: [alg(OID.sha256)],
    encapContentInfo: new pkijs.EncapsulatedContentInfo({ eContentType: OID.data }),
    certificates: certs,
    signerInfos: [signerInfo],
  });
  const info = new pkijs.ContentInfo({ contentType: OID.signedData, content: signedData.toSchema(true) });
  return { der: new Uint8Array(info.toSchema().toBER()), timestamp, certificateSha256: hex(certHash) };
}

/** 在 PDF 里加一个不可见的签名域，按 ByteRange 算摘要，把 contents(digest) 的 DER 填进 /Contents。整份重新保存（不是增量）。 */
async function embed(
  pdf: PDFDocument,
  entries: Record<string, string>,
  fill: (sig: PDFDict) => void,
  contents: (digest: Uint8Array) => Promise<Uint8Array>,
) {
  const { context } = pdf;
  const sig = context.obj(entries) as PDFDict;
  sig.set(PDFName.of("ByteRange"), PDFArray.withContext(context));
  const range = sig.lookup(PDFName.of("ByteRange"), PDFArray);
  for (const n of [0, 9999999999, 9999999999, 9999999999]) range.push(PDFNumber.of(n));
  sig.set(PDFName.of("Contents"), PDFHexString.of("0".repeat(RESERVED * 2)));
  fill(sig);
  const sigRef = context.register(sig);
  const page = pdf.getPage(0);
  const widget = context.obj({
    Type: "Annot",
    Subtype: "Widget",
    FT: "Sig",
    Rect: [0, 0, 0, 0],
    F: 132, // Print | Locked
    P: page.ref,
  });
  widget.set(PDFName.of("V"), sigRef);
  widget.set(PDFName.of("T"), PDFHexString.fromText(entries.Type === "DocTimeStamp" ? "AlphaSignTimestamp" : "AlphaSign"));
  const widgetRef = context.register(widget);
  page.node.addAnnot(widgetRef);
  const form = pdf.catalog.getOrCreateAcroForm();
  form.addField(widgetRef);
  form.dict.set(PDFName.of("SigFlags"), PDFNumber.of(3));

  const bytes = await pdf.save({ useObjectStreams: false, updateFieldAppearances: false });
  const text = new TextDecoder("latin1").decode(bytes);
  const rangeAt = text.lastIndexOf(BYTE_RANGE_PLACEHOLDER);
  const contentsAt = text.lastIndexOf(`<${"0".repeat(RESERVED * 2)}>`);
  if (rangeAt < 0 || contentsAt < 0) throw new Fault(500, "signature_placeholder_missing");
  const gapStart = contentsAt;
  const gapEnd = contentsAt + RESERVED * 2 + 2;
  const ranges = [0, gapStart, gapEnd, bytes.length - gapEnd];
  const rangeText = `[ ${ranges.join(" ")} ]`.padEnd(BYTE_RANGE_PLACEHOLDER.length, " ");
  bytes.set(new TextEncoder().encode(rangeText), rangeAt);
  const signedPart = new Uint8Array(ranges[1] + ranges[3]);
  signedPart.set(bytes.subarray(0, gapStart), 0);
  signedPart.set(bytes.subarray(gapEnd), gapStart);
  const der = await contents(await sha256(signedPart));
  need(der.length <= RESERVED, 500, "signature_too_large");
  bytes.set(new TextEncoder().encode(hex(der)), gapStart + 1);
  return bytes;
}

/** 给（已经盖好手写签名的）PDF 加一个不可见的签名域并签名（PAdES B-B／B-T，需要签名私钥）。 */
export async function signPdf(pdf: PDFDocument, options: SignOptions): Promise<SignResult> {
  let meta = { timestamp: null as string | null, certificateSha256: "" };
  const bytes = await embed(
    pdf,
    { Type: "Sig", Filter: "Adobe.PPKLite", SubFilter: "ETSI.CAdES.detached" },
    (sig) => {
      sig.set(PDFName.of("M"), PDFString.fromDate(options.now ?? new Date()));
      sig.set(PDFName.of("Name"), PDFHexString.fromText(options.name));
      sig.set(PDFName.of("Reason"), PDFHexString.fromText(options.reason));
      if (options.location) sig.set(PDFName.of("Location"), PDFHexString.fromText(options.location));
    },
    async (digest) => {
      const cms = await buildCms(digest, options);
      meta = { timestamp: cms.timestamp, certificateSha256: cms.certificateSha256 };
      return cms.der;
    },
  );
  return { bytes, level: options.tsaUrl ? "B-T" : "B-B", ...meta };
}

/**
 * 文档时间戳（PAdES 的 DocTimeStamp，/SubFilter /ETSI.RFC3161）：/Contents 直接是 TSA 的 TimeStampToken，
 * 证明这份成品在这个时刻已经存在且之后没被改过。不需要我们自己的签名私钥——正式环境的最小方案（用认定 TSA）。
 */
export async function timestampPdf(pdf: PDFDocument, options: { tsaUrl: string; fetcher?: typeof fetch }) {
  let time = "";
  const bytes = await embed(
    pdf,
    { Type: "DocTimeStamp", Filter: "Adobe.PPKLite", SubFilter: "ETSI.RFC3161" },
    () => {},
    async (digest) => {
      const stamp = await timestampDigest(options.tsaUrl, digest, options.fetcher);
      time = stamp.time;
      return new Uint8Array(stamp.token.toSchema().toBER());
    },
  );
  return { bytes, level: "DocTimeStamp" as const, timestamp: time, certificateSha256: null };
}
