import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { scan, BANNED } from "./words.mjs";

const pub = new URL("../public/", import.meta.url);
const read = (f) => readFileSync(new URL(f, pub), "utf8");
const html = read("index.html");
const texts = readdirSync(pub).filter((f) => /\.(html|js)$/.test(f)).map(read).join("\n");

test("字体子集覆盖页面上所有字符（改文案后要 npm run fonts）", () => {
  const covered = new Set(readFileSync(new URL("./covered.txt", import.meta.url), "utf8"));
  const missing = new Set();
  for (const ch of texts) if (ch.codePointAt(0) >= 0x2e80 && ch.codePointAt(0) < 0x1f000 && !covered.has(ch)) missing.add(ch);
  assert.equal([...missing].join(""), "");
});

test("每个 [n] 引用都有对应的参考资料，每条参考资料都被引用", () => {
  const refs = new Set([...html.matchAll(/<li id="r(\d+)"/g)].map((m) => m[1]));
  const body = texts.replace(/<ol class="refs"[\s\S]*?<\/ol>/, "");
  const used = new Set();
  // 引用是文案里成串的 [n][m]；代码里的数组下标（r[0]、s.r[g][0]）前面紧挨着标识符或 ]，不算
  for (const m of body.matchAll(/(?<![\w\])])((?:\[\d{1,2}\])+)/g)) for (const n of m[1].matchAll(/\d+/g)) used.add(n[0]);
  for (const n of used) assert.ok(refs.has(n), `引用 [${n}] 没有对应资料`);
  for (const n of refs) assert.ok(used.has(n), `资料 [${n}] 没有被引用`);
});

test("敏感词扫描：零命中", () => {
  const hits = scan(pub);
  assert.equal(hits.map((h) => `${h.file}:${h.line} 「${h.word}」 ${h.text}`).join("\n"), "", `命中 ${hits.length} 处`);
  assert.ok(BANNED.length > 30);
});

test("宫内节育器只出现标准句", () => {
  assert.match(texts, /如果放置了宫内节育器，使用月经杯前请先咨询医生/);
});

test("没有外部资源、联网和浏览器存储", () => {
  assert.doesNotMatch(html, /(src|href)="(https?:)?\/\//);
  assert.doesNotMatch(texts, /\bfetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB/);
});

test("写明健康科普声明、不推荐品牌、开头的温和提示", () => {
  assert.match(html, /不替代医生建议/);
  assert.match(html, /不推荐任何品牌/);
  assert.match(html, /可以先和妈妈、校医或你信任的大人聊聊/);
  assert.doesNotMatch(texts, /Attention Alpha|attention-alpha/i);
});
