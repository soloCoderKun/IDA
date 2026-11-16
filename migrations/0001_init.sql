-- IDA v0.1 schema（Cloudflare D1 / ローカル SQLite 共通）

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
  acquired_at INTEGER NOT NULL,
  token TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY,
  match_id TEXT NOT NULL UNIQUE REFERENCES matches(id),
  created_at INTEGER NOT NULL,
  closed_at INTEGER                 -- どちらかが「会話を終える」を選んだ時刻
);

CREATE TABLE IF NOT EXISTS room_members (
  room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id),
  opener TEXT NOT NULL,
  last_read_id INTEGER NOT NULL DEFAULT 0,
  reflection TEXT,                  -- 本人だけの振り返り: again | slow | done（相手には見せない）
  reflected_at INTEGER,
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

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL REFERENCES rooms(id),
  reporter_id TEXT NOT NULL REFERENCES users(id),
  reported_id TEXT NOT NULL REFERENCES users(id),
  reason TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- 1 人が同時に持てる保留中の紹介は 1 件まで（D1 には対話的トランザクションがないため、DB 自体で保証する）
CREATE TRIGGER IF NOT EXISTS matches_one_pending_per_user
BEFORE INSERT ON matches
WHEN NEW.status = 'pending' AND EXISTS (
  SELECT 1 FROM matches
  WHERE status = 'pending'
    AND (user_low IN (NEW.user_low, NEW.user_high) OR user_high IN (NEW.user_low, NEW.user_high))
)
BEGIN
  SELECT RAISE(ABORT, 'user_already_has_pending_match');
END;

CREATE INDEX IF NOT EXISTS matches_by_low ON matches(user_low, status);
CREATE INDEX IF NOT EXISTS matches_by_high ON matches(user_high, status);
CREATE INDEX IF NOT EXISTS messages_by_room ON messages(room_id, id);

