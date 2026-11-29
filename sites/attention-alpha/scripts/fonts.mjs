// フォントを自前で配信するための生成スクリプト（node scripts/fonts.mjs）。
// 訪問者の IP を Google に送らないため、Google Fonts から一度だけ取得して Worker の静的アセットにする。
// - 欧文（EB Garamond / Inter）は latin サブセットをそのまま
// - 和文・中文（Zen Old Mincho / Noto Serif SC）はページで実際に使う文字だけに絞る（text= パラメータ）
// 文案を変えて新しい漢字が増えたら、このスクリプトを再実行すること（足りない字は system フォントで表示される）。
// フォントはすべて SIL Open Font License 1.1。
import { writeFileSync, readFileSync, mkdirSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { HOME, COMMON } from "../src/i18n.js";
import { PRIVACY, CONTACT, TOPICS } from "../src/i18n-doc.js";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const OUT = here("../src/assets/fonts/");
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const css = (q) => fetch(`https://fonts.googleapis.com/css2?${q}&display=swap`, { headers: { "user-agent": UA } }).then((r) => { if (!r.ok) throw new Error(`${r.status} ${q.slice(0, 80)}`); return r.text(); });

const templates = ["home.html", "doc.html"].map((f) => readFileSync(here(`../src/${f}`), "utf8")).join("");
const vals = (o) => JSON.stringify(o);
const jaText = templates + vals([HOME.ja, HOME.en, COMMON.ja, COMMON.en, PRIVACY.ja, PRIVACY.en, CONTACT.ja, CONTACT.en, TOPICS.ja, TOPICS.en]);
const zhText = templates + vals([HOME.zh, COMMON.zh, PRIVACY.zh, CONTACT.zh, TOPICS.zh]);
const cjk = (s) => [...new Set([...s].filter((c) => c.codePointAt(0) >= 0x2e80))].sort().join("");
const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join("");

const FAMILIES = [
  // [name, css2 family query, which languages load it, text subset or null for latin]
  ["EB Garamond", "EB+Garamond:ital,wght@0,400;0,500;1,400", "all", null],
  ["Inter", "Inter:wght@400;500", "all", null],
  ["Zen Old Mincho", "Zen+Old+Mincho:wght@400;500", "all", ascii + cjk(jaText)],
  ["Noto Serif SC", "Noto+Serif+SC:wght@400;500", "zh", cjk(zhText)],
];

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const files = new Map(); // url -> local name
const faces = { all: [], zh: [] };
let total = 0;
for (const [name, q, scope, text] of FAMILIES) {
  const sheet = await css(`family=${q}${text ? `&text=${encodeURIComponent(text)}` : ""}`);
  const blocks = [...sheet.matchAll(/(?:\/\* ([\w-]+) \*\/\s*)?@font-face \{([^}]+)\}/g)];
  for (const [, subset, body] of blocks) {
    if (!text && subset !== "latin") continue;
    const url = /url\(([^)]+)\)/.exec(body)[1];
    const style = /font-style: (\w+)/.exec(body)[1], weight = /font-weight: (\d+)/.exec(body)[1];
    const range = /unicode-range: ([^;]+);/.exec(body)?.[1];
    if (!files.has(url)) {
      const buf = Buffer.from(await (await fetch(url, { headers: { "user-agent": UA } })).arrayBuffer());
      const file = `${name.toLowerCase().replace(/ /g, "-")}-${weight}${style === "italic" ? "i" : ""}-${createHash("sha256").update(buf).digest("hex").slice(0, 8)}.woff2`;
      writeFileSync(OUT + file, buf);
      files.set(url, file);
      total += buf.length;
      console.log(file, (buf.length / 1024).toFixed(1) + " KiB");
    }
    faces[scope].push(`@font-face{font-family:"${name}";font-style:${style};font-weight:${weight};font-display:swap;src:url(/fonts/${files.get(url)}) format("woff2");${range && !text ? `unicode-range:${range};` : ""}}`);
  }
}
const names = [...new Set(files.values())];
const id = (f) => "f_" + f.replace(/\W/g, "_");
writeFileSync(
  here("../src/fonts.gen.js"),
  `// scripts/fonts.mjs が生成（手で編集しない）。フォントは SIL Open Font License 1.1。\n` +
    names.map((f) => `import ${id(f)} from "./assets/fonts/${f}";`).join("\n") +
    `\n\nexport const FONT_FILES = {\n${names.map((f) => `  "/fonts/${f}": ${id(f)},`).join("\n")}\n};\n` +
    `export const FONT_CSS = ${JSON.stringify({ all: faces.all.join(""), zh: faces.zh.join("") }, null, 1)};\n` +
    `export const FONT_PRELOAD = ${JSON.stringify(names.filter((f) => /^(eb-garamond-400-|inter-400-)/.test(f)).map((f) => `/fonts/${f}`))};\n`,
);
console.log("total", (total / 1024).toFixed(1) + " KiB");
