// 打包小红书小工具 ZIP：public/ → minitool/dist/ → minitool/period-guide-minitool-v<version>.zip
// 按 minitool-zip-builder 1.11.1 + 在线文档（2026-11-25）检查：文件类型、唯一 index.html、模板、禁用 Web API / 浏览器存储、
// 内联脚本 / 行内事件、外部引用、ES2017 语法（acorn）、Chrome 61 CSS 基线、包体大小；再跑敏感词扫描。
// 用法：node scripts/build-minitool.mjs   （之后再用官方 audit_artifact.py 审计 dist 和 zip）
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, readdirSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { scan } from "../test/words.mjs";

const VERSION = "1.0.0";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pub = join(root, "public"), out = join(root, "minitool"), dist = join(out, "dist");
rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, "fonts"), { recursive: true });
const SKIP = new Set([]);
(function copy(src, dst) {
  for (const f of readdirSync(src)) {
    if (SKIP.has(f)) continue;
    const s = join(src, f), d = join(dst, f);
    if (statSync(s).isDirectory()) { mkdirSync(d, { recursive: true }); copy(s, d); } else copyFileSync(s, d);
  }
})(pub, dist);

// ---- 规范检查（参考 marketing/fbti/xhs-minitool/build.mjs）----
const ALLOWED = /\.(html|css|js|json|png|jpe?g|gif|webp|svg|woff2?)$/i;
const SVG_NS = /http:\/\/www\.w3\.org\/2000\/svg/g; // SVG 命名空间字符串，不是网络请求
const BANNED_JS = [/\bfetch\s*\(/, /XMLHttpRequest/, /WebSocket/, /EventSource/, /RTCPeerConnection/, /sendBeacon/, /\beval\s*\(/, /new\s+Function\s*\(/, /WebAssembly/,
  /\bimport\s*\(/, /^\s*(import|export)\s/m, /new\s+(Shared)?Worker\s*\(/, /serviceWorker/, /navigator\.clipboard/, /execCommand/, /localStorage/, /sessionStorage/, /indexedDB/i,
  /document\.cookie/, /caches\./, /geolocation/, /DeviceMotionEvent|DeviceOrientationEvent|devicemotion|deviceorientation/, /requestFullscreen/, /window\.open\s*\(/,
  /\bprompt\s*\(/, /location\.(href\s*=|assign|replace)/, /navigator\.(bluetooth|usb|hid|serial|getBattery|connection|credentials|locks|storage)/, /getDisplayMedia|enumerateDevices/,
  /https?:\/\//];
const BANNED_HTML = [/<script(?![^>]*\ssrc=)[^>]*>/i, /\son[a-z]+\s*=/i, /javascript:/i, /type\s*=\s*["']module["']/i, /<base\b/i, /<iframe|<object|<embed/i,
  /http-equiv\s*=\s*["']?Content-Security-Policy/i, /target\s*=\s*["']_blank/i, /\sdownload[\s>=]/i, /<form\b/i, /(src|href)\s*=\s*["'](https?:)?\/\//i, /(src|href)\s*=\s*["']\//i];
const BANNED_CSS = [/(^|[;{\s])gap\s*:/, /(^|[;{\s])(row|column)-gap\s*:/, /(^|[;{\s])inset\s*:/, /\bclamp\(|\bmin\(|\bmax\(/, /aspect-ratio/, /\b\d+(dvh|svh|lvh)\b/, /:has\(|:is\(|:where\(/,
  /@container|@layer|@property/, /color-mix\(|oklch\(|oklab\(/, /overflow\s*:\s*clip/, /url\(\s*["']?(https?:)?\/\//, /@import\s+url\(\s*["']?https?:/];
const files = [];
(function walk(d, rel) { for (const f of readdirSync(d)) { const p = join(d, f), r = rel ? `${rel}/${f}` : f; statSync(p).isDirectory() ? walk(p, r) : files.push([r, p]); } })(dist, "");
const problems = [];
let acorn = null;
for (const p of ["acorn", "/opt/node-tools/node_modules/acorn/dist/acorn.js"]) { try { acorn = createRequire(import.meta.url)(p); break; } catch (e) { /* 下一个 */ } }
let total = 0;
for (const [r, p] of files) {
  const size = statSync(p).size; total += size;
  if (!ALLOWED.test(r)) problems.push(`file type not allowed: ${r}`);
  if (/\.(html|css|js|json)$/.test(r) && size > 2 * 1024 * 1024) problems.push(`text file over 2 MiB: ${r}`);
  if (/(^|\/)(node_modules|\.git|\.DS_Store)|\.map$/.test(r)) problems.push(`junk file: ${r}`);
  const text = /\.(html|css|js)$/.test(r) ? readFileSync(p, "utf8") : "";
  if (r.endsWith(".js")) {
    const t = text.replace(SVG_NS, "SVGNS");
    for (const re of BANNED_JS) if (re.test(t)) problems.push(`${r}: matches ${re}`);
    if (acorn) { try { acorn.parse(text, { ecmaVersion: 2017, sourceType: "script" }); } catch (e) { problems.push(`${r}: not ES2017 (${e.message})`); } }
    // ES2017 语法过了，但这些 API 在 Chrome 61 上没有
    for (const re of [/\.flat\(|\.flatMap\(/, /Object\.fromEntries/, /\.matchAll\(/, /\.replaceAll\(/, /\.at\(-?\d/, /structuredClone/, /\.allSettled\(/, /queueMicrotask/]) if (re.test(text)) problems.push(`${r}: uses an API newer than Chrome 61: ${re}`);
  }
  if (r.endsWith(".html")) for (const re of BANNED_HTML) if (re.test(text.replace(SVG_NS, "SVGNS"))) problems.push(`${r}: matches ${re}`);
  if (r.endsWith(".css")) for (const re of BANNED_CSS) if (re.test(text.replace(/grid-gap/g, "").replace(SVG_NS, "SVGNS"))) problems.push(`${r}: matches ${re}`);
}
const textTotal = files.filter(([r]) => /\.(html|css|js|json)$/.test(r)).reduce((n, [, p]) => n + statSync(p).size, 0);
if (textTotal > 5 * 1024 * 1024) console.log(`WARN: uncompressed HTML/CSS/JS/JSON total is ${textTotal}`); // 与官方 audit_artifact.py 相同的门槛
if (!acorn) problems.push("acorn not found: cannot check the ES2017 syntax gate");
if (files.filter(([r]) => r.endsWith(".html")).length !== 1 || !files.some(([r]) => r === "index.html")) problems.push("exactly one index.html at the root expected");
const html = readFileSync(join(dist, "index.html"), "utf8");
if (!/<!DOCTYPE html>/.test(html) || !/lang="zh-CN"/.test(html) || !/charset="UTF-8"/i.test(html)) problems.push('index.html: needs <!DOCTYPE html>, lang="zh-CN", charset="UTF-8"');
if (!/width=device-width, initial-scale=1\.0[^"]*viewport-fit=cover/.test(html)) problems.push("index.html: viewport must include width=device-width, initial-scale=1.0, viewport-fit=cover");
for (const m of html.matchAll(/(?:src|href)="([^"#][^"]*)"/g)) if (!files.some(([r]) => "./" + r === m[1])) problems.push(`index.html references a missing file: ${m[1]}`);
const fontCss = readFileSync(join(dist, "fonts/fonts.css"), "utf8");
for (const m of fontCss.matchAll(/url\(([^)]+)\)/g)) if (!files.some(([r]) => r === "fonts/" + m[1])) problems.push(`fonts.css references a missing file: ${m[1]}`);
const hits = scan(new URL("file://" + dist + "/"));
for (const h of hits) problems.push(`敏感词 ${h.file}:${h.line}「${h.word}」 ${h.text}`);

// ---- 打包：进入 dist 压缩内容本身，index.html 在 zip 根目录，路径用正斜杠 ----
const zipPath = join(out, `period-guide-minitool-v${VERSION}.zip`);
for (const f of readdirSync(out)) if (f.endsWith(".zip")) rmSync(join(out, f));
execFileSync("python3", ["-I", "-c", `
import os, sys, zipfile
root, out = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for d, _, fs in os.walk(root):
        for f in sorted(fs):
            p = os.path.join(d, f)
            z.write(p, os.path.relpath(p, root).replace(os.sep, "/"))
`, dist, zipPath]);
const zipSize = statSync(zipPath).size;
if (zipSize > 10 * 1024 * 1024) problems.push(`zip over the 10 MiB limit: ${zipSize}`);
if (zipSize > 2 * 1024 * 1024) console.log(`WARN: zip is over the recommended 2 MiB: ${zipSize}`);
console.log(`files: ${files.length}, unpacked ${(total / 1024).toFixed(0)} KB, zip ${(zipSize / 1024).toFixed(0)} KB → ${zipPath}`);
console.log(`敏感词扫描：${hits.length} 处命中`);
console.log(problems.length ? "CHECK FAILED:\n" + problems.join("\n") : "spec checks: ok (file types, one index.html, template, no banned Web APIs / browser storage, ES2017 syntax + Chrome 61 APIs, Chrome 61 CSS baseline, no inline scripts or external refs, sizes, sensitive words)");
if (problems.length) process.exit(1);
