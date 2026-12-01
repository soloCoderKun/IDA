import { test } from "node:test";
import assert from "node:assert/strict";
import { QUESTIONS, DIMS, ADJECTIVES, TYPE_NAMES, score, typeOf, parseAnswers, compare } from "../../src/quiz.js";

const all = (fn) => Object.fromEntries(QUESTIONS.map((q) => [q.id, fn(q)]));

test("16 questions, 4 per dimension, balanced keys, three languages", () => {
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
  const maxA = score(all((q) => (q.key > 0 ? 5 : 1)));
  assert.deepEqual(maxA, { EI: 100, SN: 100, TF: 100, JP: 100 });
  assert.equal(typeOf(maxA), "ESTJ");
  const maxB = score(all((q) => (q.key > 0 ? 1 : 5)));
  assert.equal(typeOf(maxB), "INFP");
  assert.deepEqual(score(all(() => 3)), { EI: 50, SN: 50, TF: 50, JP: 50 });
});

test("parseAnswers validates", () => {
  const form = new Map(QUESTIONS.map((q) => [`q${q.id}`, "4"]));
  const adj = ["warm", "calm", "curious"];
  const ok = parseAnswers((k) => form.get(k), () => adj);
  assert.equal(ok.ok, true);
  assert.equal(parseAnswers((k) => (k === "q3" ? "9" : form.get(k)), () => adj).error, "incomplete");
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
