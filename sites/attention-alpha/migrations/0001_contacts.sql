-- お問い合わせフォームの控え（メール送信に失敗しても失われないように）
CREATE TABLE IF NOT EXISTS contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at INTEGER NOT NULL,          -- ms
  lang TEXT NOT NULL,
  page TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT,
  topic TEXT NOT NULL,
  message TEXT NOT NULL,
  ip_hash TEXT,                         -- 不正防止のための加盐ハッシュ。30 日後に消す
  mail_ok INTEGER NOT NULL DEFAULT 0,
  mail_error TEXT
);
CREATE INDEX IF NOT EXISTS contacts_ip_time ON contacts (ip_hash, created_at);
