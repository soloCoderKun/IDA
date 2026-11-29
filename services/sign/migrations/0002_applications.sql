-- 产品页的试用申请（人工审核后再开租户）。不存 IP 本身，只存混入 MASTER_KEY 的哈希，用来限流。
CREATE TABLE applications (
 id TEXT PRIMARY KEY, created_at TEXT NOT NULL,
 company TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL,
 volume TEXT NOT NULL, tools TEXT NOT NULL, lang TEXT NOT NULL CHECK(lang IN ('ja','en','zh')),
 message TEXT NOT NULL DEFAULT '', page_lang TEXT NOT NULL, ip_hash TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','contacted','approved','rejected')),
 note TEXT NOT NULL DEFAULT '', updated_at TEXT
);
CREATE INDEX applications_created ON applications(created_at DESC);
CREATE INDEX applications_ip ON applications(ip_hash, created_at);
-- 按件计量：租户的 Durable Object 记下每次发起，再同步到这里（id 去重）。
CREATE TABLE usage (
 id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL, contract_id TEXT NOT NULL, kind TEXT NOT NULL,
 quantity INTEGER NOT NULL, at TEXT NOT NULL, recorded_at TEXT NOT NULL
);
CREATE INDEX usage_tenant_at ON usage(tenant_id, at);
