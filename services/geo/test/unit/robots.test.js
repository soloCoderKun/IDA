import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRobots, isAllowed } from "../../src/robots.js";

test("specific group overrides *", () => {
  const p = parseRobots("User-agent: *\nDisallow: /\n\nUser-agent: GPTBot\nAllow: /\n");
  assert.equal(isAllowed(p, "GPTBot").allowed, true);
  assert.equal(isAllowed(p, "GPTBot").specific, true);
  assert.equal(isAllowed(p, "ClaudeBot").allowed, false);
});

test("grouped user-agents share rules; case-insensitive", () => {
  const p = parseRobots("user-agent: gptbot\nUser-Agent: CCBot\ndisallow: /\n");
  assert.equal(isAllowed(p, "GPTBot").allowed, false);
  assert.equal(isAllowed(p, "CCBot").allowed, false);
  assert.equal(isAllowed(p, "PerplexityBot").allowed, true);
});

test("longest match wins, allow wins ties, wildcards", () => {
  const p = parseRobots("User-agent: *\nDisallow: /private\nAllow: /private/public\nDisallow: /*.pdf$\nDisallow: /x\nAllow: /x\n");
  assert.equal(isAllowed(p, "Bot", "/private/a").allowed, false);
  assert.equal(isAllowed(p, "Bot", "/private/public/a").allowed, true);
  assert.equal(isAllowed(p, "Bot", "/a/b.pdf").allowed, false);
  assert.equal(isAllowed(p, "Bot", "/a/b.pdf?x").allowed, true);
  assert.equal(isAllowed(p, "Bot", "/x").allowed, true);
  assert.equal(isAllowed(p, "Bot", "/").allowed, true);
});

test("empty Disallow allows everything; comments and sitemaps", () => {
  const p = parseRobots("# hi\nUser-agent: *\nDisallow:\nSitemap: https://a.com/s.xml # x\n");
  assert.equal(isAllowed(p, "GPTBot").allowed, true);
  assert.deepEqual(p.sitemaps, ["https://a.com/s.xml"]);
});

test("no robots means allowed", () => {
  assert.equal(isAllowed(parseRobots(""), "GPTBot").allowed, true);
});
