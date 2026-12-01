// お問い合わせフォームの受け口（POST /api/contact）。
// 1) 検証と不正防止（honeypot、Origin、長さ、リンク数、IP ごとの回数制限）
// 2) D1 に控えを保存  3) Cloudflare Email Routing（send_email）で運営者へ転送
import { EmailMessage } from "cloudflare:email";

export const TOPIC_KEYS = ["studio", "ida", "geo", "sign", "other"];
const TOPIC_LABEL = { studio: "制作・協業", ida: "IDA", geo: "無料GEO診断", sign: "Alpha Sign", other: "その他" };
const FROM = "noreply@attention-alpha.com";
const TO = "kunjob1024@gmail.com"; // Email Routing で検証済みの転送先（wrangler.jsonc と同じ）
const LIMIT_HOUR = 5, LIMIT_DAY = 20, MAX_LINKS = 3;
const EMAIL_RE = /^[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[^\s@<>()"',;:]{2,}$/;

const clean = (v, max) => String(v ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, max + 1);

async function sha256(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** IP のハッシュ用の塩。初回に D1 へランダムに作って保存する（コードやチャットに秘密を置かない） */
async function salt(db) {
  await db.prepare("CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)").run();
  const row = await db.prepare("SELECT v FROM meta WHERE k = 'ip_salt'").first();
  if (row) return row.v;
  const v = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("");
  await db.prepare("INSERT OR IGNORE INTO meta (k, v) VALUES ('ip_salt', ?)").bind(v).run();
  return (await db.prepare("SELECT v FROM meta WHERE k = 'ip_salt'").first()).v;
}

// フォーム用の署名つきトークン（JS がページ表示後に取得する）。接口へ直接 POST するロボットを弾く
const MIN_AGE = 3000, MAX_AGE = 2 * 3600e3;
async function hmac(key, msg) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export async function issueToken(env) {
  const ts = String(Date.now());
  return `${ts}.${await hmac(await salt(env.DB), "contact:" + ts)}`;
}
async function tokenOk(env, t) {
  const [ts, sig] = String(t || "").split(".");
  const age = Date.now() - Number(ts);
  if (!sig || !(age >= MIN_AGE && age <= MAX_AGE)) return false;
  return sig === (await hmac(await salt(env.DB), "contact:" + ts));
}

// RFC 2047（件名などのヘッダ）と、本文の base64（76 文字ごとに改行）
const b64 = (s) => { const bytes = new TextEncoder().encode(s); let bin = ""; for (const b of bytes) bin += String.fromCharCode(b); return btoa(bin); };
const hdr = (s) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`);
const wrap = (s) => s.replace(/.{1,76}/g, "$&\r\n");

function mime({ subject, replyTo, replyName, text }) {
  const id = `<${crypto.randomUUID()}@attention-alpha.com>`;
  return [
    `From: ${hdr("Attention Alpha")} <${FROM}>`,
    `To: <${TO}>`,
    `Reply-To: ${hdr(replyName.replace(/["<>]/g, ""))} <${replyTo}>`,
    `Subject: ${hdr(subject)}`,
    `Message-ID: ${id}`,
    `Date: ${new Date().toUTCString()}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    wrap(b64(text)),
  ].join("\r\n");
}

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export async function handleContact(request, env) {
  const url = new URL(request.url);
  const wantsJson = (request.headers.get("accept") || "").includes("application/json");
  // JS が無い場合は普通のフォーム送信 → 元のページへ戻す
  const reply = (status, code, back) => wantsJson ? json(status, { ok: code === "ok", code }) : new Response(null, { status: 303, headers: { location: `${back}?contact=${code}#contact`, "cache-control": "no-store" } });

  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== url.host) return json(403, { ok: false, code: "origin" });

  let f;
  try { f = Object.fromEntries(await request.formData()); } catch { return json(400, { ok: false, code: "invalid" }); }
  const lang = ["en", "ja", "zh"].includes(f.lang) ? f.lang : "en";
  const page = /^\/(?:(?:ja|zh)(?:\/contact)?|contact)?$/.test(f.page || "") ? f.page || "/" : "/";
  const back = page;

  if (clean(f.website, 200)) return reply(200, "ok", back); // honeypot：ロボットには成功したように見せる
  // トークンが無い・不正・早すぎる（表示から 3 秒未満）→ ロボットとみなし、成功したように見せて捨てる
  if (!(await tokenOk(env, f.t))) { console.log("contact dropped: token"); return reply(200, "ok", back); }
  const name = clean(f.name, 100), email = clean(f.email, 254), company = clean(f.company, 200), message = clean(f.message, 4000);
  const topic = TOPIC_KEYS.includes(f.topic) ? f.topic : "other";
  if (!name || name.length > 100 || !EMAIL_RE.test(email) || email.length > 254 || company.length > 200 || !message || message.length > 4000) return reply(400, "invalid", back);
  if ((message.match(/https?:\/\/|www\./gi) || []).length > MAX_LINKS) return reply(400, "links", back);

  const db = env.DB, now = Date.now();
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const ipHash = await sha256((await salt(db)) + ip);
  const counts = await db.prepare("SELECT SUM(created_at > ?) AS h, COUNT(*) AS d FROM contacts WHERE ip_hash = ? AND created_at > ?").bind(now - 3600e3, ipHash, now - 86400e3).first();
  if ((counts?.h || 0) >= LIMIT_HOUR || (counts?.d || 0) >= LIMIT_DAY) return reply(429, "rate", back);

  const ins = await db.prepare("INSERT INTO contacts (created_at, lang, page, name, email, company, topic, message, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(now, lang, page, name, email, company || null, topic, message, ipHash).run();
  const id = ins.meta.last_row_id;
  // 不正防止用のハッシュは 30 日で消す（プライバシーポリシーの記載どおり）
  await db.prepare("UPDATE contacts SET ip_hash = NULL WHERE ip_hash IS NOT NULL AND created_at < ?").bind(now - 30 * 86400e3).run();

  const when = new Date(now).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" });
  const text = [
    `お名前: ${name}`, `メール: ${email}`, `会社名: ${company || "—"}`, `ご用件: ${TOPIC_LABEL[topic]}`,
    `言語: ${lang}`, `ページ: https://${url.host}${page}`, `日時: ${when} (JST)`, `受付番号: ${id}`,
    "", "--- メッセージ ---", message, "", "（このメールに返信すると、送信者に届きます）",
  ].join("\n");
  try {
    await env.MAIL.send(new EmailMessage(FROM, TO, mime({ subject: `[Attention Alpha] お問い合わせ: ${TOPIC_LABEL[topic]} — ${name}`, replyTo: email, replyName: name, text })));
    await db.prepare("UPDATE contacts SET mail_ok = 1 WHERE id = ?").bind(id).run();
  } catch (e) {
    // 控えは D1 に残っているので、運営者はあとで確認できる。訪問者には受け付けたことを伝える
    await db.prepare("UPDATE contacts SET mail_error = ? WHERE id = ?").bind(String(e?.message || e).slice(0, 500), id).run();
    console.error("contact mail failed", id, String(e?.message || e));
  }
  return reply(200, "ok", back);
}
