import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import type { Param, SqlDb, Stmt } from "./db.ts";

// ローカル開発・テスト用。node:sqlite（同期 API）を非同期インターフェースで包む。
// batch はイベントループに戻らずに BEGIN〜COMMIT を実行するので、他の処理が割り込まない。

/** migrations/ の SQL を順に、まだ適用していないものだけ実行する（D1 では wrangler が同じファイルを適用する） */
function migrate(d: DatabaseSync) {
  const dir = path.join(process.cwd(), "migrations");
  d.exec("CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)");
  const done = new Set((d.prepare("SELECT name FROM _migrations").all() as { name: string }[]).map((r) => r.name));
  for (const name of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(name)) continue;
    d.exec("BEGIN");
    try {
      d.exec(readFileSync(path.join(dir, name), "utf8"));
      d.prepare("INSERT INTO _migrations (name, applied_at) VALUES (?, ?)").run(name, Date.now());
      d.exec("COMMIT");
    } catch (e) {
      d.exec("ROLLBACK");
      throw e;
    }
  }
}

export function openNodeDb(file = process.env.IDA_DB_PATH ?? path.join(process.cwd(), "data", "ida.db")): SqlDb {
  if (file !== ":memory:") mkdirSync(path.dirname(file), { recursive: true });
  const d = new DatabaseSync(file);
  d.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  migrate(d);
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
