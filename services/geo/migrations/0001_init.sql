-- GEO service. Store only the minimum: no page content, no raw IPs.

-- Daily counters for rate limiting. key = salted hash of (scope, ip); rotates daily.
CREATE TABLE IF NOT EXISTS usage (
  key TEXT NOT NULL,
  day TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (key, day)
);

-- One row per generated report: domain, score, time. Nothing else.
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  domain TEXT NOT NULL,
  score INTEGER NOT NULL,
  lang TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS reports_created ON reports (created_at);

-- Contact form submissions.
CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT,
  website TEXT,
  message TEXT,
  lang TEXT NOT NULL,
  score INTEGER
);
CREATE INDEX IF NOT EXISTS leads_created ON leads (created_at);
