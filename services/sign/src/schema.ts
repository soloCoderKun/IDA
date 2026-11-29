import { need } from "./core";

// 只追加，不改已发布的迁移。每次升级在一个事务里完成。
const migrations: readonly (readonly string[])[] = [
  [
    `CREATE TABLE contracts (
      id TEXT PRIMARY KEY, title TEXT NOT NULL, property TEXT NOT NULL, amount TEXT NOT NULL,
      contract_date TEXT NOT NULL, special_terms TEXT NOT NULL, external_ref TEXT,
      status TEXT NOT NULL CHECK(status IN ('draft','awaiting_signature','concluded','cancelled')),
      rev INTEGER NOT NULL DEFAULT 1, by_email INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL, sent_at TEXT, concluded_at TEXT,
      cancelled_at TEXT, cancel_reason TEXT, cancelled_by TEXT)`,
    `CREATE INDEX contracts_created ON contracts(created_at DESC, id)`,
    // 一份合同可以有多份文件：sign 要签，attachment 只读附件（Issue #59 A2）。
    `CREATE TABLE documents (
      id TEXT PRIMARY KEY, contract_id TEXT NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
      position INTEGER NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('sign','attachment')),
      name TEXT NOT NULL, object_key TEXT NOT NULL, sealed_key TEXT,
      sha256 TEXT NOT NULL, size INTEGER NOT NULL, page_count INTEGER NOT NULL,
      final_key TEXT, final_sha256 TEXT)`,
    `CREATE INDEX documents_contract ON documents(contract_id, position)`,
    `CREATE TABLE recipients (
      id TEXT PRIMARY KEY, contract_id TEXT NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
      position INTEGER NOT NULL, role TEXT NOT NULL CHECK(role IN ('signer','viewer')),
      name TEXT NOT NULL, email TEXT, link_nonce TEXT,
      status TEXT NOT NULL DEFAULT 'unopened' CHECK(status IN ('unopened','viewed','signed')),
      viewed_at TEXT, signed_at TEXT)`,
    `CREATE INDEX recipients_contract ON recipients(contract_id, position)`,
    `CREATE TABLE fields (
      id TEXT PRIMARY KEY, contract_id TEXT NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
      document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      recipient_id TEXT NOT NULL REFERENCES recipients(id) ON DELETE CASCADE,
      page INTEGER NOT NULL, x REAL NOT NULL, y REAL NOT NULL, width REAL NOT NULL, height REAL NOT NULL)`,
    `CREATE INDEX fields_contract ON fields(contract_id)`,
    // 每个签署人对每份文件各签一次（一条链接进去，逐份签）。
    `CREATE TABLE signatures (
      recipient_id TEXT NOT NULL REFERENCES recipients(id), document_id TEXT NOT NULL REFERENCES documents(id),
      contract_id TEXT NOT NULL, ink TEXT NOT NULL, document_sha256 TEXT NOT NULL,
      consent_version TEXT NOT NULL, signed_at TEXT NOT NULL, PRIMARY KEY(recipient_id, document_id))`,
    `CREATE TABLE events (
      seq INTEGER PRIMARY KEY AUTOINCREMENT, contract_id TEXT NOT NULL, type TEXT NOT NULL,
      actor_type TEXT NOT NULL CHECK(actor_type IN ('operator','recipient','system')),
      actor_id TEXT NOT NULL, actor_name TEXT NOT NULL, recipient_id TEXT,
      detail TEXT NOT NULL, at TEXT NOT NULL, prev_hash TEXT NOT NULL, hash TEXT NOT NULL)`,
    `CREATE INDEX events_contract ON events(contract_id, seq)`,
    `CREATE TABLE outbox (
      id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL CHECK(kind IN ('invite','concluded','webhook')),
      contract_id TEXT NOT NULL, recipient_id TEXT, event_seq INTEGER,
      status TEXT NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','accepted','local_only','failed','dropped')),
      attempts INTEGER NOT NULL DEFAULT 0, next_at INTEGER NOT NULL, last_error TEXT, updated_at TEXT NOT NULL)`,
    `CREATE INDEX outbox_due ON outbox(status, next_at)`,

    // CONTRACT-01／02／05／06 再由数据库兜底，代码写错也改不动。
    `CREATE TRIGGER events_no_update BEFORE UPDATE ON events BEGIN SELECT RAISE(ABORT,'events are append only'); END`,
    `CREATE TRIGGER events_no_delete BEFORE DELETE ON events BEGIN SELECT RAISE(ABORT,'events are append only'); END`,
    `CREATE TRIGGER contracts_terminal BEFORE UPDATE ON contracts WHEN OLD.status IN ('concluded','cancelled')
      BEGIN SELECT RAISE(ABORT,'terminal contract'); END`,
    `CREATE TRIGGER contracts_flow BEFORE UPDATE OF status ON contracts
      WHEN OLD.status<>NEW.status AND NOT (
        (OLD.status='draft' AND NEW.status IN ('awaiting_signature','cancelled')) OR
        (OLD.status='awaiting_signature' AND NEW.status IN ('concluded','cancelled')))
      BEGIN SELECT RAISE(ABORT,'illegal status change'); END`,
    `CREATE TRIGGER contracts_all_signed BEFORE UPDATE OF status ON contracts
      WHEN NEW.status='concluded' AND (
        NOT EXISTS(SELECT 1 FROM recipients WHERE contract_id=NEW.id AND role='signer') OR
        EXISTS(SELECT 1 FROM recipients WHERE contract_id=NEW.id AND role='signer' AND status<>'signed'))
      BEGIN SELECT RAISE(ABORT,'not all signed'); END`,
    `CREATE TRIGGER contracts_locked BEFORE UPDATE OF title,property,amount,contract_date,special_terms,external_ref ON contracts
      WHEN OLD.status<>'draft' BEGIN SELECT RAISE(ABORT,'content locked'); END`,
    `CREATE TRIGGER contracts_delete BEFORE DELETE ON contracts WHEN OLD.status<>'draft'
      BEGIN SELECT RAISE(ABORT,'only drafts can be deleted'); END`,
    ...["documents", "fields", "recipients"].flatMap((table) => [
      `CREATE TRIGGER ${table}_insert BEFORE INSERT ON ${table}
        WHEN (SELECT status FROM contracts WHERE id=NEW.contract_id)<>'draft' BEGIN SELECT RAISE(ABORT,'content locked'); END`,
      `CREATE TRIGGER ${table}_delete BEFORE DELETE ON ${table}
        WHEN (SELECT status FROM contracts WHERE id=OLD.contract_id)<>'draft' BEGIN SELECT RAISE(ABORT,'content locked'); END`,
    ]),
    `CREATE TRIGGER documents_update BEFORE UPDATE OF contract_id,kind,name,object_key,sealed_key,sha256,size,page_count ON documents
      WHEN (SELECT status FROM contracts WHERE id=OLD.contract_id)<>'draft' BEGIN SELECT RAISE(ABORT,'content locked'); END`,
    `CREATE TRIGGER documents_terminal BEFORE UPDATE ON documents
      WHEN (SELECT status FROM contracts WHERE id=OLD.contract_id) IN ('concluded','cancelled') BEGIN SELECT RAISE(ABORT,'terminal contract'); END`,
    `CREATE TRIGGER fields_update BEFORE UPDATE ON fields
      WHEN (SELECT status FROM contracts WHERE id=OLD.contract_id)<>'draft' BEGIN SELECT RAISE(ABORT,'content locked'); END`,
    `CREATE TRIGGER recipients_identity BEFORE UPDATE OF role,name,email,position ON recipients
      WHEN (SELECT status FROM contracts WHERE id=OLD.contract_id)<>'draft' BEGIN SELECT RAISE(ABORT,'content locked'); END`,
    `CREATE TRIGGER recipients_terminal BEFORE UPDATE ON recipients
      WHEN (SELECT status FROM contracts WHERE id=OLD.contract_id) IN ('concluded','cancelled') BEGIN SELECT RAISE(ABORT,'terminal contract'); END`,
    `CREATE TRIGGER recipients_forward BEFORE UPDATE OF status,signed_at ON recipients
      WHEN OLD.status='signed' OR (OLD.status='viewed' AND NEW.status='unopened') OR (OLD.status='unopened' AND NEW.status='signed')
      BEGIN SELECT RAISE(ABORT,'status only moves forward'); END`,
    // 还有没签的文件，不能算这个人签完。
    `CREATE TRIGGER recipients_complete BEFORE UPDATE OF status ON recipients
      WHEN NEW.status='signed' AND EXISTS(SELECT 1 FROM fields f WHERE f.recipient_id=NEW.id
        AND NOT EXISTS(SELECT 1 FROM signatures s WHERE s.recipient_id=NEW.id AND s.document_id=f.document_id))
      BEGIN SELECT RAISE(ABORT,'documents not all signed'); END`,
    `CREATE TRIGGER signatures_insert BEFORE INSERT ON signatures
      WHEN (SELECT status FROM contracts WHERE id=NEW.contract_id)<>'awaiting_signature'
        OR (SELECT status FROM recipients WHERE id=NEW.recipient_id)<>'viewed'
        OR NOT EXISTS(SELECT 1 FROM fields WHERE recipient_id=NEW.recipient_id AND document_id=NEW.document_id)
      BEGIN SELECT RAISE(ABORT,'cannot sign'); END`,
    `CREATE TRIGGER signatures_update BEFORE UPDATE ON signatures BEGIN SELECT RAISE(ABORT,'signatures are append only'); END`,
    `CREATE TRIGGER signatures_delete BEFORE DELETE ON signatures BEGIN SELECT RAISE(ABORT,'signatures are append only'); END`,
  ],
  [
    // 邀请绑定链接版本；链接最近一次是邮件给的还是只复制的，决定缔结通知能不能寄链接。
    `ALTER TABLE outbox ADD COLUMN link_nonce TEXT`,
    `ALTER TABLE recipients ADD COLUMN link_by_email INTEGER NOT NULL DEFAULT 0`,
    `UPDATE outbox SET status='dropped' WHERE status='queued' AND kind<>'webhook'`,
  ],
  [
    // CONTRACT-11。单独建表：缔结后合同和签署人的行已锁死，但仍要能重新给口令。
    `ALTER TABLE contracts ADD COLUMN passcode INTEGER NOT NULL DEFAULT 0`,
    `CREATE TABLE passcodes (
      recipient_id TEXT PRIMARY KEY REFERENCES recipients(id), epoch INTEGER NOT NULL, hash TEXT NOT NULL,
      expires_at INTEGER NOT NULL, used_at TEXT, attempts INTEGER NOT NULL DEFAULT 0, locked INTEGER NOT NULL DEFAULT 0)`,
    `CREATE TABLE passes (
      hash TEXT PRIMARY KEY, recipient_id TEXT NOT NULL REFERENCES recipients(id), epoch INTEGER NOT NULL, expires_at INTEGER NOT NULL)`,
    `CREATE INDEX passes_recipient ON passes(recipient_id)`,
  ],
  [
    // Alpha Sign：不动产专用的填写项（物件、金额、契约日、特约）改为通用的 metadata（键值对）。
    // 旧列留着不删（触发器引用它们），旧值搬进 metadata；之后只读写 metadata。
    `ALTER TABLE contracts ADD COLUMN metadata TEXT NOT NULL DEFAULT '{}'`,
    `DROP TRIGGER contracts_terminal`,
    `DROP TRIGGER contracts_locked`,
    `UPDATE contracts SET metadata=(SELECT COALESCE(json_group_object(k,v),'{}') FROM (
      SELECT 'property' AS k, property AS v WHERE property<>'' UNION ALL
      SELECT 'amount', amount WHERE amount<>'' UNION ALL
      SELECT 'contractDate', contract_date WHERE contract_date<>'' UNION ALL
      SELECT 'specialTerms', special_terms WHERE special_terms<>''))`,
    `CREATE TRIGGER contracts_terminal BEFORE UPDATE ON contracts WHEN OLD.status IN ('concluded','cancelled')
      BEGIN SELECT RAISE(ABORT,'terminal contract'); END`,
    `CREATE TRIGGER contracts_locked BEFORE UPDATE OF title,property,amount,contract_date,special_terms,metadata,external_ref ON contracts
      WHEN OLD.status<>'draft' BEGIN SELECT RAISE(ABORT,'content locked'); END`,
    // 签署页和邮件的语言（ja／en／zh）；NULL 表示按浏览器。
    `ALTER TABLE recipients ADD COLUMN locale TEXT CHECK(locale IN ('ja','en','zh'))`,
    `DROP TRIGGER recipients_identity`,
    `CREATE TRIGGER recipients_identity BEFORE UPDATE OF role,name,email,position,locale ON recipients
      WHEN (SELECT status FROM contracts WHERE id=OLD.contract_id)<>'draft' BEGIN SELECT RAISE(ABORT,'content locked'); END`,
    // 按件计量：每次发起记一条，和发起在同一个事务里；alarm 再同步到 D1（按 id 去重）。
    `CREATE TABLE usage (
      id TEXT PRIMARY KEY, contract_id TEXT NOT NULL, kind TEXT NOT NULL, quantity INTEGER NOT NULL,
      at TEXT NOT NULL, synced_at TEXT)`,
    `CREATE INDEX usage_unsynced ON usage(synced_at)`,
    `CREATE TRIGGER usage_no_delete BEFORE DELETE ON usage BEGIN SELECT RAISE(ABORT,'usage is append only'); END`,
    `CREATE TRIGGER usage_fixed BEFORE UPDATE OF id,contract_id,kind,quantity,at ON usage BEGIN SELECT RAISE(ABORT,'usage is append only'); END`,
  ],
];

/** upTo 只给升级测试用：先停在旧版本，再升到最新。 */
export function migrate(storage: DurableObjectStorage, upTo = migrations.length) {
  storage.transactionSync(() => {
    storage.sql.exec("CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY,value TEXT NOT NULL)");
    const row = storage.sql
      .exec<{ value: string }>("SELECT value FROM metadata WHERE key='schema_version'")
      .toArray()[0];
    const version = Number(row?.value ?? 0);
    need(version <= migrations.length, 503, "unsupported_schema_version");
    for (let i = version; i < upTo; i++) {
      for (const sql of migrations[i]) storage.sql.exec(sql);
      storage.sql.exec(
        "INSERT INTO metadata VALUES('schema_version',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
        String(i + 1),
      );
    }
  });
}
