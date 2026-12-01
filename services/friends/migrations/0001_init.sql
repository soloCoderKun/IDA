-- Friend-rated personality test. Store the minimum: no raw IPs, no free text, no rater identity.

-- One row per person who rated themselves. id is public (in the invite link);
-- the owner key is secret (in the private link) and only its SHA-256 is stored.
CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  owner_hash TEXT NOT NULL UNIQUE,
  nickname TEXT NOT NULL,
  lang TEXT NOT NULL,
  pct TEXT NOT NULL,            -- JSON {EI,SN,TF,JP}: percent toward E/S/T/J
  type TEXT NOT NULL,
  adjectives TEXT NOT NULL,     -- comma-separated ids
  email TEXT,
  ref TEXT,                     -- profile id the creator had just rated (K-factor), or 'rate' / 'card'
  rating_count INTEGER NOT NULL DEFAULT 0,
  opens INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_seen TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS profiles_last_seen ON profiles (last_seen);

-- Anonymous ratings. rater_hash = sha256(salt | random browser id | profile id) only prevents double rating.
CREATE TABLE IF NOT EXISTS ratings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_id TEXT NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
  relation TEXT NOT NULL,
  pct TEXT NOT NULL,
  adjectives TEXT NOT NULL,
  rater_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (profile_id, rater_hash)
);
CREATE INDEX IF NOT EXISTS ratings_profile ON ratings (profile_id);

-- Daily counters for rate limiting. key = salted hash of (day, scope, ip); rotates daily.
CREATE TABLE IF NOT EXISTS usage (
  key TEXT NOT NULL,
  day TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (key, day)
);

-- Aggregate daily counts for the internal growth dashboard (no personal data).
CREATE TABLE IF NOT EXISTS daily (
  day TEXT NOT NULL,
  metric TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, metric)
);
