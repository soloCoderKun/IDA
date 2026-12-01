import { test } from "node:test";
import assert from "node:assert/strict";
import { UI } from "../../src/i18n.js";
import { PRIVACY, TERMS, RESEARCH } from "../../src/legal.js";
import { BRAND } from "../../src/config.js";
import { CJK_COVERED } from "../../src/fonts/covered.js";
import { readFileSync, readdirSync } from "node:fs";

const keys = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" && !Array.isArray(v) ? keys(v, `${p}${k}.`) : [`${p}${k}`]));

test("every UI key exists in all three languages", () => {
  const zh = keys(UI.zh).sort();
  for (const l of ["ja", "en"]) assert.deepEqual(keys(UI[l]).sort(), zh, l);
  for (const l of ["zh", "ja", "en"]) {
    assert.ok(BRAND[l].name && BRAND[l].tagline);
    assert.equal(PRIVACY[l].sections.length, PRIVACY.ja.sections.length);
    assert.equal(TERMS[l].sections.length, TERMS.ja.sections.length);
    assert.equal(RESEARCH[l].sections.length, RESEARCH.ja.sections.length);
  }
});

test("no share-to-unlock wording, no MBTI in official copy except the disclaimer", () => {
  const text = JSON.stringify(UI);
  for (const l of ["zh", "ja", "en"]) {
    const { disclaimer, ...rest } = UI[l];
    assert.doesNotMatch(JSON.stringify(rest), /MBTI/, l);
    assert.match(disclaimer, /MBTI®/);
    assert.doesNotMatch(JSON.stringify(BRAND[l]), /MBTI/);
  }
  assert.doesNotMatch(text, /分享\s*\d+\s*次|分享后解锁|シェアして解除|share to unlock/i);
});

test("every CJK character in the copy is in the font subsets", () => {
  const dir = new URL("../../src/", import.meta.url).pathname;
  const covered = new Set(CJK_COVERED);
  const missing = new Set();
  for (const f of readdirSync(dir)) {
    if (!f.endsWith(".js")) continue;
    for (const ch of readFileSync(dir + f, "utf8")) if (ch.codePointAt(0) >= 0x2000 && !covered.has(ch)) missing.add(ch);
  }
  assert.equal([...missing].join(""), "", "run `npm run fonts`");
});
