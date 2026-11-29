import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { setDb } from "../../src/lib/db.ts";
import { openNodeDb } from "../../src/lib/db-node.ts";
import { meterFor, costUsd, todayJst, ipScope, spendSummary } from "../../src/lib/ai/budget.ts";
import { ModelUnavailableError } from "../../src/lib/ai/types.ts";
import { OpenAIModelService } from "../../src/lib/ai/openai.ts";

process.env.IDA_LOG = "off";

beforeEach(() => {
  setDb(openNodeDb(":memory:"));
  process.env.IDA_AI_DAILY_BUDGET_USD = "1";
  process.env.IDA_AI_IP_DAILY_BUDGET_USD = "0.5";
  process.env.IDA_AI_USER_DAILY_BUDGET_USD = "0.3";
  process.env.IDA_AI_TOTAL_BUDGET_USD = "0";
  process.env.IDA_AI_PRICE_INPUT_PER_MTOK = "5";
  process.env.IDA_AI_PRICE_OUTPUT_PER_MTOK = "40";
  process.env.IDA_AI_PER_CALL_RESERVE_USD = "0.1";
});

const rejectsBudget = (p: Promise<unknown>) =>
  assert.rejects(p, (e: unknown) => e instanceof ModelUnavailableError && e.code === "budget");

test("cost is estimated from tokens with conservative unit prices", () => {
  assert.equal(costUsd(1_000_000, 0), 5);
  assert.equal(costUsd(0, 100_000), 4);
});

test("a single IP is cut off at its daily limit, others can continue", async () => {
  const a = meterFor("203.0.113.5");
  await a.check();
  await a.record(0, 10_000); // $0.40
  await rejectsBudget(a.check()); // 0.40 + 0.1 の余裕 > 0.5
  const b = meterFor("198.51.100.7");
  await b.check(); // 別の IP はまだ使える
});

test("a single user is cut off at their daily limit even from different IPs", async () => {
  await meterFor("203.0.113.5", "u_1").record(0, 5_000); // $0.20
  await rejectsBudget(meterFor("198.51.100.7", "u_1").check()); // 0.20 + 0.1 ≥ 0.3（IP を変えても同じ人）
  await meterFor("198.51.100.7", "u_2").check(); // 別のユーザーはまだ使える
});

test("the global daily limit stops everyone", async () => {
  for (const ip of ["192.0.2.1", "192.0.2.2", "192.0.2.3"]) await meterFor(ip).record(0, 6_000); // 3 × $0.24
  await meterFor("192.0.2.4").record(0, 6_000); // $0.24 → 合計 $0.96
  await rejectsBudget(meterFor("192.0.2.9").check()); // 0.96 + 0.1 > 1
  const s = await spendSummary();
  assert.equal(Math.round(s.todayUsd * 100), 96);
  assert.equal(s.todayCalls, 4);
});

test("an optional lifetime cap applies across days", async () => {
  process.env.IDA_AI_TOTAL_BUDGET_USD = "0.3";
  process.env.IDA_AI_DAILY_BUDGET_USD = "100";
  process.env.IDA_AI_IP_DAILY_BUDGET_USD = "100";
  process.env.IDA_AI_USER_DAILY_BUDGET_USD = "100";
  await meterFor(null).record(0, 5_000); // $0.20
  await rejectsBudget(meterFor(null).check());
});

test("IPs are stored only as salted hashes; days are counted in Japan time", () => {
  const s = ipScope("203.0.113.5")!;
  assert.ok(s.startsWith("ip:") && !s.includes("203.0.113.5"));
  assert.equal(todayJst(Date.UTC(2026, 10, 29, 15, 30)), "2026-11-30"); // UTC 15:30 = 日本時間の翌 0:30
});

test("the OpenAI service refuses to call the API once over budget (no network request made)", async () => {
  process.env.OPENAI_API_KEY = "test-not-real";
  const m = meterFor("203.0.113.5");
  await m.record(0, 20_000); // $0.80 > IP の上限
  let called = false;
  const orig = globalThis.fetch;
  globalThis.fetch = (async () => {
    called = true;
    throw new Error("should not be called");
  }) as typeof fetch;
  try {
    const svc = new OpenAIModelService(m);
    await rejectsBudget(svc.turn({ role: "A", nickname: "x", ownItems: [], transcript: [], round: 1 }));
    assert.equal(called, false);
  } finally {
    globalThis.fetch = orig;
    process.env.OPENAI_API_KEY = "";
  }
});
