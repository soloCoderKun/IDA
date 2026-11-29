import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { evaluate, score, parseJsonLd } from "../../src/checks.js";
import { CHECK_TEXT } from "../../src/i18n-checks.js";
import { LANGS } from "../../src/i18n.js";

const fx = (n) => readFileSync(new URL(`../fixtures/${n}`, import.meta.url), "utf8");
const now = new Date("2026-11-29T00:00:00Z");
const good = {
  url: "https://example.com/", final: "https://example.com/", status: 200, headers: new Headers({ "strict-transport-security": "max-age=1" }),
  html: fx("good.html"),
  bot: { status: 200 },
  robots: { status: 200, text: "User-agent: *\nAllow: /\nSitemap: https://example.com/sitemap.xml\n" },
  llms: { status: 200, text: "# Example\n\n> Accounting.\n\n- [Pricing](https://example.com/pricing)\n" },
  sitemap: { status: 200, text: '<?xml version="1.0"?><urlset><url><loc>https://example.com/</loc></url></urlset>' },
  now,
};
const byId = (r) => Object.fromEntries(r.checks.map((c) => [c.id, c]));

test("a well-prepared page passes almost everything", () => {
  const r = evaluate(good);
  const c = byId(r);
  const notPass = r.checks.filter((x) => x.status !== "pass").map((x) => x.id);
  assert.deepEqual(notPass, [], `unexpected: ${notPass.join(", ")}`);
  assert.equal(c.statistics.d.count >= 3, true);
  assert.deepEqual(c.citations.d.authority, ["www.nta.go.jp"]);
  const s = score(r.checks);
  assert.equal(s.total, 100);
  assert.equal(s.grade, "A");
  assert.deepEqual(s.top, []);
});

test("client-rendered, noindex page with blocked bots scores low", () => {
  const r = evaluate({
    ...good, html: fx("spa.html"), headers: new Headers(),
    robots: { status: 200, text: "User-agent: GPTBot\nUser-agent: PerplexityBot\nUser-agent: OAI-SearchBot\nDisallow: /\n" },
    llms: { status: 404, text: "" }, sitemap: { status: 404, text: "" }, bot: { status: 403 },
  });
  const c = byId(r);
  assert.equal(c.ai_search.status, "fail");
  assert.deepEqual(c.ai_search.d.blocked, ["OAI-SearchBot", "PerplexityBot"]);
  assert.equal(c.ai_training.status, "warn");
  assert.equal(c.meta_robots.status, "fail");
  assert.equal(c.bot_status.status, "fail");
  assert.equal(c.text_volume.status, "fail");
  assert.equal(c.text_volume.d.spa, true);
  assert.equal(c.llms_txt.status, "fail");
  assert.equal(c.jsonld.status, "fail");
  assert.equal(c.h1.status, "fail");
  assert.equal(c.html_lang.status, "fail");
  const s = score(r.checks);
  assert.ok(s.total < 30, `score ${s.total}`);
  assert.equal(s.grade, "E");
  assert.equal(s.top.length, 3);
  assert.ok(s.top.includes("ai_search"));
});

test("robots.txt server error is treated as blocking", () => {
  const c = byId(evaluate({ ...good, robots: { status: 503, text: "" } }));
  assert.equal(c.ai_search.status, "fail");
  assert.equal(c.ai_search.d.robots, "error");
});

test("missing robots.txt means allowed", () => {
  const c = byId(evaluate({ ...good, robots: { status: 404, text: "" } }));
  assert.equal(c.ai_search.status, "pass");
  assert.equal(c.sitemap.status, "warn"); // sitemap exists but is not declared
});

test("llms.txt served as an HTML fallback page is not counted", () => {
  const c = byId(evaluate({ ...good, llms: { status: 200, text: "<!doctype html><html>…", contentType: "text/html" } }));
  assert.equal(c.llms_txt.status, "fail");
});

test("Japanese content: question headings, CJK word units, stats", () => {
  const html = `<html lang="ja"><head><title>フリーランス向け会計ソフト｜サンプル</title></head><body><main><h1>会計ソフト</h1><h2>料金はいくらですか？</h2><p>${"あ".repeat(800)}</p><h2>なぜ選ばれるのか</h2><p>全国1,200社が導入し、作業時間を3倍速くしました。2015年創業。</p></main></body></html>`;
  const c = byId(evaluate({ ...good, html }));
  assert.equal(c.question_headings.status, "pass");
  assert.ok(c.text_volume.d.words >= 400);
  assert.equal(c.statistics.status, "pass");
  assert.equal(c.title.status, "pass");
});

test("article checks appear only for articles; breadcrumb only off the home page", () => {
  const html = `<html><head><script type="application/ld+json">{"@type":"BlogPosting","headline":"x","datePublished":"2026-01-01"}</script></head><body></body></html>`;
  const c = byId(evaluate({ ...good, final: "https://example.com/blog/x", html }));
  assert.equal(c.article_meta.status, "warn");
  assert.deepEqual(c.article_meta.d.missing, ["author", "dateModified"]);
  assert.equal(c.breadcrumb.status, "warn");
  assert.equal(byId(evaluate(good)).article_meta, undefined);
  assert.equal(byId(evaluate(good)).breadcrumb, undefined);
});

test("invalid JSON-LD is reported, not thrown", () => {
  const ld = parseJsonLd(["{bad", '{"@type":["Organization","Brand"]}']);
  assert.equal(ld.errors, 1);
  assert.deepEqual(ld.types, ["Organization", "Brand"]);
});

test("every check has text and a working detail in all three languages", () => {
  const variants = [good, { ...good, html: fx("spa.html"), robots: { status: 500 }, final: "https://example.com/a" }];
  for (const v of variants) for (const c of evaluate(v).checks) for (const l of LANGS) {
    const t = CHECK_TEXT[c.id]?.[l];
    assert.ok(t && t.title && t.why && t.how, `${c.id}.${l}`);
    assert.equal(typeof t.detail(c.d), "string");
  }
});

test("category weights add up to 100", () => {
  const s = score(evaluate(good).checks);
  assert.equal(s.cats.reduce((n, c) => n + c.weight, 0), 100);
});
