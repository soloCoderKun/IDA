import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";

// SQLite (node:sqlite, Node 22.13+). 同期 API なので 1 プロセス内のトランザクションは直列化される。

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;

CREATE TABLE IF NOT EXISTS pools (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS invites (
  code TEXT PRIMARY KEY,
  pool_id TEXT NOT NULL REFERENCES pools(id),
  max_uses INTEGER NOT NULL,
  uses INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  pool_id TEXT NOT NULL REFERENCES pools(id),
  nickname TEXT NOT NULL,
  age INTEGER NOT NULL CHECK (age >= 18),
  intents TEXT NOT NULL,          -- JSON: ["romance","friend"]
  gender TEXT,                    -- female | male | other | null
  seeking TEXT NOT NULL DEFAULT '[]', -- JSON genders (romance only)
  age_min INTEGER NOT NULL,
  age_max INTEGER NOT NULL,
  is_fictional INTEGER NOT NULL DEFAULT 0,
  demo_key TEXT UNIQUE,
  discovery_enabled INTEGER NOT NULL DEFAULT 0,
  current_version_id TEXT,
  last_discovery_at INTEGER NOT NULL DEFAULT 0,
  last_discovery_outcome TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS profile_drafts (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  items_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS profile_versions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('approved','superseded','withdrawn')),
  consent_scope TEXT NOT NULL,
  approved_at INTEGER NOT NULL,
  ended_at INTEGER,
  UNIQUE (user_id, version)
);

CREATE TABLE IF NOT EXISTS profile_items (
  id TEXT PRIMARY KEY,
  version_id TEXT NOT NULL REFERENCES profile_versions(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('topic','interests','about')),
  position INTEGER NOT NULL,
  text TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS matches (
  id TEXT PRIMARY KEY,
  user_low TEXT NOT NULL REFERENCES users(id),
  user_high TEXT NOT NULL REFERENCES users(id),
  version_low TEXT NOT NULL REFERENCES profile_versions(id),
  version_high TEXT NOT NULL REFERENCES profile_versions(id),
  intent TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending','mutual','declined','invalidated','no_basis')),
  end_reason TEXT,
  provider TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  CHECK (user_low < user_high)
);
-- 同じ 2 人の「生きている」配対は常に 1 件まで（重複同意・再試行・同時実行への最後の砦）
CREATE UNIQUE INDEX IF NOT EXISTS matches_one_live_pair
  ON matches(user_low, user_high) WHERE status IN ('pending','mutual');

CREATE TABLE IF NOT EXISTS match_sides (
  match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id),
  other_user_id TEXT NOT NULL REFERENCES users(id),
  connection TEXT NOT NULL,
  excerpt_item_id TEXT NOT NULL REFERENCES profile_items(id),
  excerpt_text TEXT NOT NULL,
  opener TEXT NOT NULL,
  reason_item_ids TEXT NOT NULL,   -- JSON: 理由が参照する承認済み項目
  decision TEXT NOT NULL DEFAULT 'undecided' CHECK (decision IN ('undecided','yes','skip')),
  decided_at INTEGER,
  notice_seen INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (match_id, user_id)
);

CREATE TABLE IF NOT EXISTS prechat_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL,
  round INTEGER NOT NULL,
  speaker_user_id TEXT NOT NULL,
  text TEXT NOT NULL,
  cites TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS discovery_locks (
  user_id TEXT PRIMARY KEY,
  acquired_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY,
  match_id TEXT NOT NULL UNIQUE REFERENCES matches(id),
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS room_members (
  room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id),
  opener TEXT NOT NULL,
  last_read_id INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (room_id, user_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(id),
  body TEXT NOT NULL,
  client_msg_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (room_id, sender_id, client_msg_id)
);

CREATE TABLE IF NOT EXISTS kv (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
`;

declare global {
  // eslint-disable-next-line no-var
  var __idaDb: DatabaseSync | undefined;
}

export function dbPath(): string {
  return process.env.IDA_DB_PATH ?? path.join(process.cwd(), "data", "ida.db");
}

export function openDb(file = dbPath()): DatabaseSync {
  if (file !== ":memory:") mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(SCHEMA);
  return db;
}

export function db(): DatabaseSync {
  if (!globalThis.__idaDb) {
    globalThis.__idaDb = openDb();
  }
  return globalThis.__idaDb;
}

/** テスト用：別の DB に差し替える */
export function setDbForTests(instance: DatabaseSync) {
  globalThis.__idaDb = instance;
}

/** BEGIN IMMEDIATE で書き込みロックを取ってから実行する */
export function tx<T>(fn: () => T): T {
  const d = db();
  d.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    d.exec("COMMIT");
    return result;
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}

export function newId(prefix: string): string {
  return `${prefix}_${randomBytes(9).toString("base64url")}`;
}

export const now = () => Date.now();

type Row = Record<string, unknown>;

export function one<T = Row>(sql: string, ...params: (string | number | null)[]): T | undefined {
  return db().prepare(sql).get(...params) as T | undefined;
}

export function all<T = Row>(sql: string, ...params: (string | number | null)[]): T[] {
  return db().prepare(sql).all(...params) as T[];
}

export function run(sql: string, ...params: (string | number | null)[]) {
  return db().prepare(sql).run(...params);
}
