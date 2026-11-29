// 把 pdf.js（含日文 CMap、字体、图像解码）放到 public/vendor，由本服务自己提供，不引外部 CDN。
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const from = join(root, "node_modules/pdfjs-dist");
const to = join(root, "public/vendor/pdfjs");
rmSync(to, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
for (const file of ["pdf.min.mjs", "pdf.worker.min.mjs"])
  cpSync(join(from, "legacy/build", file), join(to, file));
for (const dir of ["cmaps", "standard_fonts", "wasm", "iccs"])
  cpSync(join(from, dir), join(to, dir), { recursive: true });
cpSync(join(from, "LICENSE"), join(to, "LICENSE"));
console.log("pdf.js → public/vendor/pdfjs");
