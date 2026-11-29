// 自托管字体（node scripts/fonts.mjs）。不让访客的 IP 发给 Google：从 Google Fonts 取一次，放进 public/fonts。
// - 欧文（EB Garamond / Inter）：latin 子集原样
// - 日文（Zen Old Mincho）、中文（Noto Serif SC）：只取页面上实际出现的字（text= 参数）
// 改了文案、出现新的汉字或假名后要重新运行，否则缺的字会落到系统字体。字体均为 SIL Open Font License 1.1。
import { createHash } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { SITE } from "../src/site/i18n.ts";
import { PRIVACY, TERMS } from "../src/site/legal.ts";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const OUT = here("../public/fonts/");
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const css = (q) =>
  fetch(`https://fonts.googleapis.com/css2?${q}&display=swap`, { headers: { "user-agent": UA } }).then((r) => {
    if (!r.ok) throw new Error(`${r.status} ${q.slice(0, 80)}`);
    return r.text();
  });
const textOf = (lang) => JSON.stringify([SITE[lang], PRIVACY[lang], TERMS[lang]]) + "日本語中文";
const cjk = (s) => [...new Set([...s].filter((c) => c.codePointAt(0) >= 0x2e80))].sort().join("");
const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join("") + "〜・「」、。（）";

const FAMILIES = [
  ["EB Garamond", "EB+Garamond:ital,wght@0,400;1,400", "latin", null],
  ["Inter", "Inter:wght@400;500", "latin", null],
  ["Zen Old Mincho", "Zen+Old+Mincho:wght@400", "ja", ascii + cjk(textOf("ja"))],
  ["Noto Serif SC", "Noto+Serif+SC:wght@400", "zh", ascii + cjk(textOf("zh"))],
];

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const files = new Map();
const faces = { latin: [], ja: [], zh: [] };
let total = 0;
for (const [name, q, scope, text] of FAMILIES) {
  const sheet = await css(`family=${q}${text ? `&text=${encodeURIComponent(text)}` : ""}`);
  for (const [, subset, body] of sheet.matchAll(/(?:\/\* ([\w-]+) \*\/\s*)?@font-face \{([^}]+)\}/g)) {
    if (!text && subset !== "latin") continue;
    const url = /url\(([^)]+)\)/.exec(body)[1];
    const style = /font-style: (\w+)/.exec(body)[1];
    const weight = /font-weight: (\d+)/.exec(body)[1];
    const range = /unicode-range: ([^;]+);/.exec(body)?.[1];
    if (!files.has(url)) {
      const buf = Buffer.from(await (await fetch(url, { headers: { "user-agent": UA } })).arrayBuffer());
      const file = `${name.toLowerCase().replace(/ /g, "-")}-${weight}${style === "italic" ? "i" : ""}-${createHash("sha256").update(buf).digest("hex").slice(0, 8)}.woff2`;
      writeFileSync(OUT + file, buf);
      files.set(url, file);
      total += buf.length;
      console.log(file, (buf.length / 1024).toFixed(1) + " KiB");
    }
    faces[scope].push(
      `@font-face{font-family:"${name}";font-style:${style};font-weight:${weight};font-display:swap;src:url(/fonts/${files.get(url)}) format("woff2");${range && !text ? `unicode-range:${range};` : ""}}`,
    );
  }
}
const names = [...new Set(files.values())];
writeFileSync(
  here("../src/site/fonts.gen.ts"),
  `// scripts/fonts.mjs 生成，不要手改。字体均为 SIL Open Font License 1.1。\n` +
    `export const FONT_CSS = ${JSON.stringify({ latin: faces.latin.join(""), ja: faces.ja.join(""), zh: faces.zh.join("") }, null, 1)};\n` +
    `export const FONT_PRELOAD: string[] = ${JSON.stringify(names.filter((f) => /^(eb-garamond-400-|inter-400-)/.test(f)).map((f) => `/fonts/${f}`))};\n`,
);
console.log("total", (total / 1024).toFixed(1) + " KiB");
