import { createHash } from "node:crypto";
import { all, batch, now, one, sql } from "../db.ts";
import { logEvent } from "../log.ts";
import { ModelUnavailableError } from "./types.ts";

// AI の利用額の上限（お金のガードレール）。
// - 全体で 1 日あたり IDA_AI_DAILY_BUDGET_USD（既定 5 ドル）
// - 同じ IP から始まった処理で 1 日あたり IDA_AI_IP_DAILY_BUDGET_USD（既定 2 ドル）
// - 累計の上限 IDA_AI_TOTAL_BUDGET_USD（既定 0 = 無効）
// 額はモデル API が返すトークン数 × 単価で見積もる。単価は既定で高めに置いてある（見積もりが実額を下回らないように）。
// 上限に達したら ModelUnavailableError("budget") を投げ、画面は「AI がすこし休んでいます」になる。
// 並行して動く処理があると、最大で 1 回分の呼び出し額だけ上限を超えることがある（その分を見込んで余裕を引く）。

const num = (v: string | undefined, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : d;
};

export function budgetConfig() {
  return {
    daily: num(process.env.IDA_AI_DAILY_BUDGET_USD, 5),
    perIpDaily: num(process.env.IDA_AI_IP_DAILY_BUDGET_USD, 2),
    total: num(process.env.IDA_AI_TOTAL_BUDGET_USD, 0),
    // USD / 100 万トークン（gpt-5.5 の実際の単価が分からない場合でも安全側になるよう高め）
    inputPerM: num(process.env.IDA_AI_PRICE_INPUT_PER_MTOK, 5),
    outputPerM: num(process.env.IDA_AI_PRICE_OUTPUT_PER_MTOK, 40),
    // 1 回の呼び出しで使いうる額の見込み（これだけ残っていないと呼ばない）
    perCallReserve: num(process.env.IDA_AI_PER_CALL_RESERVE_USD, 0.2),
  };
}

/** 日本時間の日付（YYYY-MM-DD） */
export function todayJst(t = now()): string {
  return new Date(t + 9 * 3600_000).toISOString().slice(0, 10);
}

export function ipScope(ip: string | null | undefined): string | null {
  if (!ip) return null;
  const salt = process.env.IDA_IP_SALT ?? "ida";
  return `ip:${createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 24)}`;
}

export function costUsd(inputTokens: number, outputTokens: number) {
  const c = budgetConfig();
  return (inputTokens * c.inputPerM + outputTokens * c.outputPerM) / 1_000_000;
}

async function spent(day: string, scope: string): Promise<number> {
  return (await one<{ usd: number }>("SELECT usd FROM ai_spend WHERE day = ? AND scope = ?", day, scope))?.usd ?? 0;
}

export interface Meter {
  check(): Promise<void>;
  record(inputTokens: number, outputTokens: number): Promise<void>;
}

/** 1 回の発見処理（＝それを始めたリクエストの IP）に結びついた計量器 */
export function meterFor(ip?: string | null): Meter {
  const day = todayJst();
  const scope = ipScope(ip);
  return {
    async check() {
      const c = budgetConfig();
      const reserve = c.perCallReserve;
      if (c.daily > 0 && (await spent(day, "global")) + reserve >= c.daily) {
        logEvent("ai.budget_exceeded", { scope: "daily" });
        throw new ModelUnavailableError("budget");
      }
      if (scope && c.perIpDaily > 0 && (await spent(day, scope)) + reserve >= c.perIpDaily) {
        logEvent("ai.budget_exceeded", { scope: "ip" });
        throw new ModelUnavailableError("budget");
      }
      if (c.total > 0 && (await spent("all", "total")) + reserve >= c.total) {
        logEvent("ai.budget_exceeded", { scope: "total" });
        throw new ModelUnavailableError("budget");
      }
    },
    async record(inputTokens, outputTokens) {
      const usd = costUsd(inputTokens, outputTokens);
      const add = (d: string, s: string) =>
        sql(
          `INSERT INTO ai_spend (day, scope, usd, calls, updated_at) VALUES (?, ?, ?, 1, ?)
           ON CONFLICT(day, scope) DO UPDATE SET usd = usd + excluded.usd, calls = calls + 1, updated_at = excluded.updated_at`,
          d,
          s,
          usd,
          now(),
        );
      await batch([add(day, "global"), add("all", "total"), ...(scope ? [add(day, scope)] : [])]);
    },
  };
}

/** /demo の観察用：今日と累計の利用額 */
export async function spendSummary() {
  const day = todayJst();
  const rows = await all<{ day: string; scope: string; usd: number; calls: number }>(
    "SELECT day, scope, usd, calls FROM ai_spend WHERE (day = ? AND scope = 'global') OR (day = 'all' AND scope = 'total')",
    day,
  );
  const today = rows.find((r) => r.scope === "global");
  const total = rows.find((r) => r.scope === "total");
  return { day, todayUsd: today?.usd ?? 0, todayCalls: today?.calls ?? 0, totalUsd: total?.usd ?? 0, config: budgetConfig() };
}
