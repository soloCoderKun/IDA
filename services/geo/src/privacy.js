// Privacy policy (en / ja / zh). The Japanese text is authoritative.
// Trusted HTML. Keep in sync with what the code actually stores (migrations/0001_init.sql, src/ratelimit.js).

export const PRIVACY_UPDATED = "2026-11-30";
export const CONTACT_EMAIL = "hello@attention-alpha.com";

const mail = `<a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>`;

export const PRIVACY = {
  ja: {
    title: "プライバシーポリシー",
    lead: "Attention Alpha GEO（以下「本サービス」）は、Webサイトが AI 検索からどう見えるかを無料で診断するサービスです。本サービスで取り扱う情報と、その扱い方を以下に定めます。",
    sections: [
      ["運営者", `本サービスは Attention Alpha（現在は個人による運営）が提供しています。運営者の氏名・所在地などの情報は、ご請求があれば遅滞なくお知らせします。お問い合わせ先：${mail}`],
      ["診断で取り扱う情報", "<ul><li>入力された URL と、診断のために取得する公開ページ（HTML、robots.txt、llms.txt、サイトマップ）は、レポートの作成にのみ使います。</li><li>取得したページの内容は保存しません。保存するのは、診断したドメイン名・スコア・表示言語・日時だけです。</li><li>同じ URL への再診断を速くするため、診断結果（ページ内容ではなく判定結果）を最大1時間キャッシュします。</li></ul>"],
      ["IP アドレスと利用回数の制限", "不正利用を防ぐため、1日あたりの利用回数を制限しています。そのために IP アドレスを、秘密の値（ソルト）と日付を加えてハッシュ化した値だけを保存します。IP アドレスそのものは保存せず、日付が変わると別の値になるため、日をまたいで同じ人を追跡することはできません。"],
      ["お問い合わせフォーム", "お名前・メールアドレス・会社名・サイト・ご相談内容・表示言語（およびレポートから送信した場合はそのスコア）は、お問い合わせへの返信と、改善プラン・お見積りのご提案にのみ使います。広告や第三者への提供・販売には使いません。"],
      ["保存先と委託先", "本サービスは Cloudflare, Inc. のインフラ（Cloudflare Workers、D1 データベース）上で動いており、データは Cloudflare に保存されます。Cloudflare は、セキュリティと運用のために技術的なアクセスログ（IP アドレスを含む）を、同社のプライバシーポリシーに従って処理することがあります。お問い合わせフォームの内容は、返信のため Cloudflare Email Routing を通じて運営者のメールボックス（Google の Gmail）にも転送されます。"],
      ["保存期間", "<ul><li>利用回数の記録（ハッシュ値）：最長2日程度で削除します。</li><li>診断の記録（ドメイン名・スコア・言語・日時）：最長12か月。</li><li>お問い合わせ内容：対応が終わってから最長2年。ご請求があればそれ以前に削除します。</li><li>診断結果のキャッシュ：最大1時間。</li></ul>"],
      ["アクセス解析と Cookie", "サイトの改善のため、Cloudflare Web Analytics を使ってページの閲覧数などを集計しています。Cloudflare Web Analytics は Cookie を使わず、個人を識別せず、集計した統計だけを提供します。広告用の Cookie や、他の解析・トラッキングツールは使っていません。Cookie は、選んだ表示言語を覚えるためのもの（geo_lang）を1つだけ使います。フォントは自社サーバーから配信しており、外部のフォントサービスには接続しません。"],
      ["開示・訂正・削除のご請求", `ご自身の情報の開示・訂正・削除をご希望の場合は、${mail} までご連絡ください。ご本人確認のうえ、速やかに対応します。`],
      ["改定", "本ポリシーは必要に応じて改定することがあります。重要な変更はこのページでお知らせします。"],
    ],
    updated: `最終更新日：${PRIVACY_UPDATED}`,
    note: "本ポリシーは日本語版が優先します。英語版・中国語版は参考訳です。",
  },
  en: {
    title: "Privacy policy",
    lead: "Attention Alpha GEO (“the service”) is a free tool that reports how visible a website is to AI search. This policy explains what information the service handles and how.",
    sections: [
      ["Operator", `The service is provided by Attention Alpha (currently operated by an individual). Details about the operator, such as name and address, will be provided promptly on request. Contact: ${mail}`],
      ["Information used for reports", "<ul><li>The URL you enter and the public pages we fetch to analyse it (HTML, robots.txt, llms.txt, sitemap) are used only to produce the report.</li><li>We do not store the content of those pages. We store only the domain, the score, the interface language and the time.</li><li>To answer repeat checks of the same URL quickly, the result (not the page content) is cached for up to one hour.</li></ul>"],
      ["IP addresses and usage limits", "To prevent abuse we limit how many reports can be generated per day. For this we store only a hash of your IP address combined with a secret value (salt) and the date. The IP address itself is never stored, and because the date is part of the hash, the value changes every day and cannot be used to follow anyone across days."],
      ["Contact form", "Your name, email, company, website, message and interface language (and the score, if you send the form from a report) are used only to reply to your inquiry and to propose a plan and quote. They are never used for advertising, sold or shared with third parties."],
      ["Hosting and processors", "The service runs on infrastructure provided by Cloudflare, Inc. (Cloudflare Workers and D1 database), and data is stored with Cloudflare. Cloudflare may process technical access logs, including IP addresses, for security and operations under its own privacy policy. Contact form messages are also forwarded through Cloudflare Email Routing to the operator's mailbox (Google Gmail) so we can reply."],
      ["Retention", "<ul><li>Usage counters (hashed): deleted after about two days at most.</li><li>Report records (domain, score, language, time): up to 12 months.</li><li>Contact form messages: up to two years after the inquiry is closed, or earlier on request.</li><li>Cached results: up to one hour.</li></ul>"],
      ["Analytics and cookies", "To improve the site we use Cloudflare Web Analytics to count page views and similar aggregate figures. Cloudflare Web Analytics does not use cookies, does not identify individuals and provides only aggregated statistics. We use no advertising cookies and no other analytics or tracking tools. We use one cookie (geo_lang) to remember the language you chose. Fonts are served from our own server; no external font service is contacted."],
      ["Access, correction and deletion", `To access, correct or delete your information, write to ${mail}. We will verify your request and respond promptly.`],
      ["Changes", "We may update this policy. Significant changes will be announced on this page."],
    ],
    updated: `Last updated: ${PRIVACY_UPDATED}`,
    note: "The Japanese version of this policy prevails (日本語版が優先します). The English and Chinese versions are translations for reference.",
  },
  zh: {
    title: "隐私政策",
    lead: "Attention Alpha GEO（以下简称“本服务”）是一项免费检测网站在 AI 搜索中可见度的服务。本政策说明本服务处理哪些信息以及如何处理。",
    sections: [
      ["运营者", `本服务由 Attention Alpha 提供（目前由个人运营）。运营者的姓名、地址等信息，如有请求，将及时告知。联系邮箱：${mail}`],
      ["生成报告时处理的信息", "<ul><li>你输入的网址，以及为分析而抓取的公开页面（HTML、robots.txt、llms.txt、站点地图），只用于生成报告。</li><li>我们不保存这些页面的内容，只保存域名、得分、界面语言和时间。</li><li>为了让同一网址的重复检测更快，分析结果（不是页面内容）最多缓存 1 小时。</li></ul>"],
      ["IP 地址与使用次数限制", "为防止滥用，我们限制每天可生成的报告数量。为此只保存将 IP 地址与一个秘密值（盐）及日期组合后计算出的哈希值。我们从不保存 IP 地址本身；由于日期参与计算，该值每天都会变化，无法用于跨日追踪任何人。"],
      ["联系表单", "姓名、邮箱、公司、网站、留言内容和界面语言（若从报告页提交，还包括该报告的得分）只用于回复你的咨询并提供优化方案与报价，绝不用于广告，也不会出售或提供给第三方。"],
      ["托管与受托方", "本服务运行在 Cloudflare, Inc. 提供的基础设施上（Cloudflare Workers 与 D1 数据库），数据保存在 Cloudflare。Cloudflare 可能根据其自身的隐私政策，出于安全与运维目的处理技术访问日志（包括 IP 地址）。为了回复咨询，联系表单的内容还会通过 Cloudflare Email Routing 转发到运营者的邮箱（Google 的 Gmail）。"],
      ["保存期限", "<ul><li>使用次数记录（哈希值）：最多约 2 天后删除。</li><li>报告记录（域名、得分、语言、时间）：最长 12 个月。</li><li>联系表单内容：咨询结束后最长 2 年；如有请求可提前删除。</li><li>分析结果缓存：最多 1 小时。</li></ul>"],
      ["访问统计与 Cookie", "为改进网站，我们使用 Cloudflare Web Analytics 统计页面浏览量等汇总数据。Cloudflare Web Analytics 不使用 Cookie，不识别个人，只提供汇总后的统计。我们不使用广告类 Cookie，也不使用其他分析或追踪工具。只使用一个 Cookie（geo_lang）来记住你选择的语言。字体由我们自己的服务器提供，不连接外部字体服务。"],
      ["查询、更正与删除", `如需查询、更正或删除你的信息，请发送邮件至 ${mail}。我们会在确认身份后尽快处理。`],
      ["修订", "我们可能会修订本政策，重要变更将在本页公布。"],
    ],
    updated: `最后更新：${PRIVACY_UPDATED}`,
    note: "本政策以日文版为准（日本語版が優先します），英文版和中文版为参考译文。",
  },
};
