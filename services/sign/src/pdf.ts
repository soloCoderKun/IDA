import {
  LineCapStyle,
  LineJoinStyle,
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  type PDFObject,
  StandardFonts,
  degrees,
  rgb,
  PDFStream,
  lineTo,
  moveTo,
  popGraphicsState,
  pushGraphicsState,
  setLineCap,
  setLineJoin,
  setLineWidth,
  setStrokingRgbColor,
  stroke,
} from "pdf-lib";
import { Fault, need } from "./core";

// 出现这些键就拒收：脚本、外部程序、附件、富媒体、动态表单。
const FORBIDDEN = ["JS", "JavaScript", "Launch", "EmbeddedFile", "EmbeddedFiles", "RichMedia", "XFA"];

function scan(object: PDFObject, depth = 0): string | null {
  if (depth > 40) return "nesting_too_deep";
  if (object instanceof PDFStream) return scan(object.dict, depth + 1);
  if (object instanceof PDFArray) {
    for (const item of object.asArray()) {
      const hit = scan(item, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  if (!(object instanceof PDFDict)) return null;
  if (object.get(PDFName.of("FT")) === PDFName.of("Sig") && object.has(PDFName.of("V")))
    return "existing_signature";
  for (const [key, value] of object.entries()) {
    const name = key.decodeText();
    if (FORBIDDEN.includes(name)) return name;
    if (name === "S" && value instanceof PDFName && FORBIDDEN.includes(value.decodeText()))
      return value.decodeText();
    const hit = scan(value, depth + 1);
    if (hit) return hit;
  }
  return null;
}

export async function inspectPdf(bytes: Uint8Array) {
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, 1024));
  need(head.includes("%PDF-"), 422, "not_a_pdf");
  let pdf: PDFDocument;
  try {
    pdf = await PDFDocument.load(bytes, { updateMetadata: false });
  } catch (cause) {
    if (cause instanceof Error && /encrypted/i.test(cause.message))
      throw new Fault(422, "pdf_encrypted");
    throw new Fault(422, "pdf_unreadable");
  }
  for (const [, object] of pdf.context.enumerateIndirectObjects()) {
    const hit = scan(object);
    // 已有电子签名的文件重新保存会让原签名失效，所以不收。
    if (hit === "existing_signature") throw new Fault(422, "pdf_already_signed");
    if (hit) throw new Fault(422, "pdf_has_active_content", { found: hit });
  }
  let pageCount = 0;
  try {
    pageCount = pdf.getPageCount();
    for (const page of pdf.getPages()) page.getSize();
  } catch {
    throw new Fault(422, "pdf_unreadable");
  }
  need(pageCount >= 1, 422, "pdf_unreadable");
  return { pageCount };
}

export type Point = [number, number];
export interface Ink {
  aspect: number; // 签名板 宽 ÷ 高
  strokes: Point[][]; // 每点是签名板上的 0..1 比例
}
export interface Mark {
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
  ink: Ink;
}

/** 签名框坐标是「看到的页面」上的 0..1 比例（左上为原点），换算成 PDF 自己的坐标，含旋转页。 */
export function toPdfPoint(
  box: { x: number; y: number; width: number; height: number },
  rotation: number,
  u: number,
  v: number,
): Point {
  switch (((rotation % 360) + 360) % 360) {
    case 90:
      return [box.x + v * box.width, box.y + u * box.height];
    case 180:
      return [box.x + (1 - u) * box.width, box.y + v * box.height];
    case 270:
      return [box.x + (1 - v) * box.width, box.y + (1 - u) * box.height];
    default:
      return [box.x + u * box.width, box.y + (1 - v) * box.height];
  }
}

function inkBounds(ink: Ink) {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const line of ink.strokes)
    for (const [px, py] of line) {
      left = Math.min(left, px * ink.aspect);
      right = Math.max(right, px * ink.aspect);
      top = Math.min(top, py);
      bottom = Math.max(bottom, py);
    }
  return { left, top, width: Math.max(right - left, 1e-3), height: Math.max(bottom - top, 1e-3) };
}

/** 笔画总长度（以签名板高度为 1）。用来挡掉空白或只点一下的签名。 */
export function inkLength(ink: Ink) {
  let total = 0;
  for (const line of ink.strokes)
    for (let i = 1; i < line.length; i++)
      total += Math.hypot(
        (line[i][0] - line[i - 1][0]) * ink.aspect,
        line[i][1] - line[i - 1][1],
      );
  return total;
}

export async function sealPdf(source: ArrayBuffer, marks: Mark[], title: string) {
  const pdf = await stampPdf(source, marks, title);
  return pdf.save({ updateFieldAppearances: false });
}

/** 把手写签名画进 PDF，返回还没保存的文档（要加电子签名时由 pades.ts 接着签、保存）。 */
export async function stampPdf(source: ArrayBuffer, marks: Mark[], title: string, options: { demo?: boolean } = {}) {
  const pdf = await PDFDocument.load(source, { updateMetadata: false });
  if (options.demo) await demoFooter(pdf);
  for (const mark of marks) {
    const page = pdf.getPage(mark.page - 1);
    const crop = page.getCropBox();
    const media = page.getMediaBox();
    const x = Math.max(crop.x, media.x);
    const y = Math.max(crop.y, media.y);
    const box = {
      x,
      y,
      width: Math.min(crop.x + crop.width, media.x + media.width) - x,
      height: Math.min(crop.y + crop.height, media.y + media.height) - y,
    };
    const rotation = page.getRotation().angle;
    const sideways = Math.abs(rotation % 180) === 90;
    const seenWidth = sideways ? box.height : box.width;
    const seenHeight = sideways ? box.width : box.height;
    const frameWidth = mark.width * seenWidth;
    const frameHeight = mark.height * seenHeight;
    const bounds = inkBounds(mark.ink);
    const scale = Math.min(
      (frameWidth * 0.9) / bounds.width,
      (frameHeight * 0.9) / bounds.height,
    );
    const left = mark.x * seenWidth + (frameWidth - bounds.width * scale) / 2;
    const top = mark.y * seenHeight + (frameHeight - bounds.height * scale) / 2;
    const at = ([px, py]: Point) =>
      toPdfPoint(
        box,
        rotation,
        (left + (px * mark.ink.aspect - bounds.left) * scale) / seenWidth,
        (top + (py - bounds.top) * scale) / seenHeight,
      );
    const pen = Math.min(2, Math.max(0.8, frameHeight / 30));
    page.pushOperators(
      pushGraphicsState(),
      setStrokingRgbColor(0.07, 0.09, 0.16),
      setLineWidth(pen),
      setLineCap(LineCapStyle.Round),
      setLineJoin(LineJoinStyle.Round),
    );
    for (const line of mark.ink.strokes) {
      const points = line.map(at);
      if (points.length === 1) points.push([points[0][0] + 0.01, points[0][1]]);
      page.pushOperators(
        moveTo(points[0][0], points[0][1]),
        ...points.slice(1).map(([px, py]) => lineTo(px, py)),
        stroke(),
      );
    }
    page.pushOperators(popGraphicsState());
  }
  pdf.setTitle(title);
  pdf.setModificationDate(new Date());
  return pdf;
}

/** 演示环境的成品：每页底部写一行「演示、无法律效力」（标准字体只有拉丁字母，所以用英文）。 */
async function demoFooter(pdf: PDFDocument) {
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const text = "Alpha Sign DEMO - test signature and timestamp only, no legal effect";
  for (const page of pdf.getPages()) {
    const box = page.getCropBox();
    page.drawText(text, { x: box.x + 18, y: box.y + 10, size: 7, font, color: rgb(0.55, 0.35, 0.3), rotate: degrees(0) });
  }
}
