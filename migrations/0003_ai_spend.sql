-- AI（モデル API）の利用額の記録。日ごと（日本時間）× 範囲（全体 / IP ごと）で合計する。
-- IP はそのまま保存せず、ハッシュにする。
CREATE TABLE IF NOT EXISTS ai_spend (
  day TEXT NOT NULL,          -- 例 2026-11-29（Asia/Tokyo）
  scope TEXT NOT NULL,        -- 'global' | 'total' | 'ip:<hash>'
  usd REAL NOT NULL DEFAULT 0,
  calls INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (day, scope)
);
