import { test } from "node:test";
import assert from "node:assert/strict";
import { QUESTIONS, SELF_QUESTIONS, DIMS, ADJECTIVES, TYPE_NAMES, score, typeOf, parseAnswers, compare } from "../../src/quiz.js";

const all = (fn, list = QUESTIONS) => Object.fromEntries(list.map((q) => [q.id, fn(q)]));

test("classic: 32 self items (8 per axis), 16 friend items (4 per axis), balanced keys, three languages", () => {
  assert.equal(SELF_QUESTIONS.length, 32);
  assert.equal(new Set(SELF_QUESTIONS.map((q) => q.id)).size, 32);
  for (const d of DIMS) {
    const qs = SELF_QUESTIONS.filter((q) => q.dim === d.id);
    assert.equal(qs.length, 8);
    assert.equal(qs.filter((q) => q.key > 0).length, 4);
    for (const q of qs) for (const l of ["zh", "ja", "en"]) assert.ok(q.self[l]);
  }
  assert.equal(QUESTIONS.length, 16);
  for (const d of DIMS) {
    const qs = QUESTIONS.filter((q) => q.dim === d.id);
    assert.equal(qs.length, 4);
    assert.equal(qs.filter((q) => q.key > 0).length, 2);
  }
  for (const q of QUESTIONS) for (const l of ["zh", "ja", "en"]) {
    assert.ok(q.self[l] && q.other[l], `q${q.id} ${l}`);
    if (l !== "zh") assert.ok(q.other[l].includes("{n}"), `q${q.id} ${l} has name`);
  }
  assert.equal(ADJECTIVES.length, 24);
  assert.equal(Object.keys(TYPE_NAMES).length, 16);
});

test("scoring: extremes and neutral", () => {
  const maxA = score(all((q) => (q.key > 0 ? 100 : 0)));
  assert.deepEqual(maxA, { EI: 100, SN: 100, TF: 100, JP: 100 });
  assert.equal(typeOf(maxA), "ESTJ");
  const maxB = score(all((q) => (q.key > 0 ? 0 : 100), SELF_QUESTIONS));
  assert.equal(typeOf(maxB), "INFP");
  assert.deepEqual(score(all(() => 50, SELF_QUESTIONS)), { EI: 50, SN: 50, TF: 50, JP: 50 });
  assert.equal(score({ 1: 80, 2: 30 }).EI, 75); // (80 + (100-30)) / 2
});

test("parseAnswers validates", () => {
  const form = new Map(SELF_QUESTIONS.map((q) => [`q${q.id}`, "73"]));
  const adj = ["warm", "calm", "curious"];
  const ok = parseAnswers((k) => form.get(k), () => adj);
  assert.equal(ok.ok, true);
  assert.equal(parseAnswers((k) => (k === "q3" ? "101" : form.get(k)), () => adj).error, "incomplete");
  assert.equal(parseAnswers((k) => (k === "q3" ? "" : form.get(k)), () => adj).error, "incomplete");
  assert.equal(parseAnswers((k) => form.get(k), () => adj, SELF_QUESTIONS).ok, true);
  assert.equal(parseAnswers((k) => (k === "q30" ? null : form.get(k)), () => adj, SELF_QUESTIONS).error, "incomplete");
  assert.equal(parseAnswers((k) => form.get(k), () => ["warm", "calm"]).error, "adjectives");
  assert.equal(parseAnswers((k) => form.get(k), () => ["warm", "calm", "bogus"]).error, "adjectives");
  assert.equal(parseAnswers((k) => form.get(k), () => ["warm", "warm", "calm", "curious"]).ok, true);
});

test("compare: flip headline, johari, aggregates only", () => {
  const self = { pct: { EI: 20, SN: 30, TF: 40, JP: 70 }, type: "INFJ", adjectives: ["calm", "warm", "reliable"] };
  const r = (EI, adj) => ({ pct: { EI, SN: 30, TF: 40, JP: 70 }, adjectives: adj });
  const c = compare(self, [r(80, ["cheerful", "warm", "creative"]), r(70, ["cheerful", "warm", "curious"]), r(60, ["cheerful", "creative", "flexible"])]);
  assert.equal(c.friendType, "ENFJ");
  assert.deepEqual(c.headline, { kind: "flip", pole: "E", size: 50 });
  assert.equal(c.dims[0].diff, 50);
  assert.deepEqual(c.topAdjectives.map((a) => a.id), ["cheerful", "creative", "warm"]);
  assert.deepEqual(c.open, ["warm"]);
  assert.ok(c.blind.includes("cheerful"));
  assert.deepEqual(c.hidden, ["calm", "reliable"]);
  assert.equal(JSON.stringify(c).includes("relation"), false);
  const same = compare(self, [r(20, ["calm", "warm", "reliable"])]);
  assert.equal(same.headline.kind, "same");
});

import { SCENES, TITLES, FILTER_TIERS, MATCH_TIERS, filterTier, matchTier } from "../../src/content.js";
import { gameScore, parseChoices, matchRate, filterIndex, hiddenTitle, classicMatch, combine } from "../../src/quiz.js";

test("game content: 8 scenes, 2 per axis, 4 options in 3 languages, 16 titles", () => {
  assert.equal(SCENES.length, 8);
  for (const d of ["EI", "SN", "TF", "JP"]) {
    assert.equal(SCENES.filter((s) => s.dim === d).length, 2);
    assert.equal(SCENES.filter((s) => s.dim2 === d).length, 2);
  }
  for (const s of SCENES) {
    for (const l of ["zh", "ja", "en"]) assert.ok(s.text[l]);
    assert.equal(s.options.length, 4);
    for (const o of s.options) for (const l of ["zh", "ja", "en"]) assert.ok(o[l]);
    // v2: the 4 options are exactly the 4 quadrants of (dim, dim2)
    const quads = new Set(s.options.map((o) => `${Math.sign(o.w[s.dim])}${Math.sign(o.w[s.dim2])}`));
    assert.equal(quads.size, 4, s.id);
    assert.ok(s.options.every((o) => Math.abs(o.w[s.dim]) === 2 && Math.abs(o.w[s.dim2]) === 1), s.id);
  }
  assert.equal(Object.keys(TITLES).length, 16);
  const names = Object.values(TITLES).map((t) => t.zh[0]);
  assert.equal(new Set(names).size, 16);
  for (const t of Object.values(TITLES)) for (const l of ["zh", "ja", "en"]) assert.equal(t[l].length, 3);
});

test("game scoring, match, filter tiers", () => {
  // Pick, per card, the option that is "first pole" on both of its axes (and the opposite).
  const allA = SCENES.map((s) => s.options.findIndex((o) => o.w[s.dim] > 0 && o.w[s.dim2] > 0));
  const allB = SCENES.map((s) => s.options.findIndex((o) => o.w[s.dim] < 0 && o.w[s.dim2] < 0));
  assert.equal(typeOf(gameScore(allA)), "ESTJ");
  assert.equal(typeOf(gameScore(allB)), "INFP");
  assert.equal(matchRate(allA, allA), 100);
  assert.equal(matchRate(allA, allB), 0);
  assert.equal(parseChoices((k) => "1").ok, true);
  assert.equal(parseChoices((k) => (k === "c3" ? "7" : "1")).error, "incomplete");
  assert.equal(filterIndex(gameScore(allA), gameScore(allA)), 0);
  assert.equal(filterIndex(gameScore(allA), gameScore(allB)), 100);
  // tie on the total → decided by the main cards
  // EI: first main card +2, second main card −2, secondaries +1 and −1 → total 0 → first main card decides.
  const eiMain = SCENES.filter((s) => s.dim === "EI").map((s) => s.id), eiSec = SCENES.filter((s) => s.dim2 === "EI").map((s) => s.id);
  const pickTie = (firstSign) => SCENES.map((s) => s.options.findIndex((o) =>
    s.id === eiMain[0] ? Math.sign(o.w.EI) === firstSign : s.id === eiMain[1] ? Math.sign(o.w.EI) === -firstSign
      : s.id === eiSec[0] ? o.w.EI > 0 : s.id === eiSec[1] ? o.w.EI < 0 : true));
  assert.equal(typeOf(gameScore(pickTie(1)))[0], "E");
  assert.equal(typeOf(gameScore(pickTie(-1)))[0], "I");
  assert.equal(filterTier(0).zh[0], FILTER_TIERS[0].zh[0]);
  assert.equal(filterTier(100).zh[0], FILTER_TIERS.at(-1).zh[0]);
  assert.equal(matchTier(72).zh[0], MATCH_TIERS[3].zh[0]);
  assert.equal(hiddenTitle({ n: 2, min: 3, filter: 0, raterTypes: [] }), null);
  assert.equal(hiddenTitle({ n: 3, min: 3, filter: 40, raterTypes: ["INFP", "INFP", "INFP"] }).id, "unanimous");
  assert.equal(hiddenTitle({ n: 3, min: 3, filter: 3, raterTypes: ["INFP", "ENFP", "INFP"] }).id, "transparent");
  assert.equal(hiddenTitle({ n: 3, min: 3, filter: 40, raterTypes: ["INFP", "ENFP", "INFP"], now: new Date("2026-12-25") }).id, "yearend");
});

test("owner-facing aggregates are rounded to 5%", () => {
  const self = { pct: { EI: 33, SN: 41, TF: 58, JP: 77 }, type: "INFJ", adjectives: [] };
  const c = compare(self, [{ pct: { EI: 61, SN: 12, TF: 47, JP: 93 }, adjectives: [] }, { pct: { EI: 72, SN: 29, TF: 58, JP: 81 }, adjectives: [] }]);
  for (const d of c.dims) assert.equal(d.friends % 5, 0);
  assert.equal(c.filter % 5, 0);
});

test("classic match: identical views → 100, opposite → 0", () => {
  const a = { EI: 80, SN: 30, TF: 60, JP: 90 };
  assert.equal(classicMatch(a, a), 100);
  assert.equal(classicMatch({ EI: 100, SN: 100, TF: 100, JP: 100 }, { EI: 0, SN: 0, TF: 0, JP: 0 }), 0);
  assert.equal(classicMatch(a, { EI: 60, SN: 50, TF: 40, JP: 70 }), 70); // mean gap 20
});

test("combined profile = equal-weight average", () => {
  const c = combine({ EI: 20, SN: 70, TF: 40, JP: 90 }, { EI: 80, SN: 50, TF: 30, JP: 20 });
  assert.deepEqual(c.pct, { EI: 50, SN: 60, TF: 35, JP: 55 });
  assert.equal(c.type, "ESFJ");
});
