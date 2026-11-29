import { type Context, Hono } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { z } from "zod";
import {
  type Actor,
  CONTRACT_STATUS,
  type Env,
  LOCALES,
  Fault,
  RECIPIENT_ROLE,
  checkKey,
  escapeHtml,
  fileKey,
  need,
  nowIso,
  random,
  readBounded,
  sameText,
  sha256,
  unwrap,
  uuid,
  webhookSecret,
} from "./core";
import { inspectPdf } from "./pdf";
import { registerSite } from "./site/pages";
import { r2Static, staticFile } from "./static";
import { PASS_HOURS, TenantSigning } from "./tenant";

export { TenantSigning };

interface Tenant {
  id: string;
  name: string;
  route: string;
}
type App = { Bindings: Env; Variables: { tenant: Tenant } };
const app = new Hono<App>();

const JSON_LIMIT = 512 * 1024;
async function json<T>(c: Context<App>, schema: z.ZodType<T>): Promise<T> {
  const bytes = await readBounded(c.req.raw, JSON_LIMIT);
  let raw: unknown;
  try {
    raw = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new Fault(400, "bad_json");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success)
    throw new Fault(
      422,
      "invalid_input",
      parsed.error.issues.slice(0, 5).map((i) => ({ path: i.path.join("."), code: i.code })),
    );
  return parsed.data;
}
// 单行文字：不许换行和控制字符（会进邮件标题、文件名）。
const line = (max: number, min = 1) =>
  z.string().trim().min(min).max(max).regex(new RegExp("^[^\\u0000-\\u001f\\u007f\\u2028\\u2029]*$"));
const block = (max: number) => z.string().max(max);

app.use("*", async (c, next) => {
  await next();
  const h = c.res.headers;
  h.set("X-Content-Type-Options", "nosniff");
  h.set("Referrer-Policy", "no-referrer");
  h.set("X-Frame-Options", "DENY");
  h.set("Strict-Transport-Security", "max-age=31536000");
  // 产品页自己定 CSP、缓存和 robots；其余（接口）一律最严。
  if (!h.has("X-Robots-Tag")) h.set("X-Robots-Tag", "noindex, nofollow");
  if (!c.req.path.startsWith("/console") && !h.has("Content-Security-Policy")) {
    h.set("Cache-Control", "no-store");
    h.set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'");
  }
});
app.onError((cause, c) => {
  if (cause instanceof Fault)
    return c.json({ error: { code: cause.code, detail: cause.detail } }, cause.status as 400);
  console.error("signflow", cause instanceof Error ? cause.message : "unknown");
  return c.json({ error: { code: "internal" } }, 500);
});
app.notFound(
  async (c) =>
    staticFile(c.req.path, c.req.method, c.env.DEMO === "true") ??
    (c.req.method === "GET" ? await r2Static(c.env.FILES, c.req.path) : null) ??
    c.json({ error: { code: "not_found" } }, 404),
);

app.get("/health/live", (c) => c.json({ ok: true, service: "alpha-sign" }));
app.get("/health/ready", async (c) => {
  const checks = {
    directory: await c.env.DIRECTORY.prepare("SELECT 1 FROM tenants LIMIT 1")
      .first()
      .then(() => true)
      .catch(() => false),
    masterKey: (c.env.MASTER_KEY?.length ?? 0) >= 32,
    adminToken: (c.env.ADMIN_TOKEN?.length ?? 0) >= 32,
    publicOrigin: /^https?:\/\/[^/]+$/.test(c.env.PUBLIC_ORIGIN),
    mail: c.env.MAIL_MODE,
  };
  const ready = checks.directory && checks.masterKey && checks.adminToken && checks.publicOrigin;
  return c.json({ ready, checks }, ready ? 200 : 503);
});

// ---------- 管理：开通租户、发放和吊销密钥（给部署方用） ----------
const bearer = (c: Context<App>, scheme: string) => {
  const [name, value] = (c.req.header("Authorization") ?? "").split(" ");
  return name === scheme ? (value ?? "") : "";
};
app.use("/admin/*", async (c, next) => {
  need((c.env.ADMIN_TOKEN?.length ?? 0) >= 32, 503, "admin_not_configured");
  need(sameText(bearer(c, "Bearer"), c.env.ADMIN_TOKEN), 401, "unauthorized");
  await next();
});
const webhookUrl = (env: Env) =>
  z
    .url()
    .max(500)
    .refine((v) => {
      const u = new URL(v);
      if (u.username || u.password) return false;
      return u.protocol === "https:" || (env.ENVIRONMENT === "local" && u.hostname === "localhost");
    })
    .nullable();
async function issueKey(env: Env, tenantId: string) {
  const id = random(9);
  const key = `sfk_${id}_${random(32)}`;
  await env.DIRECTORY.prepare("INSERT INTO api_keys(id,hash,tenant_id,created_at) VALUES(?,?,?,?)")
    .bind(id, sha256(key), tenantId, nowIso())
    .run();
  return { keyId: id, apiKey: key };
}
app.post("/admin/tenants", async (c) => {
  const input = await json(
    c,
    z.object({
      id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
      name: line(80),
      webhookUrl: webhookUrl(c.env).optional(),
    }),
  );
  const made = await c.env.DIRECTORY.prepare(
    "INSERT OR IGNORE INTO tenants(id,name,route,webhook_url,created_at) VALUES(?,?,?,?,?)",
  )
    .bind(input.id, input.name, random(12), input.webhookUrl ?? null, nowIso())
    .run();
  need(made.meta.changes, 409, "tenant_exists");
  return c.json(
    { id: input.id, ...(await issueKey(c.env, input.id)), webhookSecret: webhookSecret(c.env, input.id) },
    201,
  );
});
app.patch("/admin/tenants/:id", async (c) => {
  const input = await json(
    c,
    z.object({
      name: line(80).optional(),
      status: z.enum(["active", "suspended"]).optional(),
      webhookUrl: webhookUrl(c.env).optional(),
    }),
  );
  const row = await c.env.DIRECTORY.prepare("SELECT * FROM tenants WHERE id=?")
    .bind(c.req.param("id"))
    .first<{ name: string; status: string; webhook_url: string | null }>();
  need(row, 404, "not_found");
  await c.env.DIRECTORY.prepare("UPDATE tenants SET name=?,status=?,webhook_url=? WHERE id=?")
    .bind(
      input.name ?? row.name,
      input.status ?? row.status,
      input.webhookUrl === undefined ? row.webhook_url : input.webhookUrl,
      c.req.param("id"),
    )
    .run();
  return c.json({ ok: true });
});
app.post("/admin/tenants/:id/keys", async (c) => {
  const id = c.req.param("id");
  need(await c.env.DIRECTORY.prepare("SELECT 1 FROM tenants WHERE id=?").bind(id).first(), 404, "not_found");
  return c.json(await issueKey(c.env, id), 201);
});
app.delete("/admin/tenants/:id/keys/:keyId", async (c) => {
  const done = await c.env.DIRECTORY.prepare(
    "UPDATE api_keys SET revoked_at=? WHERE id=? AND tenant_id=? AND revoked_at IS NULL",
  )
    .bind(nowIso(), c.req.param("keyId"), c.req.param("id"))
    .run();
  need(done.meta.changes, 404, "not_found");
  return c.json({ ok: true });
});

app.get("/admin/applications", async (c) => {
  const q = z
    .object({ status: z.enum(["new", "contacted", "approved", "rejected"]).optional(), limit: z.coerce.number().int().min(1).max(200).default(50) })
    .safeParse(c.req.query());
  need(q.success, 422, "invalid_input");
  const { results } = await c.env.DIRECTORY.prepare(
    `SELECT id,created_at AS createdAt,company,name,email,volume,tools,lang,message,page_lang AS pageLang,status,note,updated_at AS updatedAt,mail_ok AS mailOk,mail_error AS mailError
     FROM applications WHERE (?1 IS NULL OR status=?1) ORDER BY created_at DESC LIMIT ?2`,
  )
    .bind(q.data.status ?? null, q.data.limit)
    .all<Record<string, string>>();
  return c.json({ applications: results.map((r) => ({ ...r, tools: JSON.parse(r.tools) })) });
});
app.patch("/admin/applications/:id", async (c) => {
  const input = await json(c, z.object({ status: z.enum(["new", "contacted", "approved", "rejected"]), note: block(2000).optional() }));
  const done = await c.env.DIRECTORY.prepare("UPDATE applications SET status=?,note=COALESCE(?,note),updated_at=? WHERE id=?")
    .bind(input.status, input.note ?? null, nowIso(), c.req.param("id"))
    .run();
  need(done.meta.changes, 404, "not_found");
  return c.json({ ok: true });
});
// 按件计量（为以后 Stripe 按件收费准备）：按租户、按月汇总 D1 里已同步的记录。
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
app.get("/admin/usage", async (c) => {
  const q = z.object({ month: month.optional(), tenant: z.string().max(64).optional() }).safeParse(c.req.query());
  need(q.success, 422, "invalid_input");
  const { results } = await c.env.DIRECTORY.prepare(
    `SELECT tenant_id AS tenantId, substr(at,1,7) AS month, kind, SUM(quantity) AS quantity, COUNT(*) AS records
     FROM usage WHERE (?1 IS NULL OR substr(at,1,7)=?1) AND (?2 IS NULL OR tenant_id=?2)
     GROUP BY tenant_id, month, kind ORDER BY month DESC, tenant_id`,
  )
    .bind(q.data.month ?? null, q.data.tenant ?? null)
    .all();
  return c.json({ usage: results });
});

// ---------- 调用方接口（客户的后端、插件用；租户只由密钥决定） ----------
app.use("/v1/*", async (c, next) => {
  const key = bearer(c, "Bearer");
  need(/^sfk_[\w-]{20,120}$/.test(key), 401, "unauthorized");
  const tenant = await c.env.DIRECTORY.prepare(
    `SELECT t.id,t.name,t.route FROM api_keys k JOIN tenants t ON t.id=k.tenant_id
     WHERE k.hash=? AND k.revoked_at IS NULL AND t.status='active'`,
  )
    .bind(sha256(key))
    .first<Tenant>();
  need(tenant, 401, "unauthorized");
  c.set("tenant", tenant);
  await next();
});
const stub = (c: Context<App>) => c.env.TENANTS.getByName(c.get("tenant").id);
const tid = (c: Context<App>) => c.get("tenant").id;
// 操作人由调用方给出，原样进签署记录（CONTRACT-06）；权限由调用方判断（CONTRACT-08）。
function actor(c: Context<App>): Actor {
  let name = "";
  try {
    name = decodeURIComponent(c.req.header("X-Actor-Name") ?? "");
  } catch {
    throw new Fault(400, "actor_required");
  }
  const parsed = z.object({ id: line(128), name: line(80) }).safeParse({ id: c.req.header("X-Actor-Id"), name });
  need(parsed.success, 400, "actor_required");
  return parsed.data;
}

// 通用的键值对（例如 amount、counterparty、contractDate），由调用方自己定义；整体替换。
const metadata = z
  .record(z.string().regex(/^[A-Za-z][A-Za-z0-9_.-]{0,39}$/), block(2000))
  .refine((m) => Object.keys(m).length <= 30, { message: "too_many_keys" })
  .refine((m) => JSON.stringify(m).length <= 16_000, { message: "metadata_too_large" });
const draftFields = {
  title: line(120),
  metadata,
  externalRef: line(200).nullable(),
};
app.get("/v1/contracts", async (c) => {
  const q = z
    .object({
      status: z.enum(CONTRACT_STATUS as [string, ...string[]]).optional(),
      limit: z.coerce.number().int().min(1).max(100).default(50),
      before: z.string().max(64).optional(),
    })
    .safeParse(c.req.query());
  need(q.success, 422, "invalid_input");
  return c.json({
    contracts: unwrap(await stub(c).list(tid(c), q.data.status ?? null, q.data.limit, q.data.before ?? null)),
  });
});
app.post("/v1/contracts", async (c) => {
  const who = actor(c);
  const input = await json(
    c,
    z.object({
      title: draftFields.title,
      metadata: draftFields.metadata.default({}),
      externalRef: draftFields.externalRef.default(null),
    }),
  );
  return c.json(unwrap(await stub(c).create(tid(c), who, input)), 201);
});
app.get("/v1/contracts/:id", async (c) => c.json(unwrap(await stub(c).get(tid(c), c.req.param("id")))));
app.patch("/v1/contracts/:id", async (c) => {
  const who = actor(c);
  const input = await json(c, z.strictObject(draftFields).partial());
  return c.json(unwrap(await stub(c).update(tid(c), who, c.req.param("id"), input)));
});
app.delete("/v1/contracts/:id", async (c) =>
  c.json(unwrap(await stub(c).remove(tid(c), actor(c), c.req.param("id")))),
);
app.post("/v1/contracts/:id/documents", async (c) => {
  const who = actor(c);
  const id = c.req.param("id");
  const q = z
    .object({ name: line(120), kind: z.enum(["sign", "attachment"]).default("sign") })
    .safeParse(c.req.query());
  need(q.success, 422, "invalid_input");
  need((c.req.header("Content-Type") ?? "").startsWith("application/pdf"), 415, "pdf_only");
  if (c.env.UPLOAD_LIMIT) need((await c.env.UPLOAD_LIMIT.limit({ key: tid(c) })).success, 429, "too_many_requests");
  unwrap(await stub(c).canAttach(tid(c), id));
  const bytes = await readBounded(c.req.raw, Number(c.env.MAX_PDF_BYTES));
  const { pageCount } = await inspectPdf(bytes);
  const documentId = uuid();
  const key = fileKey("work", tid(c), `${id}/${documentId}.pdf`);
  await c.env.FILES.put(key, bytes, { httpMetadata: { contentType: "application/pdf" } });
  const reply = await stub(c).attach(tid(c), who, id, {
    id: documentId,
    kind: q.data.kind,
    name: q.data.name,
    key,
    sha256: sha256(bytes),
    size: bytes.byteLength,
    pageCount,
  });
  if (!reply.ok) await c.env.FILES.delete(key);
  return c.json({ documentId, contract: unwrap(reply) }, 201);
});
app.delete("/v1/contracts/:id/documents/:doc", async (c) =>
  c.json(unwrap(await stub(c).detach(tid(c), actor(c), c.req.param("id"), c.req.param("doc")))),
);
async function pdfResponse(env: Env, tenantId: string, file: { key: string; name: string; sha256: string }) {
  const object = await env.FILES.get(checkKey(tenantId, file.key));
  need(object, 404, "not_found");
  const bytes = await object.arrayBuffer();
  // 给出去之前核对哈希：存储里的文件被换过就不给。
  need(sha256(bytes) === file.sha256, 409, "document_changed");
  const name = file.name.replace(/\.pdf$/i, "") + ".pdf";
  return new Response(bytes, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="document.pdf"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "X-Document-Sha256": file.sha256,
    },
  });
}
app.get("/v1/contracts/:id/documents/:doc/:which{source\\.pdf|final\\.pdf}", async (c) =>
  pdfResponse(
    c.env,
    tid(c),
    unwrap(await stub(c).file(tid(c), c.req.param("id"), c.req.param("doc"), c.req.param("which") === "final.pdf")),
  ),
);
app.put("/v1/contracts/:id/recipients", async (c) => {
  const who = actor(c);
  const input = await json(
    c,
    z.object({
      recipients: z
        .array(
          z.object({
            id: z.string().max(64).optional(),
            role: z.enum(RECIPIENT_ROLE as [string, ...string[]]),
            name: line(80),
            email: z.email().max(254).nullable().default(null),
            locale: z.enum(LOCALES).nullable().default(null),
          }),
        )
        .max(20),
    }),
  );
  return c.json(unwrap(await stub(c).setRecipients(tid(c), who, c.req.param("id"), input.recipients)));
});
const ratio = z.number().min(0).max(1);
app.put("/v1/contracts/:id/fields", async (c) => {
  const who = actor(c);
  const input = await json(
    c,
    z.object({
      fields: z
        .array(
          z.object({
            documentId: z.string().max(64),
            recipientId: z.string().max(64),
            page: z.number().int().min(1),
            x: ratio,
            y: ratio,
            width: z.number().min(0.02).max(1),
            height: z.number().min(0.01).max(1),
          }),
        )
        .max(200),
    }),
  );
  return c.json(unwrap(await stub(c).setFields(tid(c), who, c.req.param("id"), input.fields)));
});
// 只复制链接就不发邮件；明确写 delivery=email 才发。
const delivery = z.object({ delivery: z.enum(["link", "email"]).default("link") });
app.post("/v1/contracts/:id/send", async (c) => {
  const who = actor(c);
  // 口令默认开；关掉会记进签署记录（CONTRACT-11）。
  const input = await json(c, delivery.extend({ passcode: z.boolean().default(true) }));
  const id = c.req.param("id");
  const { contract, passcodes } = unwrap(
    await stub(c).send(tid(c), who, id, input.delivery === "email", input.passcode),
  );
  return c.json({ contract, passcodes, links: unwrap(await stub(c).links(tid(c), c.get("tenant").route, id)) });
});
app.get("/v1/contracts/:id/links", async (c) =>
  c.json({ links: unwrap(await stub(c).links(tid(c), c.get("tenant").route, c.req.param("id"))) }),
);
app.post("/v1/contracts/:id/recipients/:rid/link", async (c) => {
  const who = actor(c);
  const input = await json(c, delivery);
  return c.json(
    unwrap(
      await stub(c).regenerate(
        tid(c),
        c.get("tenant").route,
        who,
        c.req.param("id"),
        c.req.param("rid"),
        input.delivery === "email",
      ),
    ),
  );
});
app.post("/v1/contracts/:id/recipients/:rid/passcode", async (c) =>
  c.json(unwrap(await stub(c).reissue(tid(c), actor(c), c.req.param("id"), c.req.param("rid")))),
);
app.post("/v1/contracts/:id/cancel", async (c) => {
  const who = actor(c);
  const input = await json(c, z.object({ reason: z.string().trim().min(1).max(1000) }));
  return c.json(unwrap(await stub(c).cancel(tid(c), who, c.req.param("id"), input.reason)));
});
app.get("/v1/contracts/:id/audit", async (c) =>
  c.json(unwrap(await stub(c).auditLog(tid(c), c.req.param("id")))),
);
app.get("/v1/contracts/:id/audit.html", async (c) => {
  const log = unwrap(await stub(c).auditLog(tid(c), c.req.param("id")));
  const e = (v: unknown) => escapeHtml(String(v ?? ""));
  const rows = log.events
    .map(
      (x) =>
        `<tr><td>${e(x.at)}</td><td>${e(x.type)}</td><td>${e(x.actorName)}<br><small>${e(x.actorId)}</small></td><td><small>${e(x.detail)}</small></td><td><small>${e(x.hash)}</small></td></tr>`,
    )
    .join("");
  const docs = log.contract.documents
    .map((d) => `<tr><td>${e(d.name)}</td><td>${e(d.kind)}</td><td><small>${e(d.sha256)}</small></td><td><small>${e(d.finalSha256)}</small></td></tr>`)
    .join("");
  return c.html(
    `<!doctype html><html lang="ja"><meta charset="utf-8"><title>署名記録</title><style>body{font:12px/1.6 sans-serif;margin:24px}table{border-collapse:collapse;width:100%;margin:12px 0}td,th{border:1px solid #d2d6dc;padding:4px 6px;text-align:left;vertical-align:top;word-break:break-all}</style>` +
      `<h1>署名記録</h1><p>${e(log.contract.title)}<br>${e(log.contract.id)}<br>状態：${e(log.contract.status)}／記録の整合：${log.intact ? "OK" : "NG"}</p>` +
      `<table><tr><th>文書</th><th>種別</th><th>SHA-256（原本）</th><th>SHA-256（締結済み）</th></tr>${docs}</table>` +
      `<table><tr><th>日時（UTC）</th><th>内容</th><th>操作者</th><th>詳細</th><th>ハッシュ</th></tr>${rows}</table></html>`,
  );
});
app.get("/v1/events", async (c) => {
  const q = z
    .object({ after: z.coerce.number().int().min(0).default(0), limit: z.coerce.number().int().min(1).max(200).default(100) })
    .safeParse(c.req.query());
  need(q.success, 422, "invalid_input");
  return c.json({ events: unwrap(await stub(c).feed(tid(c), q.data.after, q.data.limit)) });
});
app.get("/v1/usage", async (c) => {
  const q = z.object({ month: month.optional() }).safeParse(c.req.query());
  need(q.success, 422, "invalid_input");
  return c.json({ usage: unwrap(await stub(c).usage(tid(c), q.data.month ?? null)) });
});
app.get("/v1/dev/mail", async (c) =>
  c.json({ mail: unwrap(await stub(c).localMail(tid(c), c.get("tenant"))) }),
);

// ---------- 签署页接口（不登录；凭链接 token） ----------
app.use("/sign-api/*", async (c, next) => {
  const ip = c.req.header("CF-Connecting-IP") ?? "unknown";
  if (c.env.PUBLIC_LIMIT) need((await c.env.PUBLIC_LIMIT.limit({ key: ip })).success, 429, "too_many_requests");
  await next();
});
async function signer(c: Context<App>) {
  const parts = bearer(c, "Signing").split(".");
  need(
    parts.length === 3 && parts.every((p) => /^[\w-]{10,64}$/.test(p)),
    404,
    "link_invalid",
  );
  const [route, recipientId, mac] = parts;
  const tenant = await c.env.DIRECTORY.prepare("SELECT id,name,route FROM tenants WHERE route=? AND status='active'")
    .bind(route)
    .first<Tenant>();
  need(tenant, 404, "link_invalid");
  return {
    tenant,
    recipientId,
    mac,
    pass: getCookie(c, `sf_${recipientId}`) ?? null,
    store: c.env.TENANTS.getByName(tenant.id),
  };
}
const client = (c: Context<App>) => ({
  ip: (c.req.header("CF-Connecting-IP") ?? "unknown").slice(0, 64),
  userAgent: (c.req.header("User-Agent") ?? "").slice(0, 300),
});
app.post("/sign-api/open", async (c) => {
  const s = await signer(c);
  return c.json(unwrap(await s.store.open(s.tenant.id, s.tenant.name, s.recipientId, s.mac, s.pass, client(c))));
});
app.post("/sign-api/passcode", async (c) => {
  const s = await signer(c);
  const input = await json(c, z.object({ passcode: z.string().regex(/^\d{8}$/) }));
  const { pass } = unwrap(
    await s.store.enterPasscode(s.tenant.id, s.recipientId, s.mac, input.passcode, client(c)),
  );
  // 通过状态只放在这个浏览器的 HttpOnly cookie 里，页面脚本读不到；库里只有哈希。
  setCookie(c, `sf_${s.recipientId}`, pass, {
    path: "/sign-api",
    httpOnly: true,
    secure: c.env.ENVIRONMENT !== "local",
    sameSite: "Strict",
    maxAge: PASS_HOURS * 3600,
  });
  return c.json({ ok: true });
});
app.get("/sign-api/documents/:doc", async (c) => {
  const s = await signer(c);
  return pdfResponse(
    c.env,
    s.tenant.id,
    unwrap(await s.store.publicFile(s.tenant.id, s.recipientId, s.mac, s.pass, c.req.param("doc"))),
  );
});
app.post("/sign-api/sign", async (c) => {
  const s = await signer(c);
  const input = await json(
    c,
    z.object({
      consent: z.literal(true),
      consentVersion: z.string().max(40),
      consentLocale: z.enum(LOCALES).default("ja"),
      documentId: z.string().max(64),
      documentSha256: z.string().regex(/^[0-9a-f]{64}$/),
      ink: z.object({
        aspect: z.number().min(0.2).max(10),
        strokes: z.array(z.array(z.tuple([ratio, ratio])).min(1).max(2000)).min(1).max(200),
      }),
    }),
  );
  return c.json(unwrap(await s.store.sign(s.tenant.id, s.recipientId, s.mac, s.pass, input, client(c))));
});

// ---------- 产品页、法律页、申请表单 ----------
registerSite(app);

// ---------- 测试台：默认关闭 ----------
app.get("/console/*", async (c) => {
  need(c.env.CONSOLE_ENABLED === "true", 404, "not_found");
  return staticFile(c.req.path, c.req.method, c.env.DEMO === "true") ?? c.json({ error: { code: "not_found" } }, 404);
});
app.get("/console", (c) => {
  need(c.env.CONSOLE_ENABLED === "true", 404, "not_found");
  return c.redirect("/console/", 308);
});

export default app;
