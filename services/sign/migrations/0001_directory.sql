CREATE TABLE tenants (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, route TEXT NOT NULL UNIQUE,
 status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','suspended')),
 webhook_url TEXT, created_at TEXT NOT NULL
);
CREATE TABLE api_keys (
 id TEXT PRIMARY KEY, hash TEXT NOT NULL UNIQUE, tenant_id TEXT NOT NULL REFERENCES tenants(id),
 created_at TEXT NOT NULL, revoked_at TEXT
);
CREATE INDEX api_keys_tenant ON api_keys(tenant_id);
