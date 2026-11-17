-- 問いの交換：一人ひとつ、真剣に聞いてみたい問いを出し、答えてくれそうな最大 3 人に届ける

CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  version_id TEXT NOT NULL REFERENCES profile_versions(id), -- 投稿時に承認済みだった資料
  text TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('open','closed')),
  created_at INTEGER NOT NULL,
  closed_at INTEGER
);
-- 公開中の問いは一人ひとつまで
CREATE UNIQUE INDEX IF NOT EXISTS questions_one_open ON questions(user_id) WHERE status = 'open';

CREATE TABLE IF NOT EXISTS question_deliveries (
  question_id TEXT NOT NULL REFERENCES questions(id),
  user_id TEXT NOT NULL REFERENCES users(id),           -- 届いた人
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','answered','passed')),
  answer TEXT,
  open_to_talk INTEGER NOT NULL DEFAULT 0,               -- 「この話の続きを本人と話してもいい」
  is_demo_auto INTEGER NOT NULL DEFAULT 0,               -- デモ用の固定回答（架空の人物のみ）
  answered_at INTEGER,
  room_id TEXT REFERENCES rooms(id),
  delivered_at INTEGER NOT NULL,
  PRIMARY KEY (question_id, user_id)
);
CREATE INDEX IF NOT EXISTS question_deliveries_by_user ON question_deliveries(user_id, status);

-- 部屋のきっかけ：紹介（AI の下見）か、問いの交換か
ALTER TABLE rooms ADD COLUMN origin TEXT NOT NULL DEFAULT 'intro';
