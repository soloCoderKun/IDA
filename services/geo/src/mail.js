// Lead notification email (plain text, UTF-8) built as raw MIME for the Workers `send_email` binding.
// Pure function: no Workers-only imports, so it is unit-testable in Node.

export const MAIL_FROM = "noreply@attention-alpha.com";
export const MAIL_TO = "kunjob1024@gmail.com"; // must be a verified Email Routing destination

const PLAN_JA = { full: "詳細診断と改善プラン", implement: "実装代行", monitor: "月次モニタリング", other: "その他" };

// Header values must never contain line breaks (header injection).
const oneLine = (s, n = 200) => String(s ?? "").replace(/[\r\n\t]+/g, " ").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, n);

function b64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
const encodeWord = (s) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`);
const wrap76 = (s) => s.replace(/.{1,76}/g, "$&\r\n");

function jst(d) {
  try { return new Intl.DateTimeFormat("ja-JP", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tokyo" }).format(d) + " JST"; }
  catch { return d.toISOString(); }
}

/**
 * lead: { id, name, email, company, website, message, lang, score, plans (comma list), time }
 * Returns { subject, raw, from, to }.
 */
export function buildLeadMail(lead, { env = "production", now = new Date(), from = MAIL_FROM, to = MAIL_TO } = {}) {
  const site = oneLine(lead.website, 120) || "-";
  const score = Number.isFinite(lead.score) ? String(lead.score) : "-";
  const subject = `${env === "preview" ? "[preview] " : ""}[GEO] お見積り依頼: ${site} (${score})`;
  const plans = String(lead.plans || "").split(",").filter(Boolean).map((p) => PLAN_JA[p] || p).join("、") || "-";
  const body = [
    "GEO のフォームから新しいお問い合わせがありました。返信はこのメールにそのまま返信してください（宛先はお客様です）。",
    "",
    `お名前: ${oneLine(lead.name)}`,
    `メール: ${oneLine(lead.email)}`,
    `会社名: ${oneLine(lead.company) || "-"}`,
    `サイト: ${site}`,
    `スコア: ${score}`,
    `ご興味のあるサービス: ${plans}`,
    `ご希望の時間: ${oneLine(lead.time) || "-"}`,
    `言語: ${oneLine(lead.lang, 5)}`,
    `受付日時: ${jst(now)}`,
    `ID: ${lead.id ?? "-"}`,
    "",
    "ご相談内容:",
    String(lead.message || "-").replace(/\r\n?/g, "\n").slice(0, 3000),
    "",
    "--",
    `Attention Alpha GEO (${env})`,
  ].join("\n");

  const domain = from.split("@")[1];
  const headers = [
    `From: ${encodeWord("Attention Alpha GEO")} <${from}>`,
    `To: <${to}>`,
    `Reply-To: ${encodeWord(oneLine(lead.name, 80))} <${oneLine(lead.email)}>`,
    `Subject: ${encodeWord(subject)}`,
    `Date: ${now.toUTCString()}`,
    `Message-ID: <geo-${lead.id ?? "x"}-${now.getTime()}@${domain}>`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
  ];
  const raw = headers.join("\r\n") + "\r\n\r\n" + wrap76(b64(body.replace(/\n/g, "\r\n")));
  return { subject, raw, from, to };
}
