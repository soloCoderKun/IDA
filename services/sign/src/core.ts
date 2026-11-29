import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import enums from "../data/enums.json";
import type { TenantSigning } from "./tenant";

export interface Env {
  DIRECTORY: D1Database;
  FILES: R2Bucket;
  TENANTS: DurableObjectNamespace<TenantSigning>;
  EMAIL?: SendEmail;
  PUBLIC_LIMIT?: RateLimit;
  ENVIRONMENT: string;
  PUBLIC_ORIGIN: string;
  MAIL_MODE: string;
  MAIL_FROM: string;
  CONSOLE_ENABLED: string;
  MAX_PDF_BYTES: string;
  MASTER_KEY: string;
  ADMIN_TOKEN: string;
  APPLY_LIMIT?: RateLimit;
  NOTIFY?: SendEmail;
  UPLOAD_LIMIT?: RateLimit;
  DEMO?: string;
  DEMO_SENDS_PER_DAY?: string;
  PDF_SIGNING?: string;
  TSA_URL?: string;
  SIGNING_KEY?: string;
  SIGNING_CERT?: string;
}

// 状态与角色只从 data/enums.json 取，不在代码里另写一份。
export const CONTRACT_STATUS = enums.contract_status as string[];
export const RECIPIENT_ROLE = enums.contract_recipient_role as string[];
export const LOCALES = enums.locale as ["ja", "en", "zh"];
export type Locale = (typeof LOCALES)[number];

export class Fault extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly detail?: unknown,
  ) {
    super(code);
  }
}
export function need(
  ok: unknown,
  status: number,
  code: string,
  detail?: unknown,
): asserts ok {
  if (!ok) throw new Fault(status, code, detail);
}

// Durable Object 的 RPC 会丢掉自定义异常的字段，所以用返回值传错误。
export type Reply<T> =
  | { ok: true; value: T }
  | { ok: false; status: number; code: string; detail?: string };
export function unwrap<T>(reply: Reply<T>): T {
  if (reply.ok) return reply.value;
  throw new Fault(
    reply.status,
    reply.code,
    reply.detail === undefined ? undefined : JSON.parse(reply.detail),
  );
}

export interface Actor {
  id: string;
  name: string;
}
export const nowIso = () => new Date().toISOString();
export const uuid = () => crypto.randomUUID();
export const random = (bytes = 16) => randomBytes(bytes).toString("base64url");
export const sha256 = (data: string | ArrayBuffer | Uint8Array) =>
  createHash("sha256")
    .update(typeof data === "string" ? data : new Uint8Array(data as ArrayBuffer))
    .digest("hex");
export function sameText(a: string, b: string) {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
}

function derive(env: Env, purpose: string, text: string) {
  need(env.MASTER_KEY?.length >= 32, 503, "master_key_not_configured");
  const key = createHmac("sha256", env.MASTER_KEY).update(`signflow/${purpose}/v1`).digest();
  return createHmac("sha256", key).update(text).digest("base64url");
}

// 链接 token 不入库：由主密钥＋每条链接的随机数推出。换随机数，旧链接就失效。
export interface LinkParts {
  tenantId: string;
  contractId: string;
  recipientId: string;
  nonce: string;
}
export const linkMac = (env: Env, p: LinkParts) =>
  derive(env, "link", [p.tenantId, p.contractId, p.recipientId, p.nonce].join("\n"));
// token 放在 # 后面：不会发给服务器，也就不会进日志和 Referer。
// 签署人设了语言时加 ?lang=（不是秘密），口令页在打开前就能用对的语言。
export const linkUrl = (env: Env, route: string, p: LinkParts, locale: string | null = null) =>
  `${env.PUBLIC_ORIGIN}/sign/${locale ? `?lang=${locale}` : ""}#${route}.${p.recipientId}.${linkMac(env, p)}`;
// 口令只有 8 位数字，混入主密钥算哈希，数据库单独泄露也试不出来；明文不保存（CONTRACT-11）。
export const newPasscode = () => String(randomInt(0, 100_000_000)).padStart(8, "0");
export const passcodeHash = (env: Env, tenantId: string, recipientId: string, epoch: number, code: string) =>
  derive(env, "passcode", [tenantId, recipientId, epoch, code].join("\n"));
export const webhookSecret = (env: Env, tenantId: string) => derive(env, "webhook", tenantId);
// 产品页：IP 只以哈希保存（限流用）；表单带签过名的发出时间，挡掉机器人秒填和重放旧页面。
export const ipHash = (env: Env, ip: string) => derive(env, "apply-ip", ip);
export const formStamp = (env: Env, at = Date.now()) => `${at}.${derive(env, "form", String(at))}`;
export function stampAge(env: Env, stamp: string) {
  const [at, mac] = stamp.split(".");
  if (!/^\d{13}$/.test(at ?? "") || !mac || !sameText(mac, derive(env, "form", at))) return null;
  return Date.now() - Number(at);
}

// work/ 放草稿文件，sealed/ 放发起后的原文件和成品；sealed/ 可以单独加 R2 保留锁。
export const fileKey = (zone: "work" | "sealed", tenantId: string, rest: string) =>
  `${zone}/t/${tenantId}/${rest}`;
export function checkKey(tenantId: string, key: string) {
  need(
    /^(work|sealed)\/t\//.test(key) &&
      key.split("/")[2] === tenantId &&
      !key.includes(".."),
    404,
    "not_found",
  );
  return key;
}

export async function readBounded(request: Request, max: number) {
  need(request.body, 400, "empty_body");
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of request.body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.byteLength;
    need(size <= max, 413, "too_large", { maxBytes: max });
    chunks.push(chunk);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.byteLength;
  }
  return out;
}

export const escapeHtml = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
