// Cloudflare 版のビルドで db-node.ts の代わりに使われる（node:sqlite をバンドルしない）
import type { SqlDb } from "./db.ts";
export async function nodeDb(): Promise<SqlDb> {
  throw new Error("node:sqlite is not available on this runtime");
}
