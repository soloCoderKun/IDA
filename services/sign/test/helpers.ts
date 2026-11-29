import { env as rawEnv, SELF } from "cloudflare:test";
import { PDFDocument, degrees } from "pdf-lib";
import m1 from "../migrations/0001_directory.sql?raw";
import m2 from "../migrations/0002_applications.sql?raw";
import m3 from "../migrations/0003_application_mail.sql?raw";
const migration = [m1, m2, m3].join(";\n").replace(/^--.*$/gm, "");
import type { Env } from "../src/core";

export const env = rawEnv as unknown as Env;
export const ADMIN = "test-only-admin-token-0123456789abcdef";
export const INK = { aspect: 3, strokes: [[[0.1, 0.5], [0.4, 0.2], [0.6, 0.8], [0.9, 0.4]]] };

export async function prepareDirectory() {
  // 多个测试文件共用一个库：建表可重复，加列重复时忽略。
  for (const sql of migration.split(";").map((s) => s.trim()).filter(Boolean))
    await env.DIRECTORY.prepare(sql.replace("CREATE TABLE ", "CREATE TABLE IF NOT EXISTS ").replace("CREATE INDEX ", "CREATE INDEX IF NOT EXISTS "))
      .run()
      .catch((cause: Error) => {
        if (!/duplicate column/i.test(cause.message)) throw cause;
      });
}
export async function makePdf(options: { pages?: number; rotate?: number; text?: string } = {}) {
  const pdf = await PDFDocument.create();
  for (let i = 0; i < (options.pages ?? 1); i++) {
    const page = pdf.addPage([595, 842]);
    page.drawText(options.text ?? `Page ${i + 1}`, { x: 60, y: 760, size: 18 });
    if (options.rotate) page.setRotation(degrees(options.rotate));
  }
  return new Uint8Array(await pdf.save());
}
export async function admin(path: string, method: string, body?: unknown) {
  return SELF.fetch(`https://sign.test/admin${path}`, {
    method,
    headers: { Authorization: `Bearer ${ADMIN}`, "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}
let n = 0;
export async function tenant(extra: Record<string, unknown> = {}) {
  const id = `tenant-${Date.now()}-${++n}`;
  const made = (await (await admin("/tenants", "POST", { id, name: `テスト商事${n}`, ...extra })).json()) as {
    apiKey: string;
    keyId: string;
    webhookSecret: string;
  };
  const call = (path: string, method = "GET", body?: unknown, headers: Record<string, string> = {}) =>
    SELF.fetch(`https://sign.test/v1${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${made.apiKey}`,
        "X-Actor-Id": "user-1",
        "X-Actor-Name": encodeURIComponent("鈴木"),
        ...(body instanceof Uint8Array
          ? { "Content-Type": "application/pdf" }
          : body === undefined
            ? {}
            : { "Content-Type": "application/json" }),
        ...headers,
      },
      ...(body === undefined ? {} : { body: body instanceof Uint8Array ? body : JSON.stringify(body) }),
    });
  const ok = async (path: string, method = "GET", body?: unknown) => {
    const r = await call(path, method, body);
    if (!r.ok) throw new Error(`${method} ${path} → ${r.status} ${await r.text()}`);
    return (await r.json()) as any;
  };
  return { id, ...made, call, ok };
}
export type Tenant = Awaited<ReturnType<typeof tenant>>;
export const tokenOf = (url: string) => url.split("#")[1];
export const signing = (token: string, path: string, method = "GET", body?: unknown, cookie?: string) =>
  SELF.fetch(`https://sign.test/sign-api${path}`, {
    method,
    headers: {
      Authorization: `Signing ${token}`,
      "CF-Connecting-IP": `203.0.113.${(n = (n + 1) % 250)}`,
      "User-Agent": "test",
      ...(cookie ? { Cookie: cookie } : {}),
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
export const code = async (r: Response) => [r.status, ((await r.json()) as any).error?.code];

/** 草稿：docs 份要签的文件，两个签署人，每人在每份文件上各一个签名框。 */
export async function draft(t: Tenant, docs = 1, options: { viewer?: boolean; emails?: boolean } = {}) {
  const { id } = await t.ok("/contracts", "POST", { title: "業務委託契約書", externalRef: "case-1" });
  const documentIds: string[] = [];
  for (let i = 0; i < docs; i++)
    documentIds.push(
      (await t.ok(`/contracts/${id}/documents?name=doc${i + 1}`, "POST", await makePdf({ pages: 2, text: `doc${i + 1}` })))
        .documentId,
    );
  const mail = (x: string) => (options.emails === false ? null : `${x}@example.test`);
  const { recipients } = await t.ok(`/contracts/${id}/recipients`, "PUT", {
    recipients: [
      { role: "signer", name: "王様", email: mail("wang") },
      { role: "signer", name: "鈴木", email: mail("suzuki") },
      ...(options.viewer ? [{ role: "viewer", name: "家族", email: mail("family") }] : []),
    ],
  });
  await t.ok(`/contracts/${id}/fields`, "PUT", {
    fields: documentIds.flatMap((documentId) =>
      recipients
        .filter((r: any) => r.role === "signer")
        .map((r: any, i: number) => ({ documentId, recipientId: r.id, page: 2, x: 0.1 + i * 0.4, y: 0.8, width: 0.3, height: 0.08 })),
    ),
  });
  return { id, documentIds, recipients: recipients as { id: string; name: string; role: string }[] };
}
export async function send(t: Tenant, id: string, delivery = "link") {
  // 其他规则的测试不带口令；CONTRACT-11 有专门的测试。
  const out = await t.ok(`/contracts/${id}/send`, "POST", { delivery, passcode: false });
  return (out.links as { recipientId: string; url: string }[]).map((l) => tokenOf(l.url));
}
export async function signAll(token: string) {
  const info = (await (await signing(token, "/open", "POST", {})).json()) as any;
  let last: any;
  for (const d of info.documents.filter((x: any) => x.fields.length && !x.signedAt)) {
    const r = await signing(token, "/sign", "POST", {
      consent: true,
      consentVersion: info.consent.version,
      documentId: d.id,
      documentSha256: d.sha256,
      ink: INK,
    });
    if (!r.ok) throw new Error(await r.text());
    last = await r.json();
  }
  return last;
}
