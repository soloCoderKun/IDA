// 测试用的自签证书和假 TSA（只在测试和 scripts/pades-demo.ts 里用；密钥现生成，不落盘进仓库）。
import * as asn1js from "asn1js";
import * as pkijs from "pkijs";

const RSA = { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" };
const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b)));
const pem = (label: string, der: ArrayBuffer | Uint8Array) =>
  `-----BEGIN ${label}-----\n${b64(der).replace(/(.{64})/g, "$1\n").trim()}\n-----END ${label}-----\n`;

export interface TestCert {
  cert: pkijs.Certificate;
  der: Uint8Array;
  certPem: string;
  keyPkcs8: string; // base64
  privateKey: CryptoKey;
}

/** 自签证书。tsa=true 时给 timeStamping 扩展用途（critical），否则给文档签名用途。 */
export async function makeCert(commonName: string, opts: { tsa?: boolean } = {}): Promise<TestCert> {
  const keys = (await crypto.subtle.generateKey(RSA, true, ["sign", "verify"])) as CryptoKeyPair;
  const cert = new pkijs.Certificate();
  cert.version = 2;
  cert.serialNumber = new asn1js.Integer({ value: Math.floor(Math.random() * 1e9) + 1 });
  const name = [
    new pkijs.AttributeTypeAndValue({ type: "2.5.4.6", value: new asn1js.PrintableString({ value: "JP" }) }),
    new pkijs.AttributeTypeAndValue({ type: "2.5.4.10", value: new asn1js.Utf8String({ value: "Alpha Sign TEST" }) }),
    new pkijs.AttributeTypeAndValue({ type: "2.5.4.3", value: new asn1js.Utf8String({ value: commonName }) }),
  ];
  cert.issuer.typesAndValues = name;
  cert.subject.typesAndValues = name;
  cert.notBefore.value = new Date(Date.now() - 86400_000);
  cert.notAfter.value = new Date(Date.now() + 2 * 365 * 86400_000);
  const keyUsage = new asn1js.BitString({ valueHex: new Uint8Array([opts.tsa ? 0xc0 : 0xc0]).buffer, unusedBits: 6 }); // digitalSignature | nonRepudiation
  const eku = opts.tsa ? ["1.3.6.1.5.5.7.3.8"] : ["1.3.6.1.5.5.7.3.36", "1.3.6.1.4.1.311.10.3.12"];
  cert.extensions = [
    new pkijs.Extension({ extnID: "2.5.29.19", critical: true, extnValue: new pkijs.BasicConstraints({ cA: false }).toSchema().toBER(), parsedValue: new pkijs.BasicConstraints({ cA: false }) }),
    new pkijs.Extension({ extnID: "2.5.29.15", critical: true, extnValue: keyUsage.toBER() }),
    new pkijs.Extension({
      extnID: "2.5.29.37",
      critical: !!opts.tsa,
      extnValue: new pkijs.ExtKeyUsage({ keyPurposes: eku }).toSchema().toBER(),
    }),
  ];
  await cert.subjectPublicKeyInfo.importKey(keys.publicKey);
  await cert.sign(keys.privateKey, "SHA-256");
  const der = new Uint8Array(cert.toSchema(true).toBER());
  const pkcs8 = (await crypto.subtle.exportKey("pkcs8", keys.privateKey)) as ArrayBuffer;
  return { cert, der, certPem: pem("CERTIFICATE", der), keyPkcs8: b64(pkcs8), privateKey: keys.privateKey };
}

/** 假 TSA：按 RFC 3161 回 TimeStampResp（granted），用给定证书签。 */
export function fakeTsa(tsa: TestCert, calls: { count: number } = { count: 0 }): typeof fetch {
  return (async (_url: RequestInfo | URL, init?: RequestInit) => {
    calls.count++;
    const body = new Uint8Array(await new Response(init!.body as BodyInit).arrayBuffer());
    const req = pkijs.TimeStampReq.fromBER(body);
    const tst = new pkijs.TSTInfo({
      version: 1,
      policy: "1.3.6.1.4.1.99999.1",
      messageImprint: req.messageImprint,
      serialNumber: new asn1js.Integer({ value: Date.now() % 1e9 }),
      genTime: new Date(),
      ...(req.nonce ? { nonce: req.nonce } : {}),
    });
    const tstDer = tst.toSchema().toBER();
    const digest = await crypto.subtle.digest("SHA-256", tstDer);
    const certHash = new Uint8Array(await crypto.subtle.digest("SHA-256", tsa.der));
    const signedData = new pkijs.SignedData({
      version: 3,
      encapContentInfo: new pkijs.EncapsulatedContentInfo({ eContentType: pkijs.id_eContentType_TSTInfo, eContent: new asn1js.OctetString({ valueHex: tstDer }) }),
      signerInfos: [
        new pkijs.SignerInfo({
          version: 1,
          sid: new pkijs.IssuerAndSerialNumber({ issuer: tsa.cert.issuer, serialNumber: tsa.cert.serialNumber }),
          signedAttrs: new pkijs.SignedAndUnsignedAttributes({
            type: 0,
            attributes: [
              new pkijs.Attribute({ type: "1.2.840.113549.1.9.3", values: [new asn1js.ObjectIdentifier({ value: pkijs.id_eContentType_TSTInfo })] }),
              new pkijs.Attribute({ type: "1.2.840.113549.1.9.4", values: [new asn1js.OctetString({ valueHex: digest })] }),
              new pkijs.Attribute({
                type: "1.2.840.113549.1.9.16.2.47",
                values: [new asn1js.Sequence({ value: [new asn1js.Sequence({ value: [new asn1js.Sequence({ value: [new asn1js.OctetString({ valueHex: certHash })] })] })] })],
              }),
            ],
          }),
        }),
      ],
      certificates: [tsa.cert],
    });
    // pkijs 会把 eContent 改成分段（constructed）的 OCTET STRING，严格的解析器不认；签之前换回普通的。
    signedData.encapContentInfo.eContent = new asn1js.OctetString({ valueHex: tstDer });
    await signedData.sign(tsa.privateKey, 0, "SHA-256");
    const token = new pkijs.ContentInfo({ contentType: pkijs.ContentInfo.SIGNED_DATA, content: signedData.toSchema(true) });
    const resp = new pkijs.TimeStampResp({ status: new pkijs.PKIStatusInfo({ status: 0 }), timeStampToken: token });
    return new Response(resp.toSchema().toBER(), { headers: { "Content-Type": "application/timestamp-reply" } });
  }) as typeof fetch;
}
