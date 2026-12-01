import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const pub = new URL("../public/", import.meta.url);
const read = (f) => readFileSync(new URL(f, pub), "utf8");
const html = read("index.html"), js = read("app.js");

test("字体子集覆盖页面上所有字符（改文案后要 npm run fonts）", () => {
  const covered = new Set(readFileSync(new URL("./covered.txt", import.meta.url), "utf8"));
  const missing = new Set();
  for (const f of readdirSync(pub)) if (/\.(html|js)$/.test(f)) for (const ch of read(f)) if (ch.codePointAt(0) >= 0x2e80 && !covered.has(ch)) missing.add(ch);
  assert.equal([...missing].join(""), "");
});

test("每个 [n] 引用都有对应的参考资料，每条参考资料都被引用", () => {
  const refs = new Set([...html.matchAll(/<li id="r(\d+)"/g)].map((m) => m[1]));
  const used = new Set([...html.matchAll(/href="#r(\d+)"/g)].map((m) => m[1]));
  for (const m of js.matchAll(/cite\(([\d, ]+)\)/g)) m[1].split(",").forEach((n) => used.add(n.trim()));
  for (const n of used) assert.ok(refs.has(n), `引用 [${n}] 没有对应资料`);
  for (const n of refs) assert.ok(used.has(n), `资料 [${n}] 没有被引用`);
});

test("没有外部脚本 / 样式 / 字体", () => {
  assert.doesNotMatch(html, /<script[^>]+src="https?:/);
  assert.doesNotMatch(html, /<link[^>]+href="https?:/);
  assert.doesNotMatch(js, /fetch\(|XMLHttpRequest|sendBeacon/);
});

test("写明不替代医生建议、不推荐品牌", () => {
  assert.match(html, /不替代医生建议/);
  assert.match(html, /不推荐任何品牌/);
});
