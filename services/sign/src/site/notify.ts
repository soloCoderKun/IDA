// 试用申请的通知邮件：用 Email Routing 的 send_email 绑定发到运营者已验证的地址（和主页、GEO 同样做法）。
// 纯函数生成原始 MIME（UTF-8 纯文本），发送失败不影响提交。
export const NOTIFY_FROM = "noreply@attention-alpha.com";
export const NOTIFY_TO = "kunjob1024@gmail.com"; // Email Routing 已验证的转发地址（与 wrangler.jsonc 一致）

// 头部不许换行（防头部注入）。
const oneLine = (s: unknown, n = 200) =>
  String(s ?? "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(new RegExp("[\\u0000-\\u001f\\u007f\\u2028\\u2029]", "g"), "")
    .trim()
    .slice(0, n);
function b64(str: string) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
const encodeWord = (s: string) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`);
const wrap76 = (s: string) => s.replace(/.{1,76}/g, "$&\r\n");
const jst = (d: Date) =>
  new Intl.DateTimeFormat("ja-JP", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tokyo" }).format(d) + " JST";

const VOLUME_JA: Record<string, string> = { "1-3": "3件まで", "4-30": "4〜30件", "31-100": "31〜100件", "101-500": "101〜500件", "500+": "500件以上" };
const LANG_JA: Record<string, string> = { ja: "日本語", en: "English", zh: "中文" };

export interface ApplicationMail {
  id: string;
  company: string;
  name: string;
  email: string;
  volume: string;
  tools: string[];
  lang: string;
  pageLang: string;
  message: string;
}

export function buildApplicationMail(a: ApplicationMail, opts: { preview: boolean; now?: Date; from?: string; to?: string }) {
  const now = opts.now ?? new Date();
  const from = opts.from ?? NOTIFY_FROM;
  const to = opts.to ?? NOTIFY_TO;
  const subject = `${opts.preview ? "[preview] " : ""}[Alpha Sign] 試用申請: ${oneLine(a.company, 80)}`;
  const body = [
    "Alpha Sign の試用申請がありました。返信はこのメールにそのまま返信してください（宛先は申請者です）。",
    "審査のうえ、利用を認める場合は /admin/tenants でテナントと API キーを発行してください。",
    "",
    `会社名: ${oneLine(a.company)}`,
    `お名前: ${oneLine(a.name)}`,
    `メール: ${oneLine(a.email)}`,
    `月の件数: ${VOLUME_JA[a.volume] ?? oneLine(a.volume)}`,
    `連携したいツール: ${a.tools.join(", ") || "-"}`,
    `希望言語: ${LANG_JA[a.lang] ?? oneLine(a.lang)}（ページ: ${oneLine(a.pageLang, 5)}）`,
    `受付日時: ${jst(now)}`,
    `ID: ${a.id}`,
    "",
    "ご質問・ご要望:",
    (a.message || "-").replace(/\r\n?/g, "\n").slice(0, 3000),
    "",
    "--",
    `Alpha Sign (${opts.preview ? "preview" : "production"})`,
  ].join("\n");
  const headers = [
    `From: ${encodeWord("Alpha Sign")} <${from}>`,
    `To: <${to}>`,
    `Reply-To: ${encodeWord(oneLine(a.name, 80))} <${oneLine(a.email, 254)}>`,
    `Subject: ${encodeWord(subject)}`,
    `Date: ${now.toUTCString()}`,
    `Message-ID: <alpha-sign-${a.id}-${now.getTime()}@${from.split("@")[1]}>`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
  ];
  return { subject, from, to, raw: headers.join("\r\n") + "\r\n\r\n" + wrap76(b64(body.replace(/\n/g, "\r\n"))) };
}
