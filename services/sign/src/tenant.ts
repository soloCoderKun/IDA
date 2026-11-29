import { DurableObject } from "cloudflare:workers";
import { createHmac } from "node:crypto";
import {
  type Actor,
  type Env,
  Fault,
  type Locale,
  type Reply,
  checkKey,
  fileKey,
  linkMac,
  linkUrl,
  need,
  newPasscode,
  nowIso,
  passcodeHash,
  random,
  sameText,
  sha256,
  uuid,
  webhookSecret,
} from "./core";
import { type MailFacts, mailReady, renderMail, sendMail } from "./mail";
import { sealingFromEnv, signPdf, timestampPdf } from "./pades";
import { type Ink, type Mark, inkLength, stampPdf } from "./pdf";
import { migrate } from "./schema";

// 同意文言（三语同义）。签署时记下签署人看到的是哪种语言的哪句。改文言要换版本号。
export const CONSENT_VERSION = "2026-11-29";
export const CONSENT_TEXTS: Record<Locale, string> = {
  ja: "契約の内容を確認し、電子署名することに同意します",
  en: "I have reviewed the contents of this agreement and agree to sign it electronically.",
  zh: "我已确认合同内容，同意以电子方式签署。",
};
export const MAX_DOCUMENTS = 10;
const RETRY_MAX = 10;
export const PASSCODE_HOURS = 72;
export const PASS_HOURS = 24;
const PASSCODE_TRIES = 5;

type Row = Record<string, SqlStorageValue>;
interface Contract extends Row {
  id: string;
  title: string;
  metadata: string;
  external_ref: string | null;
  status: string;
  rev: number;
  by_email: number;
  passcode: number;
  created_at: string;
  sent_at: string | null;
  concluded_at: string | null;
  cancelled_at: string | null;
  cancel_reason: string | null;
  cancelled_by: string | null;
}
interface Document extends Row {
  id: string;
  contract_id: string;
  position: number;
  kind: string;
  name: string;
  object_key: string;
  sealed_key: string | null;
  sha256: string;
  size: number;
  page_count: number;
  final_key: string | null;
  final_sha256: string | null;
}
interface Recipient extends Row {
  id: string;
  contract_id: string;
  position: number;
  role: string;
  name: string;
  email: string | null;
  link_nonce: string | null;
  link_by_email: number;
  locale: string | null;
  status: string;
  viewed_at: string | null;
  signed_at: string | null;
}
interface Field extends Row {
  id: string;
  document_id: string;
  recipient_id: string;
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
}
interface Passcode extends Row {
  recipient_id: string;
  epoch: number;
  hash: string;
  expires_at: number;
  used_at: string | null;
  attempts: number;
  locked: number;
}
interface EventRow extends Row {
  seq: number;
  contract_id: string;
  type: string;
  actor_type: string;
  actor_id: string;
  actor_name: string;
  recipient_id: string | null;
  detail: string;
  at: string;
  prev_hash: string;
  hash: string;
}
export type Metadata = Record<string, string>;
export interface DraftInput {
  title: string;
  metadata: Metadata;
  externalRef: string | null;
}
export interface RecipientInput {
  id?: string;
  role: string;
  name: string;
  email: string | null;
  locale: string | null;
}
export interface FieldInput {
  documentId: string;
  recipientId: string;
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface Client {
  ip: string;
  userAgent: string;
}

// 这些事件会通知调用方（CONTRACT-07：由调用方自己写案件履历）。
const NOTIFY = new Set([
  "contract.sent",
  "recipient.opened",
  "document.signed",
  "recipient.signed",
  "contract.concluded",
  "contract.cancelled",
  "link.regenerated",
]);

export const eventHash = (e: Omit<EventRow, "hash" | "seq">) =>
  sha256(
    JSON.stringify([
      e.prev_hash,
      e.contract_id,
      e.type,
      e.actor_type,
      e.actor_id,
      e.actor_name,
      e.recipient_id,
      e.detail,
      e.at,
    ]),
  );

/** 一个租户一个实例、一个库。接口里没有「换租户」的参数。 */
export class TenantSigning extends DurableObject<Env> {
  private finalizing = new Map<string, Promise<void>>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => migrate(ctx.storage));
  }

  // ---------- 基础 ----------
  private rows<T extends Row>(sql: string, ...args: SqlStorageValue[]) {
    return this.ctx.storage.sql.exec<T>(sql, ...args).toArray();
  }
  private async guard<T>(tenantId: string, work: () => T | Promise<T>): Promise<Reply<T>> {
    try {
      // 实例第一次被用时记下自己属于谁，之后不一致一律拒绝。
      this.ctx.storage.sql.exec("INSERT OR IGNORE INTO metadata VALUES('tenant_id',?)", tenantId);
      const [own] = this.rows<{ value: string }>("SELECT value FROM metadata WHERE key='tenant_id'");
      need(own.value === tenantId, 404, "not_found");
      return { ok: true, value: await work() };
    } catch (cause) {
      if (!(cause instanceof Fault)) {
        console.error("signflow", cause instanceof Error ? cause.message : "unknown");
        return { ok: false, status: 500, code: "internal" };
      }
      return {
        ok: false,
        status: cause.status,
        code: cause.code,
        detail: cause.detail === undefined ? undefined : JSON.stringify(cause.detail),
      };
    }
  }
  private get tenantId() {
    return this.rows<{ value: string }>("SELECT value FROM metadata WHERE key='tenant_id'")[0].value;
  }
  private contract(id: string) {
    const [row] = this.rows<Contract>("SELECT * FROM contracts WHERE id=?", id);
    need(row, 404, "not_found");
    return row;
  }
  private draft(id: string) {
    const row = this.contract(id);
    need(row.status === "draft", 409, "not_draft");
    return row;
  }
  private documents(id: string) {
    return this.rows<Document>("SELECT * FROM documents WHERE contract_id=? ORDER BY position", id);
  }
  private recipients(id: string) {
    return this.rows<Recipient>("SELECT * FROM recipients WHERE contract_id=? ORDER BY position", id);
  }
  private fields(id: string) {
    return this.rows<Field>("SELECT * FROM fields WHERE contract_id=? ORDER BY document_id,page,y,x", id);
  }
  private touch(id: string) {
    this.ctx.storage.sql.exec("UPDATE contracts SET rev=rev+1 WHERE id=?", id);
  }
  private record(
    contractId: string,
    type: string,
    actor: { type: "operator" | "recipient" | "system"; id: string; name: string },
    detail: Record<string, unknown> = {},
    recipientId: string | null = null,
  ) {
    const [last] = this.rows<{ hash: string }>(
      "SELECT hash FROM events WHERE contract_id=? ORDER BY seq DESC LIMIT 1",
      contractId,
    );
    const event = {
      contract_id: contractId,
      type,
      actor_type: actor.type,
      actor_id: actor.id,
      actor_name: actor.name,
      recipient_id: recipientId,
      detail: JSON.stringify(detail),
      at: nowIso(),
      prev_hash: last?.hash ?? "",
    };
    const [{ seq }] = this.rows<{ seq: number }>(
      `INSERT INTO events(contract_id,type,actor_type,actor_id,actor_name,recipient_id,detail,at,prev_hash,hash)
       VALUES(?,?,?,?,?,?,?,?,?,?) RETURNING seq`,
      event.contract_id,
      event.type,
      event.actor_type,
      event.actor_id,
      event.actor_name,
      event.recipient_id,
      event.detail,
      event.at,
      event.prev_hash,
      eventHash(event),
    );
    if (NOTIFY.has(type)) this.queue("webhook", contractId, recipientId, seq);
  }
  // 邮件任务记下排队时的链接版本；之后链接换了，这个任务就作废。
  private queue(kind: string, contractId: string, recipientId: string | null, seq: number | null = null) {
    this.ctx.storage.sql.exec(
      `INSERT INTO outbox(kind,contract_id,recipient_id,event_seq,link_nonce,next_at,updated_at)
       VALUES(?1,?2,?3,?4,(SELECT link_nonce FROM recipients WHERE id=?3),?5,?6)`,
      kind,
      contractId,
      recipientId,
      seq,
      Date.now(),
      nowIso(),
    );
  }
  private async wake(at = Date.now()) {
    const current = await this.ctx.storage.getAlarm();
    if (current === null || current > at) await this.ctx.storage.setAlarm(at);
  }
  private operator = (actor: Actor) => ({ type: "operator" as const, ...actor });

  // ---------- 读 ----------
  private view(row: Contract) {
    const fields = this.fields(row.id);
    const signatures = this.rows<{ recipient_id: string; document_id: string; signed_at: string }>(
      "SELECT recipient_id,document_id,signed_at FROM signatures WHERE contract_id=?",
      row.id,
    );
    return {
      id: row.id,
      title: row.title,
      metadata: JSON.parse(row.metadata) as Metadata,
      externalRef: row.external_ref,
      status: row.status,
      passcode: !!row.passcode,
      createdAt: row.created_at,
      sentAt: row.sent_at,
      concludedAt: row.concluded_at,
      cancelledAt: row.cancelled_at,
      cancelReason: row.cancel_reason,
      cancelledBy: row.cancelled_by,
      documents: this.documents(row.id).map((d) => ({
        id: d.id,
        kind: d.kind,
        name: d.name,
        size: d.size,
        pageCount: d.page_count,
        sha256: d.sha256,
        finalSha256: d.final_sha256,
      })),
      recipients: this.recipients(row.id).map((r) => {
        const own = [...new Set(fields.filter((f) => f.recipient_id === r.id).map((f) => f.document_id))];
        const mail = this.rows<{ kind: string; status: string }>(
          "SELECT kind,status FROM outbox WHERE recipient_id=? AND kind='invite' ORDER BY id DESC LIMIT 1",
          r.id,
        )[0];
        return {
          id: r.id,
          role: r.role,
          name: r.name,
          email: r.email,
          locale: r.locale,
          // 进度只对签署人有定义（CONTRACT-01）；只读共享人怎么显示是规格缺口。
          status: r.role === "signer" ? r.status : null,
          viewedAt: r.viewed_at,
          signedAt: r.signed_at,
          inviteMail: mail?.status ?? null,
          passcode: row.passcode ? this.passcodeState(r.id) : null,
          documents: own.map((documentId) => ({
            documentId,
            signedAt:
              signatures.find((s) => s.recipient_id === r.id && s.document_id === documentId)
                ?.signed_at ?? null,
          })),
        };
      }),
      fields: fields.map((f) => ({
        documentId: f.document_id,
        recipientId: f.recipient_id,
        page: f.page,
        x: f.x,
        y: f.y,
        width: f.width,
        height: f.height,
      })),
    };
  }
  async get(tenantId: string, id: string) {
    return this.guard(tenantId, () => this.view(this.contract(id)));
  }
  async list(tenantId: string, status: string | null, limit: number, before: string | null) {
    return this.guard(tenantId, () =>
      this.rows<Contract & { signers: number; signed: number }>(
        `SELECT c.*,
          (SELECT COUNT(*) FROM recipients r WHERE r.contract_id=c.id AND r.role='signer') AS signers,
          (SELECT COUNT(*) FROM recipients r WHERE r.contract_id=c.id AND r.role='signer' AND r.status='signed') AS signed
         FROM contracts c WHERE (?1 IS NULL OR c.status=?1)
           AND (?2 IS NULL OR (c.created_at,c.id) < (SELECT created_at,id FROM contracts WHERE id=?2))
         ORDER BY c.created_at DESC, c.id DESC LIMIT ?3`,
        status,
        before,
        limit,
      ).map((c) => ({
        id: c.id,
        title: c.title,
        externalRef: c.external_ref,
        status: c.status,
        createdAt: c.created_at,
        signers: c.signers,
        signed: c.signed,
      })),
    );
  }
  async auditLog(tenantId: string, id: string) {
    return this.guard(tenantId, () => {
      const contract = this.view(this.contract(id));
      const events = this.rows<EventRow>("SELECT * FROM events WHERE contract_id=? ORDER BY seq", id);
      let prev = "";
      let intact = true;
      for (const e of events) {
        if (e.prev_hash !== prev || eventHash(e) !== e.hash) intact = false;
        prev = e.hash;
      }
      return {
        contract,
        intact,
        events: events.map((e) => ({
          seq: e.seq,
          type: e.type,
          actorType: e.actor_type,
          actorId: e.actor_id,
          actorName: e.actor_name,
          recipientId: e.recipient_id,
          detail: e.detail,
          at: e.at,
          hash: e.hash,
        })),
      };
    });
  }
  async feed(tenantId: string, after: number, limit: number) {
    return this.guard(tenantId, () =>
      this.rows<EventRow>("SELECT * FROM events WHERE seq>? ORDER BY seq LIMIT ?", after, limit).map((e) =>
        this.eventBody(e),
      ),
    );
  }
  // 给调用方的事件只有编号和状态，不带姓名、邮箱、IP。
  private eventBody(e: EventRow) {
    const [c] = this.rows<{ status: string; external_ref: string | null }>(
      "SELECT status,external_ref FROM contracts WHERE id=?",
      e.contract_id,
    );
    return {
      id: e.seq,
      type: e.type,
      contractId: e.contract_id,
      externalRef: c?.external_ref ?? null,
      status: c?.status ?? null,
      recipientId: e.recipient_id,
      at: e.at,
    };
  }
  async file(tenantId: string, id: string, documentId: string, final: boolean) {
    return this.guard(tenantId, () => {
      this.contract(id);
      const doc = this.documents(id).find((d) => d.id === documentId);
      need(doc, 404, "not_found");
      const key = final ? doc.final_key : (doc.sealed_key ?? doc.object_key);
      need(key, 409, "not_concluded");
      return {
        key: checkKey(tenantId, key),
        name: doc.name,
        sha256: final ? doc.final_sha256! : doc.sha256,
      };
    });
  }

  // ---------- 草稿 ----------
  async create(tenantId: string, actor: Actor, input: DraftInput) {
    return this.guard(tenantId, () => {
      const id = uuid();
      this.ctx.storage.transactionSync(() => {
        this.ctx.storage.sql.exec(
          `INSERT INTO contracts(id,title,property,amount,contract_date,special_terms,metadata,external_ref,status,created_at)
           VALUES(?,?,'','','','',?,?,'draft',?)`,
          id,
          input.title,
          JSON.stringify(input.metadata),
          input.externalRef,
          nowIso(),
        );
        this.record(id, "contract.created", this.operator(actor));
      });
      return this.view(this.contract(id));
    });
  }
  async update(tenantId: string, actor: Actor, id: string, input: Partial<DraftInput>) {
    return this.guard(tenantId, () => {
      const c = this.draft(id);
      this.ctx.storage.transactionSync(() => {
        this.ctx.storage.sql.exec(
          `UPDATE contracts SET title=?,metadata=?,external_ref=?,rev=rev+1 WHERE id=?`,
          input.title ?? c.title,
          input.metadata === undefined ? c.metadata : JSON.stringify(input.metadata),
          input.externalRef === undefined ? c.external_ref : input.externalRef,
          id,
        );
        this.record(id, "contract.updated", this.operator(actor), { changed: Object.keys(input) });
      });
      return this.view(this.contract(id));
    });
  }
  /** 上传前先确认能收，免得白写一份文件。 */
  async canAttach(tenantId: string, id: string) {
    return this.guard(tenantId, () => {
      this.draft(id);
      need(this.documents(id).length < MAX_DOCUMENTS, 422, "too_many_documents", { max: MAX_DOCUMENTS });
      return true;
    });
  }
  async attach(
    tenantId: string,
    actor: Actor,
    id: string,
    doc: { id: string; kind: string; name: string; key: string; sha256: string; size: number; pageCount: number },
  ) {
    return this.guard(tenantId, () => {
      this.draft(id);
      checkKey(tenantId, doc.key);
      const existing = this.documents(id);
      need(existing.length < MAX_DOCUMENTS, 422, "too_many_documents", { max: MAX_DOCUMENTS });
      this.ctx.storage.transactionSync(() => {
        this.ctx.storage.sql.exec(
          `INSERT INTO documents(id,contract_id,position,kind,name,object_key,sha256,size,page_count) VALUES(?,?,?,?,?,?,?,?,?)`,
          doc.id,
          id,
          Math.max(0, ...existing.map((d) => d.position + 1)),
          doc.kind,
          doc.name,
          doc.key,
          doc.sha256,
          doc.size,
          doc.pageCount,
        );
        this.touch(id);
        this.record(id, "document.added", this.operator(actor), {
          documentId: doc.id,
          kind: doc.kind,
          sha256: doc.sha256,
        });
      });
      return this.view(this.contract(id));
    });
  }
  async detach(tenantId: string, actor: Actor, id: string, documentId: string) {
    return this.guard(tenantId, async () => {
      this.draft(id);
      const doc = this.documents(id).find((d) => d.id === documentId);
      need(doc, 404, "not_found");
      this.ctx.storage.transactionSync(() => {
        this.ctx.storage.sql.exec("DELETE FROM fields WHERE document_id=?", documentId);
        this.ctx.storage.sql.exec("DELETE FROM documents WHERE id=?", documentId);
        this.touch(id);
        this.record(id, "document.removed", this.operator(actor), { documentId });
      });
      await this.env.FILES.delete(checkKey(tenantId, doc.object_key));
      return this.view(this.contract(id));
    });
  }
  async setRecipients(tenantId: string, actor: Actor, id: string, input: RecipientInput[]) {
    return this.guard(tenantId, () => {
      this.draft(id);
      const known = new Map(this.recipients(id).map((r) => [r.id, r]));
      const keep = new Set(input.map((r) => r.id).filter((x): x is string => !!x));
      for (const rid of keep) need(known.has(rid), 422, "unknown_recipient", { recipientId: rid });
      this.ctx.storage.transactionSync(() => {
        for (const old of known.values())
          if (!keep.has(old.id)) {
            this.ctx.storage.sql.exec("DELETE FROM fields WHERE recipient_id=?", old.id);
            this.ctx.storage.sql.exec("DELETE FROM recipients WHERE id=?", old.id);
          }
        input.forEach((r, position) => {
          if (r.id) {
            if (r.role === "viewer")
              this.ctx.storage.sql.exec("DELETE FROM fields WHERE recipient_id=?", r.id);
            this.ctx.storage.sql.exec(
              "UPDATE recipients SET position=?,role=?,name=?,email=?,locale=? WHERE id=?",
              position,
              r.role,
              r.name,
              r.email,
              r.locale,
              r.id,
            );
          } else
            this.ctx.storage.sql.exec(
              "INSERT INTO recipients(id,contract_id,position,role,name,email,locale) VALUES(?,?,?,?,?,?,?)",
              random(),
              id,
              position,
              r.role,
              r.name,
              r.email,
              r.locale,
            );
        });
        this.touch(id);
        this.record(id, "recipients.set", this.operator(actor), {
          signers: input.filter((r) => r.role === "signer").length,
          viewers: input.filter((r) => r.role === "viewer").length,
        });
      });
      return this.view(this.contract(id));
    });
  }
  async setFields(tenantId: string, actor: Actor, id: string, input: FieldInput[]) {
    return this.guard(tenantId, () => {
      this.draft(id);
      const signers = new Set(
        this.recipients(id)
          .filter((r) => r.role === "signer")
          .map((r) => r.id),
      );
      const docs = new Map(this.documents(id).map((d) => [d.id, d]));
      input.forEach((f, index) => {
        const doc = docs.get(f.documentId);
        need(doc, 422, "unknown_document", { index });
        need(doc.kind === "sign", 422, "attachment_has_no_fields", { index });
        need(signers.has(f.recipientId), 422, "not_a_signer", { index });
        need(f.page <= doc.page_count, 422, "page_out_of_range", { index });
        need(f.x + f.width <= 1.0001 && f.y + f.height <= 1.0001, 422, "field_outside_page", { index });
      });
      this.ctx.storage.transactionSync(() => {
        this.ctx.storage.sql.exec("DELETE FROM fields WHERE contract_id=?", id);
        for (const f of input)
          this.ctx.storage.sql.exec(
            "INSERT INTO fields(id,contract_id,document_id,recipient_id,page,x,y,width,height) VALUES(?,?,?,?,?,?,?,?,?)",
            uuid(),
            id,
            f.documentId,
            f.recipientId,
            f.page,
            f.x,
            f.y,
            f.width,
            f.height,
          );
        this.touch(id);
        this.record(id, "fields.set", this.operator(actor), { count: input.length });
      });
      return this.view(this.contract(id));
    });
  }
  async remove(tenantId: string, actor: Actor, id: string) {
    return this.guard(tenantId, async () => {
      this.draft(id);
      const keys = this.documents(id).map((d) => checkKey(tenantId, d.object_key));
      this.ctx.storage.transactionSync(() => {
        for (const table of ["fields", "documents", "recipients"])
          this.ctx.storage.sql.exec(`DELETE FROM ${table} WHERE contract_id=?`, id);
        this.ctx.storage.sql.exec("DELETE FROM contracts WHERE id=?", id);
        this.record(id, "contract.deleted", this.operator(actor));
      });
      if (keys.length) await this.env.FILES.delete(keys);
      return { deleted: true };
    });
  }

  // ---------- 发起、链接、取消 ----------
  async send(tenantId: string, actor: Actor, id: string, byEmail: boolean, passcode: boolean) {
    return this.guard(tenantId, async () => {
      const c = this.draft(id);
      // 演示环境：每个租户每天发起次数有上限，避免被当作免费的正式服务用。
      const cap = Number(this.env.DEMO_SENDS_PER_DAY ?? 0);
      if (cap > 0) {
        const [{ n }] = this.rows<{ n: number }>("SELECT COUNT(*) AS n FROM usage WHERE at>=?", new Date().toISOString().slice(0, 10));
        need(n < cap, 429, "demo_daily_limit", { perDay: cap });
      }
      const docs = this.documents(id);
      const people = this.recipients(id);
      const fields = this.fields(id);
      const signers = people.filter((r) => r.role === "signer");
      need(docs.some((d) => d.kind === "sign"), 422, "no_document_to_sign");
      need(signers.length, 422, "no_signer");
      const missing = signers.filter((r) => !fields.some((f) => f.recipient_id === r.id));
      need(!missing.length, 422, "signer_without_field", {
        recipients: missing.map((r) => ({ id: r.id, name: r.name })),
      });
      const unplaced = docs.filter(
        (d) => d.kind === "sign" && !fields.some((f) => f.document_id === d.id),
      );
      need(!unplaced.length, 422, "document_without_field", {
        documents: unplaced.map((d) => ({ id: d.id, name: d.name })),
      });
      if (byEmail) {
        need(mailReady(this.env), 409, "mail_not_configured");
        const without = people.filter((r) => !r.email);
        need(!without.length, 422, "recipient_without_email", {
          recipients: without.map((r) => ({ id: r.id, name: r.name })),
        });
      }
      const codes: { recipientId: string; name: string; passcode: string }[] = [];
      // 封存：核对上传时的哈希，再写进不可覆盖的位置。
      const sealed = new Map<string, string>();
      for (const d of docs) {
        const object = await this.env.FILES.get(checkKey(tenantId, d.object_key));
        need(object, 409, "document_missing", { documentId: d.id });
        const bytes = await object.arrayBuffer();
        need(sha256(bytes) === d.sha256, 409, "document_changed", { documentId: d.id });
        const key = fileKey("sealed", tenantId, `${id}/${d.id}-${d.sha256}.pdf`);
        await this.env.FILES.put(key, bytes, {
          onlyIf: new Headers({ "If-None-Match": "*" }),
          httpMetadata: { contentType: "application/pdf" },
        });
        sealed.set(d.id, key);
      }
      this.ctx.storage.transactionSync(() => {
        const now = this.contract(id);
        // 封存期间草稿被改过就不发，让操作人重看一遍。
        need(now.status === "draft" && now.rev === c.rev, 409, "changed_while_sending");
        for (const d of docs)
          this.ctx.storage.sql.exec("UPDATE documents SET sealed_key=? WHERE id=?", sealed.get(d.id)!, d.id);
        for (const r of people)
          this.ctx.storage.sql.exec(
            "UPDATE recipients SET link_nonce=?,link_by_email=? WHERE id=?",
            random(24),
            byEmail ? 1 : 0,
            r.id,
          );
        this.ctx.storage.sql.exec(
          "UPDATE contracts SET status='awaiting_signature',sent_at=?,by_email=?,passcode=? WHERE id=?",
          nowIso(),
          byEmail ? 1 : 0,
          passcode ? 1 : 0,
          id,
        );
        this.record(id, "contract.sent", this.operator(actor), {
          byEmail,
          passcode,
          documents: docs.map((d) => ({ id: d.id, kind: d.kind, name: d.name, sha256: d.sha256 })),
        });
        if (passcode)
          for (const r of people) codes.push({ recipientId: r.id, name: r.name, passcode: this.issue(r, actor) });
        else this.record(id, "passcode.disabled", this.operator(actor));
        if (byEmail) for (const r of people) this.queue("invite", id, r.id);
        // 按件计量：一次发起记 1 件（含多份文件也是 1 件）。和发起同一个事务，不会漏记、多记。
        this.ctx.storage.sql.exec(
          "INSERT INTO usage(id,contract_id,kind,quantity,at) VALUES(?,?,'envelope.sent',1,?)",
          uuid(),
          id,
          nowIso(),
        );
      });
      await this.env.FILES.delete(docs.map((d) => d.object_key)).catch(() => undefined);
      await this.wake();
      // 口令只在这里给一次，之后只能重新生成。
      return { contract: this.view(this.contract(id)), passcodes: codes };
    });
  }
  async links(tenantId: string, route: string, id: string) {
    return this.guard(tenantId, () => {
      const c = this.contract(id);
      need(c.status !== "draft", 409, "not_sent");
      need(c.status !== "cancelled", 409, "cancelled");
      return this.recipients(id).map((r) => ({
        recipientId: r.id,
        name: r.name,
        role: r.role,
        url: this.linkOf(route, r),
      }));
    });
  }
  private linkOf(route: string, r: Recipient) {
    return linkUrl(this.env, route, {
      tenantId: this.tenantId,
      contractId: r.contract_id,
      recipientId: r.id,
      nonce: r.link_nonce!,
    }, r.locale);
  }
  async regenerate(
    tenantId: string,
    route: string,
    actor: Actor,
    id: string,
    recipientId: string,
    byEmail: boolean,
  ) {
    return this.guard(tenantId, async () => {
      const c = this.contract(id);
      need(c.status === "awaiting_signature", 409, "not_awaiting");
      const r = this.recipients(id).find((x) => x.id === recipientId);
      need(r, 404, "not_found");
      if (byEmail) {
        need(mailReady(this.env), 409, "mail_not_configured");
        need(r.email, 422, "recipient_without_email", { recipients: [{ id: r.id, name: r.name }] });
      }
      let code: string | null = null;
      this.ctx.storage.transactionSync(() => {
        // 还没寄出的旧邀请一律作废，否则重试时会把新链接寄出去。
        this.ctx.storage.sql.exec(
          "UPDATE outbox SET status='dropped',updated_at=? WHERE recipient_id=? AND status='queued' AND kind<>'webhook'",
          nowIso(),
          r.id,
        );
        this.ctx.storage.sql.exec(
          "UPDATE recipients SET link_nonce=?,link_by_email=? WHERE id=?",
          random(24),
          byEmail ? 1 : 0,
          r.id,
        );
        this.record(id, "link.regenerated", this.operator(actor), { byEmail }, r.id);
        if (c.passcode) code = this.issue(r, actor);
        if (byEmail) this.queue("invite", id, r.id);
      });
      await this.wake();
      const fresh = this.recipients(id).find((x) => x.id === recipientId)!;
      return { recipientId, url: this.linkOf(route, fresh), passcode: code };
    });
  }
  async cancel(tenantId: string, actor: Actor, id: string, reason: string) {
    return this.guard(tenantId, async () => {
      const c = this.contract(id);
      need(c.status === "draft" || c.status === "awaiting_signature", 409, "already_final");
      // 全员已签、只差生成成品的，按规则会自动缔结，不能再取消。
      need(c.status === "draft" || !this.allSigned(id), 409, "all_signed");
      this.ctx.storage.transactionSync(() => {
        this.ctx.storage.sql.exec(
          "UPDATE contracts SET status='cancelled',cancelled_at=?,cancel_reason=?,cancelled_by=? WHERE id=?",
          nowIso(),
          reason,
          actor.name,
          id,
        );
        this.ctx.storage.sql.exec(
          "UPDATE outbox SET status='dropped',updated_at=? WHERE contract_id=? AND status='queued' AND kind<>'webhook'",
          nowIso(),
          id,
        );
        this.record(id, "contract.cancelled", this.operator(actor), { reason });
      });
      await this.wake();
      return this.view(this.contract(id));
    });
  }

  // ---------- 口令（CONTRACT-11） ----------
  private passcodeOf(recipientId: string) {
    return this.rows<Passcode>("SELECT * FROM passcodes WHERE recipient_id=?", recipientId)[0];
  }
  private passcodeState(recipientId: string) {
    const p = this.passcodeOf(recipientId);
    if (!p) return null;
    if (p.locked) return "locked";
    if (p.used_at) return "used";
    return p.expires_at <= Date.now() ? "expired" : "issued";
  }
  /** 新口令；旧口令、旧的通过状态、锁定一起作废。返回的明文只经手，不保存。 */
  private issue(r: Recipient, actor: Actor) {
    const epoch = (this.passcodeOf(r.id)?.epoch ?? 0) + 1;
    const code = newPasscode();
    this.ctx.storage.sql.exec("DELETE FROM passes WHERE recipient_id=?", r.id);
    this.ctx.storage.sql.exec(
      `INSERT INTO passcodes(recipient_id,epoch,hash,expires_at) VALUES(?,?,?,?)
       ON CONFLICT(recipient_id) DO UPDATE SET epoch=excluded.epoch,hash=excluded.hash,
         expires_at=excluded.expires_at,used_at=NULL,attempts=0,locked=0`,
      r.id,
      epoch,
      passcodeHash(this.env, this.tenantId, r.id, epoch, code),
      Date.now() + PASSCODE_HOURS * 3600_000,
    );
    this.record(
      r.contract_id,
      epoch === 1 ? "passcode.issued" : "passcode.regenerated",
      this.operator(actor),
      {},
      r.id,
    );
    return code;
  }
  async reissue(tenantId: string, actor: Actor, id: string, recipientId: string) {
    return this.guard(tenantId, () => {
      const c = this.contract(id);
      const r = this.recipients(id).find((x) => x.id === recipientId);
      need(r, 404, "not_found");
      need(c.status === "awaiting_signature" || c.status === "concluded", 409, "not_awaiting");
      need(c.passcode, 409, "passcode_not_used");
      return {
        recipientId,
        passcode: this.ctx.storage.transactionSync(() => this.issue(r, actor)),
      };
    });
  }
  async enterPasscode(tenantId: string, recipientId: string, mac: string, code: string, client: Client) {
    return this.guard(tenantId, () => {
      const { r, c } = this.byLink(recipientId, mac);
      need(c.passcode, 409, "passcode_not_used");
      const pass = random(32);
      // 输错的次数要提交进库，所以事务里不抛错，出来再抛。
      const result = this.ctx.storage.transactionSync(() => {
        const p = this.passcodeOf(r.id);
        const who = { type: "recipient" as const, id: r.id, name: r.name };
        const from = { ip: client.ip, userAgent: client.userAgent };
        if (!p || p.locked) return "passcode_locked";
        if (p.used_at || p.expires_at <= Date.now()) return "passcode_expired";
        if (!sameText(p.hash, passcodeHash(this.env, this.tenantId, r.id, p.epoch, code))) {
          const attempts = p.attempts + 1;
          const locked = attempts >= PASSCODE_TRIES;
          this.ctx.storage.sql.exec(
            "UPDATE passcodes SET attempts=?,locked=? WHERE recipient_id=?",
            attempts,
            locked ? 1 : 0,
            r.id,
          );
          this.record(c.id, "passcode.failed", who, { attempts, ...from }, r.id);
          if (locked) this.record(c.id, "passcode.locked", who, {}, r.id);
          return locked ? "passcode_locked" : "passcode_wrong";
        }
        this.ctx.storage.sql.exec("UPDATE passcodes SET used_at=? WHERE recipient_id=?", nowIso(), r.id);
        this.ctx.storage.sql.exec(
          "INSERT INTO passes(hash,recipient_id,epoch,expires_at) VALUES(?,?,?,?)",
          sha256(pass),
          r.id,
          p.epoch,
          Date.now() + PASS_HOURS * 3600_000,
        );
        this.record(c.id, "passcode.verified", who, from, r.id);
        return "ok";
      });
      need(result === "ok", result === "passcode_locked" ? 423 : 403, result);
      return { pass };
    });
  }

  // ---------- 签署页 ----------
  /** 链接有效，而且（要口令的）这个浏览器已经通过口令。看和签都从这里进。 */
  private byToken(recipientId: string, mac: string, pass: string | null) {
    const found = this.byLink(recipientId, mac);
    if (found.c.passcode) {
      const p = this.passcodeOf(recipientId);
      const [ok] = pass
        ? this.rows<{ epoch: number }>(
            "SELECT epoch FROM passes WHERE hash=? AND recipient_id=? AND epoch=? AND expires_at>?",
            sha256(pass),
            recipientId,
            p?.epoch ?? -1,
            Date.now(),
          )
        : [];
      need(ok, 403, "passcode_required", { state: this.passcodeState(recipientId) ?? "locked" });
    }
    return found;
  }
  private byLink(recipientId: string, mac: string) {
    const [r] = this.rows<Recipient>("SELECT * FROM recipients WHERE id=?", recipientId);
    need(r?.link_nonce, 404, "link_invalid");
    const expected = linkMac(this.env, {
      tenantId: this.tenantId,
      contractId: r.contract_id,
      recipientId: r.id,
      nonce: r.link_nonce,
    });
    need(sameText(expected, mac), 404, "link_invalid");
    return { r, c: this.contract(r.contract_id) };
  }
  async open(tenantId: string, company: string, recipientId: string, mac: string, pass: string | null, client: Client) {
    return this.guard(tenantId, async () => {
      const { r, c } = this.byToken(recipientId, mac, pass);
      if (c.status !== "cancelled")
        this.ctx.storage.transactionSync(() => {
          if (c.status === "awaiting_signature" && r.status === "unopened")
            this.ctx.storage.sql.exec(
              "UPDATE recipients SET status='viewed',viewed_at=? WHERE id=?",
              nowIso(),
              r.id,
            );
          this.record(
            c.id,
            "recipient.opened",
            { type: "recipient", id: r.id, name: r.name },
            { ip: client.ip, userAgent: client.userAgent },
            r.id,
          );
        });
      await this.wake();
      const base = {
        company,
        title: c.title,
        name: r.name,
        role: r.role,
        contractStatus: c.status,
        locale: r.locale,
        consent: { version: CONSENT_VERSION, text: CONSENT_TEXTS[(r.locale ?? "ja") as Locale], texts: CONSENT_TEXTS },
      };
      // 取消后不再给看内容；只剩状态。
      if (c.status === "cancelled") return { ...base, status: null, documents: [] };
      const fresh = this.recipients(c.id).find((x) => x.id === r.id)!;
      const fields = this.fields(c.id).filter((f) => f.recipient_id === r.id);
      const signed = this.rows<{ document_id: string; signed_at: string }>(
        "SELECT document_id,signed_at FROM signatures WHERE recipient_id=?",
        r.id,
      );
      return {
        ...base,
        status: fresh.status,
        documents: this.documents(c.id).map((d) => ({
          id: d.id,
          kind: d.kind,
          name: d.name,
          pageCount: d.page_count,
          sha256: d.sha256,
          signedAt: signed.find((s) => s.document_id === d.id)?.signed_at ?? null,
          // 只给本人的签名框，不给别人的姓名、邮箱、进度。
          fields: fields
            .filter((f) => f.document_id === d.id)
            .map((f) => ({ page: f.page, x: f.x, y: f.y, width: f.width, height: f.height })),
        })),
      };
    });
  }
  async publicFile(tenantId: string, recipientId: string, mac: string, pass: string | null, documentId: string) {
    return this.guard(tenantId, () => {
      const { c } = this.byToken(recipientId, mac, pass);
      need(c.status === "awaiting_signature" || c.status === "concluded", 409, "cancelled");
      const doc = this.documents(c.id).find((d) => d.id === documentId);
      need(doc?.sealed_key, 404, "not_found");
      return {
        key: checkKey(tenantId, doc.final_key ?? doc.sealed_key),
        sha256: doc.final_sha256 ?? doc.sha256,
        name: doc.name,
      };
    });
  }
  async sign(
    tenantId: string,
    recipientId: string,
    mac: string,
    pass: string | null,
    input: { documentId: string; documentSha256: string; consentVersion: string; consentLocale: Locale; ink: Ink },
    client: Client,
  ) {
    return this.guard(tenantId, async () => {
      const first = this.byToken(recipientId, mac, pass);
      const contractId = first.c.id;
      need(first.r.role === "signer", 403, "viewer_cannot_sign");
      need(input.consentVersion === CONSENT_VERSION, 422, "consent_required");
      need(inkLength(input.ink) >= 0.3, 422, "signature_blank");
      // 再核对一次封存的文件，防止存储里的文件被换过。
      const target = this.documents(contractId).find((d) => d.id === input.documentId);
      need(target?.sealed_key, 404, "not_found");
      const object = await this.env.FILES.get(checkKey(tenantId, target.sealed_key));
      need(object && sha256(await object.arrayBuffer()) === target.sha256, 409, "document_changed");
      this.ctx.storage.transactionSync(() => {
        // await 之后链接可能被重新生成、合同可能被取消，全部重查。
        const { r, c } = this.byToken(recipientId, mac, pass);
        need(c.status === "awaiting_signature", 409, "not_signable", { status: c.status });
        need(r.status !== "signed", 409, "already_signed");
        need(r.status === "viewed", 409, "open_first");
        need(input.documentSha256 === target.sha256, 409, "document_changed");
        const own = [
          ...new Set(
            this.fields(c.id)
              .filter((f) => f.recipient_id === r.id)
              .map((f) => f.document_id),
          ),
        ];
        need(own.includes(target.id), 403, "no_field_on_document");
        const done = new Set(
          this.rows<{ document_id: string }>("SELECT document_id FROM signatures WHERE recipient_id=?", r.id).map(
            (s) => s.document_id,
          ),
        );
        need(!done.has(target.id), 409, "already_signed");
        const at = nowIso();
        this.ctx.storage.sql.exec(
          "INSERT INTO signatures(recipient_id,document_id,contract_id,ink,document_sha256,consent_version,signed_at) VALUES(?,?,?,?,?,?,?)",
          r.id,
          target.id,
          c.id,
          JSON.stringify(input.ink),
          target.sha256,
          CONSENT_VERSION,
          at,
        );
        done.add(target.id);
        const who = { type: "recipient" as const, id: r.id, name: r.name };
        this.record(
          c.id,
          "document.signed",
          who,
          {
            documentId: target.id,
            documentSha256: target.sha256,
            inkSha256: sha256(JSON.stringify(input.ink)),
            consent: CONSENT_TEXTS[input.consentLocale],
            consentLocale: input.consentLocale,
            consentVersion: CONSENT_VERSION,
            ip: client.ip,
            userAgent: client.userAgent,
          },
          r.id,
        );
        if (own.every((d) => done.has(d))) {
          this.ctx.storage.sql.exec("UPDATE recipients SET status='signed',signed_at=? WHERE id=?", at, r.id);
          this.record(c.id, "recipient.signed", who, {}, r.id);
        }
      });
      await this.wake();
      if (this.allSigned(contractId))
        // 成品没生成成功也不影响这次签名；alarm 会接着重试。
        await this.finalize(contractId).catch((cause) =>
          console.error("finalize", cause instanceof Error ? cause.message : "unknown"),
        );
      const after = this.contract(contractId);
      return {
        status: this.recipients(contractId).find((x) => x.id === recipientId)!.status,
        contractStatus: after.status,
      };
    });
  }

  // ---------- 缔结 ----------
  private allSigned(id: string) {
    const signers = this.recipients(id).filter((r) => r.role === "signer");
    return signers.length > 0 && signers.every((r) => r.status === "signed");
  }
  private finalize(id: string) {
    let running = this.finalizing.get(id);
    if (!running) {
      running = this.buildFinal(id).finally(() => this.finalizing.delete(id));
      this.finalizing.set(id, running);
    }
    return running;
  }
  private async buildFinal(id: string) {
    const c = this.contract(id);
    if (c.status !== "awaiting_signature" || !this.allSigned(id)) return;
    const tenantId = this.tenantId;
    const docs = this.documents(id);
    const fields = this.fields(id);
    const inks = new Map(
      this.rows<{ recipient_id: string; document_id: string; ink: string }>(
        "SELECT recipient_id,document_id,ink FROM signatures WHERE contract_id=?",
        id,
      ).map((s) => [`${s.recipient_id}/${s.document_id}`, JSON.parse(s.ink) as Ink]),
    );
    // 开了封印就每份成品都加（文档时间戳或 PAdES 签名）；时间戳拿不到就整次作废，alarm 稍后重试。
    const sealing = await sealingFromEnv(this.env);
    const results: { id: string; key: string; sha256: string; signature: { level: string; timestamp: string | null; certificateSha256: string | null } | null }[] = [];
    for (const d of docs.filter((x) => x.kind === "sign")) {
      const object = await this.env.FILES.get(checkKey(tenantId, d.sealed_key!));
      need(object, 503, "document_missing");
      const bytes = await object.arrayBuffer();
      need(sha256(bytes) === d.sha256, 409, "document_changed");
      const marks: Mark[] = fields
        .filter((f) => f.document_id === d.id)
        .map((f) => ({
          page: f.page,
          x: f.x,
          y: f.y,
          width: f.width,
          height: f.height,
          ink: inks.get(`${f.recipient_id}/${d.id}`)!,
        }));
      const demo = this.env.DEMO === "true";
      const stamped = await stampPdf(bytes, marks, docs.length > 1 ? `${c.title} ${d.name}` : c.title, { demo });
      let output: Uint8Array;
      let signature: (typeof results)[number]["signature"] = null;
      if (sealing?.mode === "doc-timestamp") {
        const sealed = await timestampPdf(stamped, { tsaUrl: sealing.tsaUrl });
        output = sealed.bytes;
        signature = { level: sealed.level, timestamp: sealed.timestamp, certificateSha256: null };
      } else if (sealing?.mode === "local") {
        const signed = await signPdf(stamped, {
          signer: sealing.signer,
          tsaUrl: sealing.tsaUrl,
          name: demo ? "Alpha Sign (DEMO)" : "Alpha Sign",
          reason: demo
            ? "DEMO - test only, no legal effect / デモ・テスト用（法的効力なし）"
            : "Alpha Sign: all signatures completed / 全員の署名完了",
          location: this.env.PUBLIC_ORIGIN || undefined,
        });
        output = signed.bytes;
        signature = { level: signed.level, timestamp: signed.timestamp, certificateSha256: signed.certificateSha256 };
      } else output = await stamped.save({ updateFieldAppearances: false });
      const digest = sha256(output);
      const key = fileKey("sealed", tenantId, `${id}/final-${d.id}-${digest}.pdf`);
      await this.env.FILES.put(key, output, {
        onlyIf: new Headers({ "If-None-Match": "*" }),
        httpMetadata: { contentType: "application/pdf" },
      });
      results.push({ id: d.id, key, sha256: digest, signature });
    }
    this.ctx.storage.transactionSync(() => {
      const now = this.contract(id);
      if (now.status !== "awaiting_signature" || !this.allSigned(id)) return;
      for (const r of results)
        this.ctx.storage.sql.exec(
          "UPDATE documents SET final_key=?,final_sha256=? WHERE id=?",
          r.key,
          r.sha256,
          r.id,
        );
      this.ctx.storage.sql.exec(
        "UPDATE contracts SET status='concluded',concluded_at=? WHERE id=?",
        nowIso(),
        id,
      );
      this.record(id, "contract.concluded", { type: "system", id: "system", name: "system" }, {
        documents: results.map((r) => ({ id: r.id, finalSha256: r.sha256, ...(r.signature ? { pades: r.signature } : {}) })),
        attachments: docs
          .filter((d) => d.kind === "attachment")
          .map((d) => ({ id: d.id, sha256: d.sha256 })),
      });
      // 通知里带链接，所以只寄给「现在这条链接就是邮件给的」人。
      for (const r of this.recipients(id)) if (r.email && r.link_by_email) this.queue("concluded", id, r.id);
    });
    await this.wake();
  }

  // ---------- 按件计量 ----------
  /** 本租户的用量（按月）。D1 同步失败也不影响这里的数字。 */
  async usage(tenantId: string, month: string | null) {
    return this.guard(tenantId, () =>
      this.rows<{ month: string; kind: string; quantity: number }>(
        `SELECT substr(at,1,7) AS month, kind, SUM(quantity) AS quantity FROM usage
         WHERE (?1 IS NULL OR substr(at,1,7)=?1) GROUP BY month, kind ORDER BY month DESC`,
        month,
      ),
    );
  }
  /** 把还没同步的用量写进 D1（按 id 去重，重复写不会多算）。 */
  private async syncUsage() {
    const rows = this.rows<{ id: string; contract_id: string; kind: string; quantity: number; at: string }>(
      "SELECT id,contract_id,kind,quantity,at FROM usage WHERE synced_at IS NULL ORDER BY at LIMIT 50",
    );
    if (!rows.length) return false;
    const tenantId = this.tenantId;
    const now = nowIso();
    await this.env.DIRECTORY.batch(
      rows.map((r) =>
        this.env.DIRECTORY.prepare(
          "INSERT OR IGNORE INTO usage(id,tenant_id,contract_id,kind,quantity,at,recorded_at) VALUES(?,?,?,?,?,?,?)",
        ).bind(r.id, tenantId, r.contract_id, r.kind, r.quantity, r.at, now),
      ),
    );
    for (const r of rows) this.ctx.storage.sql.exec("UPDATE usage SET synced_at=? WHERE id=?", now, r.id);
    return rows.length === 50;
  }

  // ---------- 发件箱：邮件与 webhook，至少一次 ----------
  async alarm() {
    let retryUsage = false;
    try {
      retryUsage = await this.syncUsage();
    } catch (cause) {
      retryUsage = true;
      console.error("usage", cause instanceof Error ? cause.message : "unknown");
    }
    const pending = this.rows<{ id: string }>("SELECT id FROM contracts WHERE status='awaiting_signature'").filter(
      (c) => this.allSigned(c.id),
    );
    let retryFinal = false;
    for (const c of pending)
      await this.finalize(c.id).catch((cause) => {
        retryFinal = true;
        console.error("finalize", cause instanceof Error ? cause.message : "unknown");
      });
    const due = this.rows<Row & { id: number; kind: string; contract_id: string; recipient_id: string; event_seq: number; link_nonce: string | null; attempts: number }>(
      "SELECT * FROM outbox WHERE status='queued' AND next_at<=? ORDER BY id LIMIT 20",
      Date.now(),
    );
    if (due.length) {
      const tenant = await this.env.DIRECTORY.prepare("SELECT name,route,webhook_url,status FROM tenants WHERE id=?")
        .bind(this.tenantId)
        .first<{ name: string; route: string; webhook_url: string | null; status: string }>();
      for (const item of due) {
        let status = "queued";
        let error: string | null = null;
        try {
          status =
            item.kind === "webhook"
              ? await this.deliverWebhook(item.event_seq, tenant?.webhook_url ?? null)
              : await this.deliverMail(item, tenant);
        } catch (cause) {
          error = cause instanceof Error ? cause.message.slice(0, 200) : "unknown";
          status = item.attempts + 1 >= RETRY_MAX ? "failed" : "queued";
        }
        this.ctx.storage.sql.exec(
          "UPDATE outbox SET status=?,attempts=attempts+1,next_at=?,last_error=?,updated_at=? WHERE id=? AND status='queued'",
          status,
          Date.now() + Math.min(2 ** item.attempts * 15_000, 6 * 3600_000),
          error,
          nowIso(),
          item.id,
        );
      }
    }
    const [next] = this.rows<{ at: number | null }>("SELECT MIN(next_at) AS at FROM outbox WHERE status='queued'");
    const times = [next?.at, retryFinal || retryUsage ? Date.now() + 30_000 : null].filter((t): t is number => t != null);
    if (times.length) await this.wake(Math.min(...times));
  }
  private async deliverMail(
    item: { kind: string; contract_id: string; recipient_id: string; link_nonce: string | null },
    tenant: { name: string; route: string; status: string } | null,
  ) {
    const c = this.contract(item.contract_id);
    const r = this.recipients(c.id).find((x) => x.id === item.recipient_id);
    // 取消、停用后不再发；只在对应状态下发对应的信。
    const right = item.kind === "invite" ? "awaiting_signature" : "concluded";
    if (!tenant || tenant.status !== "active" || !r?.email || !r.link_nonce || c.status !== right) return "dropped";
    // 取出任务之后链接可能已被重新生成，寄出前再核对一次版本。
    if (item.link_nonce !== r.link_nonce || !r.link_by_email) return "dropped";
    return sendMail(this.env, r.email, this.facts(item.kind, tenant, c, r));
  }
  private facts(kind: string, tenant: { name: string; route: string }, c: Contract, r: Recipient): MailFacts {
    return {
      kind: kind === "concluded" ? "concluded" : "invite",
      company: tenant.name,
      title: c.title,
      name: r.name,
      role: r.role,
      link: this.linkOf(tenant.route, r),
      passcode: !!c.passcode,
      locale: (r.locale ?? "ja") as Locale,
    };
  }
  private async deliverWebhook(seq: number, url: string | null) {
    if (!url) return "dropped";
    const [event] = this.rows<EventRow>("SELECT * FROM events WHERE seq=?", seq);
    if (!event) return "dropped";
    const body = JSON.stringify(this.eventBody(event));
    const t = Math.floor(Date.now() / 1000);
    const signature = createHmac("sha256", webhookSecret(this.env, this.tenantId)).update(`${t}.${body}`).digest("hex");
    const response = await fetch(url, {
      method: "POST",
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
      headers: {
        "content-type": "application/json",
        "x-alpha-sign-event": String(seq),
        "x-alpha-sign-signature": `t=${t},v1=${signature}`,
      },
      body,
    });
    await response.body?.cancel();
    need(response.status >= 200 && response.status < 300, 502, `webhook_${response.status}`);
    return "accepted";
  }
  /** 本地模式下看「会发出去的邮件长什么样」；不落库，现算。 */
  async localMail(tenantId: string, tenant: { name: string; route: string }) {
    return this.guard(tenantId, () => {
      need(this.env.MAIL_MODE === "local", 404, "not_found");
      return this.rows<{ kind: string; contract_id: string; recipient_id: string; status: string; link_nonce: string | null; updated_at: string }>(
        "SELECT * FROM outbox WHERE kind<>'webhook' ORDER BY id DESC LIMIT 50",
      ).flatMap((m) => {
        const [c] = this.rows<Contract>("SELECT * FROM contracts WHERE id=?", m.contract_id);
        const r = c && this.recipients(c.id).find((x) => x.id === m.recipient_id);
        if (!r?.link_nonce || !r.email) return [];
        const mail = renderMail({
          ...this.facts(m.kind, tenant, c, r),
          // 链接已换过的旧邮件，不能用新链接去还原。
          ...(m.link_nonce === r.link_nonce ? {} : { link: "（この時点のリンクは失効済み）" }),
        });
        return [{ to: r.email, status: m.status, at: m.updated_at, ...mail }];
      });
    });
  }
}
