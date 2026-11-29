import { type Env, type Locale, escapeHtml, need } from "./core";

export type MailKind = "invite" | "concluded";
export interface MailFacts {
  kind: MailKind;
  company: string;
  title: string;
  name: string;
  role: string;
  link: string;
  passcode: boolean;
  locale?: Locale;
}

// 固定文案，没有自由正文的入口（CONTRACT-04：不得借签署通道发送无关内容）。按签署人的语言发。
const COPY: Record<Locale, {
  concluded: (t: string) => [string, string];
  share: (t: string) => [string, string];
  invite: (t: string) => [string, string];
  lock: string;
  tail: (company: string) => string;
  hello: (name: string) => string;
}> = {
  ja: {
    concluded: (t) => [`【締結完了】${t}`, `「${t}」は、すべての署名が完了し、締結済みとなりました。\n下記のリンクから、締結済みの文書をご確認・ダウンロードいただけます。`],
    share: (t) => [`【文書の共有】${t}`, `「${t}」を共有いたします。\n下記のリンクからご覧いただけます。`],
    invite: (t) => [`【電子署名のお願い】${t}`, `「${t}」につきまして、電子署名のお願いをお送りいたします。\n下記のリンクから内容をご確認のうえ、ご署名をお願いいたします。`],
    lock: "リンクを開くと、暗証番号の入力が必要です。暗証番号は担当者から電話などでお知らせします。\n",
    tail: (co) => `このリンクはお客様専用です。ほかの方に転送しないでください。\nお心当たりのない場合は、リンクを開かずに ${co} までお知らせください。`,
    hello: (n) => `${n} 様`,
  },
  en: {
    concluded: (t) => [`[Completed] ${t}`, `Everyone has signed “${t}”, and the agreement is now complete.\nYou can review and download the signed documents from the link below.`],
    share: (t) => [`[Shared document] ${t}`, `“${t}” has been shared with you.\nYou can view it from the link below.`],
    invite: (t) => [`[Signature requested] ${t}`, `You have been asked to sign “${t}” electronically.\nPlease review the contents and sign from the link below.`],
    lock: "You will need a passcode to open the link. The sender will give it to you by phone or another channel.\n",
    tail: (co) => `This link is for you only. Please do not forward it.\nIf you weren't expecting this, don't open the link and let ${co} know.`,
    hello: (n) => `Dear ${n},`,
  },
  zh: {
    concluded: (t) => [`【已缔结】${t}`, `「${t}」的所有签名已完成，合同已缔结。\n可通过下面的链接查看和下载已签署的文件。`],
    share: (t) => [`【文件共享】${t}`, `向你共享「${t}」。\n可通过下面的链接查看。`],
    invite: (t) => [`【请签名】${t}`, `关于「${t}」，请你进行电子签名。\n请通过下面的链接确认内容后签名。`],
    lock: "打开链接时需要输入口令。口令会由对方通过电话等方式告诉你。\n",
    tail: (co) => `此链接仅供你本人使用，请勿转发。\n如果你不知道此事，请不要打开链接，并告知 ${co}。`,
    hello: (n) => `${n} 您好：`,
  },
};

export function renderMail(f: MailFacts) {
  const c = COPY[f.locale ?? "ja"];
  const [subject, body] = f.kind === "concluded" ? c.concluded(f.title) : f.role === "viewer" ? c.share(f.title) : c.invite(f.title);
  // 只提示要口令，口令本身绝不进邮件（CONTRACT-11）。
  const tail = `${f.passcode ? c.lock : ""}${c.tail(f.company)}`;
  const text = `${c.hello(f.name)}\n\n${body}\n\n${f.link}\n\n${tail}\n\n${f.company}`;
  const br = (s: string) => escapeHtml(s).replace(/\n/g, "<br>");
  const html = `<p>${escapeHtml(c.hello(f.name))}</p><p>${br(body)}</p><p><a href="${escapeHtml(f.link)}">${escapeHtml(f.link)}</a></p><p>${br(tail)}</p><p>${escapeHtml(f.company)}</p>`;
  return { subject, text, html };
}

export function mailReady(env: Env) {
  return env.MAIL_MODE === "local" || (env.MAIL_MODE === "cloudflare" && !!env.EMAIL && !!env.MAIL_FROM);
}

/** 返回 accepted 只表示发信服务已受理，不表示对方已收到。 */
export async function sendMail(env: Env, to: string, facts: MailFacts): Promise<"accepted" | "local_only"> {
  need(mailReady(env), 503, "mail_not_configured");
  if (env.MAIL_MODE === "local") return "local_only";
  const mail = renderMail(facts);
  await env.EMAIL!.send({ to, from: { email: env.MAIL_FROM, name: facts.company }, ...mail });
  return "accepted";
}
