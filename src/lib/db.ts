import { randomBytes } from "node:crypto";

// IDA のデータ層。ローカル（node:sqlite）と Cloudflare D1 の両方で同じコードが動くよう、
// 非同期の小さなインターフェースだけを使う。
//
// D1 には対話的トランザクションがないため、整合性は次の手段で保証する：
//  - batch(): 複数の文を 1 つのトランザクションとして原子的に実行
//  - 条件付きの INSERT ... SELECT ... WHERE / UPDATE ... WHERE（前提が崩れていれば 0 行）
//  - 部分ユニークインデックスとトリガー（同じ 2 人の配対は 1 件、1 人の保留中の紹介は 1 件）

export type Param = string | number | null;
export interface Stmt {
  sql: string;
  params: Param[];
}

export interface SqlDb {
  get<T = Record<string, unknown>>(sql: string, ...params: Param[]): Promise<T | undefined>;
  all<T = Record<string, unknown>>(sql: string, ...params: Param[]): Promise<T[]>;
  run(sql: string, ...params: Param[]): Promise<{ changes: number }>;
  /** すべて成功するか、すべて取り消されるか */
  batch(stmts: Stmt[]): Promise<{ changes: number }[]>;
}

declare global {
  // eslint-disable-next-line no-var
  var __idaDb: SqlDb | undefined;
  // eslint-disable-next-line no-var
  var __idaDbFactory: (() => Promise<SqlDb>) | undefined;
}

/** テスト・スクリプト用に DB を差し替える */
export function setDb(instance: SqlDb) {
  globalThis.__idaDb = instance;
}

async function defaultDb(): Promise<SqlDb> {
  // ビルド時に決まる（next.config.ts の env）。Cloudflare 版のバンドルには node:sqlite を含めない。
  if (process.env.IDA_TARGET === "cloudflare") {
    const m = await import("./db-d1.ts");
    return m.d1Db();
  }
  const m = await import("./db-node.ts");
  return m.nodeDb();
}

async function db(): Promise<SqlDb> {
  if (globalThis.__idaDb) return globalThis.__idaDb;
  const d = await (globalThis.__idaDbFactory ?? defaultDb)();
  // D1 はリクエストごとにバインディングを引き直すのでキャッシュしない
  if (process.env.IDA_TARGET !== "cloudflare") globalThis.__idaDb = d;
  return d;
}

export const sql = (s: string, ...params: Param[]): Stmt => ({ sql: s, params });

export async function one<T = Record<string, unknown>>(s: string, ...params: Param[]) {
  return (await db()).get<T>(s, ...params);
}
export async function all<T = Record<string, unknown>>(s: string, ...params: Param[]) {
  return (await db()).all<T>(s, ...params);
}
export async function run(s: string, ...params: Param[]) {
  return (await db()).run(s, ...params);
}
export async function batch(stmts: Stmt[]) {
  if (!stmts.length) return [];
  return (await db()).batch(stmts);
}

export function newId(prefix: string): string {
  return `${prefix}_${randomBytes(9).toString("base64url")}`;
}

export const now = () => Date.now();

/** 制約違反（ユニーク・トリガー）なら true。競合で負けた側として扱う */
export function isConstraintError(e: unknown): boolean {
  const msg = String((e as Error)?.message ?? e);
  // 想定している競合（ユニーク制約・1 人 1 件のトリガー）だけ。外部キーや NOT NULL の違反はバグとして表に出す
  return /UNIQUE constraint failed|user_already_has_pending_match/i.test(msg);
}
