import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Param, SqlDb, Stmt } from "./db.ts";

// Cloudflare D1（Workers 無料枠）用。バインディング名は wrangler.jsonc の "DB"。

interface D1Result {
  meta?: { changes?: number };
  results?: unknown[];
}
interface D1Prepared {
  bind(...values: Param[]): D1Prepared;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<D1Result>;
}
interface D1Database {
  prepare(sql: string): D1Prepared;
  batch(stmts: D1Prepared[]): Promise<D1Result[]>;
}

export async function d1Db(): Promise<SqlDb> {
  const { env } = await getCloudflareContext({ async: true });
  const d = (env as unknown as { DB: D1Database }).DB;
  if (!d) throw new Error("D1 binding 'DB' is missing");
  const prep = (s: Stmt) => d.prepare(s.sql).bind(...s.params);
  return {
    async get(sql, ...params) {
      return ((await prep({ sql, params }).first()) ?? undefined) as never;
    },
    async all(sql, ...params) {
      return (await prep({ sql, params }).all()).results as never;
    },
    async run(sql, ...params) {
      const r = await prep({ sql, params }).run();
      return { changes: r.meta?.changes ?? 0 };
    },
    async batch(stmts) {
      const res = await d.batch(stmts.map(prep));
      return res.map((r) => ({ changes: r.meta?.changes ?? 0 }));
    },
  };
}
