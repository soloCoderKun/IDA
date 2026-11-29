// 本地验证 PAdES：生成测试证书和假 TSA，签一份 PDF，再做一份改过的。用 pyHanko / pdfsig / Adobe 打开检查。
// npx esbuild scripts/pades-demo.ts --bundle --platform=node --format=esm --outfile=<tmp>/demo.mjs && node <tmp>/demo.mjs <outdir>
import { writeFileSync } from "node:fs";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { fakeTsa, makeCert } from "../test/pki";
import { localSigner, signPdf, timestampPdf } from "../src/pades";
import { stampPdf } from "../src/pdf";

const out = process.argv[2] ?? ".";
const signerCert = await makeCert("Alpha Sign Document Signing (TEST)");
const tsaCert = await makeCert("Alpha Sign Test TSA", { tsa: true });
const doc = await PDFDocument.create();
const font = await doc.embedFont(StandardFonts.Helvetica);
const page = doc.addPage([595, 842]);
page.drawText("Service Agreement (PAdES test)", { x: 60, y: 760, size: 22, font });
page.drawText("Signed by Alpha Sign with a self-signed TEST certificate.", { x: 60, y: 720, size: 12, font });
const source = await doc.save();
const ink = { aspect: 3, strokes: [[[0.1, 0.5], [0.3, 0.2], [0.5, 0.8], [0.7, 0.3], [0.9, 0.6]] as [number, number][]] };
const stamped = await stampPdf(source.buffer as ArrayBuffer, [{ page: 1, x: 0.1, y: 0.78, width: 0.3, height: 0.08, ink }], "PAdES test");
const signed = await signPdf(stamped, {
  signer: await localSigner(signerCert.keyPkcs8, signerCert.certPem),
  tsaUrl: "https://tsa.test/",
  fetcher: fakeTsa(tsaCert),
  name: "Alpha Sign",
  reason: "Alpha Sign: all signatures completed / 全員の署名完了",
  location: "https://preview-sign.attention-alpha.com",
});
writeFileSync(`${out}/signed.pdf`, signed.bytes);
writeFileSync(`${out}/signer.pem`, signerCert.certPem);
writeFileSync(`${out}/tsa.pem`, tsaCert.certPem);
// 改一个字节（正文里的一个字母）：签名应失效
const tampered = signed.bytes.slice();
const text = new TextDecoder("latin1").decode(tampered);
const at = text.indexOf("Helvetica");
tampered[at] = "h".charCodeAt(0);
writeFileSync(`${out}/tampered.pdf`, tampered);
// 签名后再追加一次增量更新（加一页）：签名本身仍有效，但覆盖范围不是整份
const later = await PDFDocument.load(signed.bytes, { updateMetadata: false });
later.addPage();
writeFileSync(`${out}/appended.pdf`, await later.save({ useObjectStreams: false }));
// 文档时间戳（不需要私钥）
const forStamp = await stampPdf(source.buffer as ArrayBuffer, [{ page: 1, x: 0.1, y: 0.78, width: 0.3, height: 0.08, ink }], "DocTimeStamp test");
writeFileSync(`${out}/doc-timestamp.pdf`, (await timestampPdf(forStamp, { tsaUrl: "https://tsa.test/", fetcher: fakeTsa(tsaCert) })).bytes);
console.log(JSON.stringify({ level: signed.level, timestamp: signed.timestamp, size: signed.bytes.length }));
