import { type Env, escapeHtml, need } from "./core";

export type MailKind = "invite" | "concluded";
export interface MailFacts {
  kind: MailKind;
  company: string;
  title: string;
  name: string;
  role: string;
  link: string;
  passcode: boolean;
}

// 固定文案，没有自由正文的入口（CONTRACT-04：不得借签署通道发送无关内容）。
export function renderMail(f: MailFacts) {
  const [subject, body] =
    f.kind === "concluded"
      ? [
          `【締結完了】${f.title}`,
          `「${f.title}」は、すべての署名が完了し、締結済みとなりました。\n下記のリンクから、締結済みの文書をご確認・ダウンロードいただけます。`,
        ]
      : f.role === "viewer"
        ? [`【文書の共有】${f.title}`, `「${f.title}」を共有いたします。\n下記のリンクからご覧いただけます。`]
        : [
            `【電子署名のお願い】${f.title}`,
            `「${f.title}」につきまして、電子署名のお願いをお送りいたします。\n下記のリンクから内容をご確認のうえ、ご署名をお願いいたします。`,
          ];
  // 只提示要口令，口令本身绝不进邮件（CONTRACT-11）。
  const lock = f.passcode
    ? "リンクを開くと、暗証番号の入力が必要です。暗証番号は担当者から電話などでお知らせします。\n"
    : "";
  const tail = `${lock}このリンクはお客様専用です。ほかの方に転送しないでください。\nお心当たりのない場合は、リンクを開かずに ${f.company} までお知らせください。`;
  const text = `${f.name} 様\n\n${body}\n\n${f.link}\n\n${tail}\n\n${f.company}`;
  const br = (s: string) => escapeHtml(s).replace(/\n/g, "<br>");
  const html = `<p>${escapeHtml(f.name)} 様</p><p>${br(body)}</p><p><a href="${escapeHtml(f.link)}">${escapeHtml(f.link)}</a></p><p>${br(tail)}</p><p>${escapeHtml(f.company)}</p>`;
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
