import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

// The CJK fonts are subset to the characters in our copy. If copy changes, `npm run fonts` must be re-run.
test("self-hosted CJK font subsets cover every character in the copy", () => {
  const src = new URL("../../src/", import.meta.url);
  const gen = readFileSync(new URL("fonts/index.js", src), "utf8");
  const covered = new Set(JSON.parse(/CJK_COVERED = (".*");/.exec(gen)[1]));
  const missing = new Set();
  for (const f of readdirSync(src)) if (f.endsWith(".js") && f !== "mail.js") for (const ch of readFileSync(new URL(f, src), "utf8")) if (ch.codePointAt(0) > 0x2000 && !covered.has(ch)) missing.add(ch);
  assert.equal([...missing].join(""), "", "run `npm run fonts`");
});

test("no external font service is referenced", () => {
  const page = readFileSync(new URL("../../src/page.js", import.meta.url), "utf8");
  assert.ok(!/fonts\.googleapis|fonts\.gstatic/.test(page));
});
