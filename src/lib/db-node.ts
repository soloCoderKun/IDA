import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Param, SqlDb, Stmt } from "./db.ts";

// ローカル開発・テスト用。node:sqlite（同期 API）を非同期インターフェースで包む。
// batch はイベントループに戻らずに BEGIN〜COMMIT を実行するので、他の処理が割り込まない。

function schemaSql(): string {
  const file = path.join(process.cwd(), "migrations", "0001_init.sql");
  return readFileSync(file, "utf8");
}

export function openNodeDb(file = process.env.IDA_DB_PATH ?? path.join(process.cwd(), "data", "ida.db")): SqlDb {
  if (file !== ":memory:") mkdirSync(path.dirname(file), { recursive: true });
  const d = new DatabaseSync(file);
  d.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  d.exec(schemaSql());
  const p = (params: Param[]) => params as (string | number | null)[];
  return {
    async get(sql, ...params) {
      return d.prepare(sql).get(...p(params)) as never;
    },
    async all(sql, ...params) {
      return d.prepare(sql).all(...p(params)) as never;
    },
    async run(sql, ...params) {
      const r = d.prepare(sql).run(...p(params));
      return { changes: Number(r.changes) };
    },
    async batch(stmts: Stmt[]) {
      d.exec("BEGIN IMMEDIATE");
      try {
        const out = stmts.map((s) => ({ changes: Number(d.prepare(s.sql).run(...p(s.params)).changes) }));
        d.exec("COMMIT");
        return out;
      } catch (e) {
        d.exec("ROLLBACK");
        throw e;
      }
    },
  };
}

export async function nodeDb(): Promise<SqlDb> {
  return openNodeDb();
}
