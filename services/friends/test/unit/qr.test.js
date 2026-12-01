import { test } from "node:test";
import assert from "node:assert/strict";
import { qrMatrix, qrSvg } from "../../src/qr.js";
import { esc } from "../../src/page.js";
import { cleanNickname } from "../../src/util.js";

test("qr matrix and svg", () => {
  const m = qrMatrix("https://preview-friends.attention-alpha.com/f/AbCd1234");
  assert.ok(m.length >= 21 && m.every((r) => r.length === m.length));
  assert.equal(m[0].slice(0, 7), "1111111"); // finder pattern
  assert.match(qrSvg(m), /^<svg[^>]+viewBox="0 0 \d+ \d+"/);
});

test("escaping and nickname cleaning", () => {
  assert.equal(esc(`<script>"x"&'`), "&lt;script&gt;&quot;x&quot;&amp;&#39;");
  assert.equal(cleanNickname("  小林​  "), "小林");
  assert.equal(cleanNickname("a‮b"), "ab");
  assert.equal(cleanNickname(""), null);
  assert.equal(cleanNickname("x".repeat(21)), null);
  assert.equal(cleanNickname("😀".repeat(20)), "😀".repeat(20));
});
