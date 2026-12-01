-- Opt-in research snapshots: de-identified aggregates of an unlocked report (no nickname, email or single ratings).
ALTER TABLE profiles ADD COLUMN research_ok INTEGER NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS research (
  profile_id TEXT PRIMARY KEY,   -- only to update / delete the row; never exported
  updated TEXT NOT NULL,         -- date only (YYYY-MM-DD)
  mode TEXT NOT NULL,            -- game | classic
  lang TEXT NOT NULL,
  n INTEGER NOT NULL,            -- number of friend ratings
  self_type TEXT NOT NULL,
  friend_type TEXT NOT NULL,
  filter INTEGER NOT NULL,       -- self-filter / gap index (rounded to 5)
  avg_match INTEGER,             -- average match / agreement
  self_pct TEXT NOT NULL,        -- JSON {EI,SN,TF,JP}
  friends_pct TEXT NOT NULL      -- JSON {EI,SN,TF,JP}, each rounded to 5
);
