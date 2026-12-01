// プライバシーポリシーとお問い合わせのページ。日本語版が正本。
// 運営者は個人のため氏名・住所は掲載せず、請求があれば遅滞なく回答する（個人情報保護法 32 条）。
export const EMAIL = "hello@attention-alpha.com";
const mail = `<a href="mailto:${EMAIL}">${EMAIL}</a>`;
const IDA_PRIVACY = "https://ida.attention-alpha.com/privacy";
// IDA のプライバシーポリシーが公開されたら true にする（それまではリンクしない）
const IDA_PRIVACY_LIVE = true;
const idaPolicy = (soon, lang) => (IDA_PRIVACY_LIVE ? `<a href="${IDA_PRIVACY}?lang=${lang}">${IDA_PRIVACY.replace("https://", "")}</a>` : soon);
const CF_PRIVACY = "https://www.cloudflare.com/privacypolicy/";

export const PRIVACY = {
  ja: {
    title: "プライバシーポリシー — Attention Alpha",
    desc: "Attention Alpha のウェブサイト（attention-alpha.com）における個人情報の取り扱い、Cookie、お問い合わせ窓口について。",
    eyebrow: "Privacy",
    h1: "プライバシーポリシー",
    updated: "制定日：2026年11月29日",
    body: `
<p>Attention Alpha（以下「私たち」）は、ウェブサイト attention-alpha.com（日本語・英語・中国語の各版を含みます。以下「本サイト」）における個人情報を、個人情報の保護に関する法律その他の法令に従って取り扱います。</p>

<h2>1. 運営者</h2>
<p>本サイトは個人が運営しています。運営者の氏名・住所などの情報は、ご請求があれば遅滞なくお知らせします。下記の窓口までご連絡ください。</p>

<h2>2. 取得する情報</h2>
<ul>
<li><b>アクセスログ</b>：本サイトを表示する際、IP アドレス、ブラウザの種類、参照元、アクセス日時、表示したページなどが、ホスティング事業者の Cloudflare によって処理・記録されます。</li>
<li><b>お問い合わせ</b>：フォームまたはメールでご連絡いただいた場合、お名前、メールアドレス、会社名（任意）、ご用件、メッセージの内容、送信日時、表示言語と送信したページ。フォームでは、不正な送信を防ぐため、IP アドレスを元に戻せない形（ハッシュ値）に変換して一時的に記録します。</li>
<li><b>アクセス統計</b>：Cloudflare Web Analytics により、閲覧されたページ、参照元、国・地域、端末やブラウザの種類などを、個人を特定しない集計データとして取得します。Cookie は使用しません。</li>
<li><b>ブラウザに保存する設定</b>：後述の「Cookie などについて」をご覧ください。</li>
</ul>
<p>本サイトに会員登録の機能はなく、入力フォームはお問い合わせのみです。広告も掲載していません。</p>

<h2>3. 利用目的</h2>
<ul>
<li>本サイトを表示し、安全に運営するため（障害対応、不正アクセスの防止など）</li>
<li>お問い合わせに回答するため（フォームの不正な送信を防ぐことを含みます）</li>
<li>アクセス状況を把握し、本サイトを改善するため（集計データのみ）</li>
</ul>
<p>これ以外の目的で利用する場合は、あらかじめお知らせします。</p>

<h2>4. 第三者への提供と委託</h2>
<p>法令に基づく場合を除き、ご本人の同意なく個人情報を第三者に提供しません。本サイトの運営のため、次の事業者に取り扱いを委託しています。</p>
<ul>
<li><b>Cloudflare, Inc.</b>（米国）：ウェブサイトのホスティング、配信、アクセスログ、アクセス統計（Cloudflare Web Analytics）、お問い合わせ内容の保存（Cloudflare D1）とメール転送。データは米国その他の国で処理されることがあります。同社の取り扱いは <a href="${CF_PRIVACY}" rel="noopener">Cloudflare のプライバシーポリシー</a> をご覧ください。</li>
<li><b>運営者が利用するメールサービス</b>：お問い合わせ（フォームの内容を含みます）は運営者のメールアドレスへ転送され、そのメールサービスで保管されます。</li>
</ul>
<p>本サイトで使用するフォントは本サイトのサーバーから配信しており、閲覧時に外部のフォントサービスへ情報は送られません。</p>

<h2 id="cookies">5. Cookie などについて</h2>
<p>本サイトがブラウザに保存するのは、次の 2 つだけです。どちらもあなたの閲覧を便利にするためのもので、広告やサイトをまたいだ追跡には使用しません。アクセス統計（Cloudflare Web Analytics）も Cookie を使わず、個人を特定しません。そのため、同意を求めるバナーは表示していません。</p>
<table>
<thead><tr><th>名前</th><th>種類</th><th>目的</th><th>保存期間</th></tr></thead>
<tbody>
<tr><td><code>aa_lang</code></td><td>Cookie</td><td>選んだ表示言語を覚える</td><td>1年</td></tr>
<tr><td><code>aa_intro</code></td><td>セッションストレージ</td><td>冒頭のアニメーションを一度だけ表示する</td><td>タブを閉じるまで</td></tr>
</tbody>
</table>
<p>このほか、Cloudflare がセキュリティ上必要な Cookie を設定する場合があります。ブラウザの設定で Cookie を削除・拒否しても、本サイトは問題なくご覧いただけます。</p>

<h2>6. 保存期間</h2>
<ul>
<li>アクセスログ：Cloudflare の設定に従い、短期間（通常 30 日以内）で削除されます。</li>
<li>アクセス統計：個人を特定しない集計データとして、Cloudflare の定める期間保存されます。</li>
<li>お問い合わせ：対応に必要な期間保管し、原則として最後のやり取りから 3 年以内に削除します。不正防止のためのハッシュ値は 30 日以内に削除します。</li>
</ul>

<h2>7. 安全管理</h2>
<p>個人情報への不正なアクセス、漏えい、紛失を防ぐため、通信の暗号化（HTTPS）、アクセスできる者の限定など、必要かつ適切な措置を講じます。</p>

<h2>8. 開示・訂正・削除などのご請求</h2>
<p>ご自身の個人情報の開示、訂正、追加、削除、利用停止、第三者提供記録の開示などを希望される場合は、下記の窓口までメールでご連絡ください。ご本人であることを確認したうえで、遅滞なく対応します。手数料はいただきません。</p>

<h2>9. 各プロダクトについて</h2>
<p>私たちのプロダクトには、それぞれ専用のプライバシーポリシーがあります。</p>
<ul>
<li>IDA（あいだ）：${idaPolicy("準備中です。公開時にこのページからリンクします。", "ja")}</li>
<li>GEO 分析ツール（準備中）：公開時に専用のポリシーを掲載します。</li>
</ul>

<h2>10. 改定</h2>
<p>このポリシーは、法令の変更や本サイトの変更に応じて改定することがあります。重要な変更は本ページでお知らせします。</p>

<h2>11. お問い合わせ窓口</h2>
<p>${mail}</p>
<p class="note">このポリシーは日本語版を正本とします。英語版・中国語版は参考訳であり、内容に相違がある場合は日本語版が優先します。</p>
`,
  },
  en: {
    title: "Privacy Policy — Attention Alpha",
    desc: "How the Attention Alpha website (attention-alpha.com) handles personal information and cookies, and how to contact us.",
    eyebrow: "Privacy",
    h1: "Privacy Policy",
    updated: "Effective: November 29, 2026",
    body: `
<p>Attention Alpha (“we”) handles personal information on the website attention-alpha.com, including its Japanese, English and Chinese versions (the “Site”), in accordance with Japan’s Act on the Protection of Personal Information and other applicable laws.</p>

<h2>1. Operator</h2>
<p>The Site is run by an individual. The operator’s name, address and other details will be provided without delay on request. Please write to the contact address below.</p>

<h2>2. Information we collect</h2>
<ul>
<li><b>Access logs</b>: when you view the Site, your IP address, browser type, referrer, time of access and the pages you view are processed and logged by our hosting provider, Cloudflare.</li>
<li><b>Enquiries</b>: if you contact us through the form or by email, your name, email address, company (optional), topic, message, the time you sent it, and the language and page you used. To prevent abuse of the form, we also briefly keep a one-way hash of your IP address that cannot be turned back into it.</li>
<li><b>Visit statistics</b>: Cloudflare Web Analytics collects aggregated data that does not identify you, such as the pages viewed, referrer, country or region, and device and browser type. It does not use cookies.</li>
<li><b>Settings stored in your browser</b>: see “Cookies and similar storage” below.</li>
</ul>
<p>The Site has no sign-up, its only form is the contact form, and it shows no advertising.</p>

<h2>3. Why we use it</h2>
<ul>
<li>To show the Site and keep it running safely (troubleshooting, preventing abuse)</li>
<li>To reply to your enquiries (including preventing abuse of the contact form)</li>
<li>To understand how the Site is used and improve it (aggregated data only)</li>
</ul>
<p>If we ever want to use information for another purpose, we will tell you first.</p>

<h2>4. Sharing and service providers</h2>
<p>We do not share personal information with third parties without your consent, except where required by law. We use the following providers to run the Site:</p>
<ul>
<li><b>Cloudflare, Inc.</b> (United States): hosting, content delivery, access logs, visit statistics (Cloudflare Web Analytics), storage of enquiries (Cloudflare D1) and email forwarding. Data may be processed in the United States and other countries. See <a href="${CF_PRIVACY}" rel="noopener">Cloudflare’s privacy policy</a>.</li>
<li><b>The email service used by the operator</b>: enquiries, including contact form submissions, are forwarded to the operator’s mailbox and stored by that email service.</li>
</ul>
<p>Our fonts are served from our own server, so no information is sent to an external font service when you browse the Site.</p>

<h2 id="cookies">5. Cookies and similar storage</h2>
<p>The Site stores only the two items below in your browser. Both exist to make browsing easier; neither is used for advertising or cross-site tracking. Our visit statistics (Cloudflare Web Analytics) use no cookies and do not identify you either, which is why we do not show a consent banner.</p>
<table>
<thead><tr><th>Name</th><th>Type</th><th>Purpose</th><th>Kept for</th></tr></thead>
<tbody>
<tr><td><code>aa_lang</code></td><td>Cookie</td><td>Remembers the language you chose</td><td>1 year</td></tr>
<tr><td><code>aa_intro</code></td><td>Session storage</td><td>Shows the opening animation only once</td><td>Until you close the tab</td></tr>
</tbody>
</table>
<p>Cloudflare may also set cookies that are strictly necessary for security. The Site works normally if you delete or block cookies in your browser.</p>

<h2>6. How long we keep it</h2>
<ul>
<li>Access logs: deleted after a short period under Cloudflare’s settings (normally within 30 days).</li>
<li>Visit statistics: kept by Cloudflare as aggregated data that does not identify you, for the period Cloudflare sets.</li>
<li>Enquiries: kept as long as needed to respond, and as a rule deleted within 3 years of our last exchange. The anti-abuse hash is deleted within 30 days.</li>
</ul>

<h2>7. Security</h2>
<p>We take necessary and appropriate measures, such as encrypted connections (HTTPS) and limiting who has access, to protect personal information against unauthorised access, leaks and loss.</p>

<h2>8. Your requests</h2>
<p>To request disclosure, correction, addition, deletion or suspension of use of your personal information, or disclosure of records of third-party provision, please email the contact address below. After confirming your identity, we will respond without delay and free of charge.</p>

<h2>9. Our products</h2>
<p>Each of our products has its own privacy policy.</p>
<ul>
<li>IDA (あいだ): ${idaPolicy("coming soon; it will be linked here once published.", "en")}</li>
<li>GEO analysis tool (coming soon): its policy will be published at launch.</li>
</ul>

<h2>10. Changes</h2>
<p>We may update this policy when laws or the Site change. Significant changes will be announced on this page.</p>

<h2>11. Contact</h2>
<p>${mail}</p>
<p class="note">The Japanese version of this policy is authoritative. The English and Chinese versions are translations for reference; if they differ, the Japanese version prevails.</p>
`,
  },
  zh: {
    title: "隐私政策 — Attention Alpha",
    desc: "Attention Alpha 网站（attention-alpha.com）如何处理个人信息与 Cookie，以及联系方式。",
    eyebrow: "Privacy",
    h1: "隐私政策",
    updated: "制定日期：2026 年 11 月 29 日",
    body: `
<p>Attention Alpha（以下称“我们”）依据日本《个人信息保护法》及其他相关法律，处理网站 attention-alpha.com（包括日文、英文、中文各版本，以下称“本网站”）中的个人信息。</p>

<h2>1. 运营者</h2>
<p>本网站由个人运营。运营者的姓名、地址等信息，如有请求，将及时告知。请通过下方的联系方式与我们联系。</p>

<h2>2. 我们收集的信息</h2>
<ul>
<li><b>访问日志</b>：您浏览本网站时，IP 地址、浏览器类型、来源页面、访问时间及浏览的页面等，会由托管服务商 Cloudflare 处理和记录。</li>
<li><b>咨询</b>：如您通过表单或邮件联系我们，我们会获得您的姓名、邮箱地址、公司（选填）、咨询类型、留言内容、提交时间，以及您使用的语言和页面。为防止表单被滥用，我们还会把 IP 地址转换为无法还原的哈希值并短期保存。</li>
<li><b>访问统计</b>：通过 Cloudflare Web Analytics，以无法识别个人的汇总形式，收集浏览的页面、来源页面、国家或地区、设备与浏览器类型等数据，不使用 Cookie。</li>
<li><b>保存在浏览器中的设置</b>：请见下文“关于 Cookie 等”。</li>
</ul>
<p>本网站没有注册功能，唯一的表单是联系表单，也不展示任何广告。</p>

<h2>3. 使用目的</h2>
<ul>
<li>显示本网站并保障其安全运行（故障处理、防止滥用等）</li>
<li>回复您的咨询（包括防止联系表单被滥用）</li>
<li>了解网站的访问情况并加以改进（仅限汇总数据）</li>
</ul>
<p>如需用于其他目的，我们会事先告知。</p>

<h2>4. 向第三方提供与委托</h2>
<p>除法律规定的情形外，未经您本人同意，我们不会向第三方提供个人信息。为运营本网站，我们委托以下服务商处理：</p>
<ul>
<li><b>Cloudflare, Inc.</b>（美国）：网站托管、内容分发、访问日志、访问统计（Cloudflare Web Analytics）、咨询内容的保存（Cloudflare D1）与邮件转发。数据可能在美国及其他国家处理。详情请见 <a href="${CF_PRIVACY}" rel="noopener">Cloudflare 隐私政策</a>。</li>
<li><b>运营者使用的邮件服务</b>：咨询（包括通过表单提交的内容）会转发到运营者的邮箱，并由该邮件服务保存。</li>
</ul>
<p>本网站使用的字体由本网站自己的服务器提供，浏览时不会向外部字体服务发送任何信息。</p>

<h2 id="cookies">5. 关于 Cookie 等</h2>
<p>本网站只会在您的浏览器中保存以下两项内容，均用于方便浏览，不用于广告或跨站追踪。访问统计（Cloudflare Web Analytics）同样不使用 Cookie、不识别个人，因此不显示征求同意的横幅。</p>
<table>
<thead><tr><th>名称</th><th>类型</th><th>用途</th><th>保存期限</th></tr></thead>
<tbody>
<tr><td><code>aa_lang</code></td><td>Cookie</td><td>记住您选择的显示语言</td><td>1 年</td></tr>
<tr><td><code>aa_intro</code></td><td>会话存储</td><td>开场动画只显示一次</td><td>关闭标签页为止</td></tr>
</tbody>
</table>
<p>此外，Cloudflare 可能会设置安全所必需的 Cookie。即使您在浏览器中删除或拒绝 Cookie，也可以正常浏览本网站。</p>

<h2>6. 保存期限</h2>
<ul>
<li>访问日志：按 Cloudflare 的设置，在短期内（通常 30 天以内）删除。</li>
<li>访问统计：以无法识别个人的汇总数据形式，按 Cloudflare 规定的期限保存。</li>
<li>咨询：在处理所需期间内保存，原则上自最后一次往来起 3 年内删除。用于防止滥用的哈希值在 30 天内删除。</li>
</ul>

<h2>7. 安全管理</h2>
<p>为防止个人信息被非法访问、泄露或丢失，我们采取加密传输（HTTPS）、限制可访问人员等必要且适当的措施。</p>

<h2>8. 查询、更正、删除等请求</h2>
<p>如您希望查询、更正、补充、删除或停止使用您的个人信息，或查询向第三方提供的记录，请通过下方邮箱联系我们。确认是您本人后，我们将及时处理，不收取任何费用。</p>

<h2>9. 关于各产品</h2>
<p>我们的各个产品都有各自的隐私政策。</p>
<ul>
<li>IDA（あいだ）：${idaPolicy("筹备中，发布后将在此处提供链接。", "zh")}</li>
<li>GEO 分析工具（筹备中）：上线时将公布专门的隐私政策。</li>
</ul>

<h2>10. 修订</h2>
<p>我们可能会根据法律或本网站的变化修订本政策。重要变更将在本页公布。</p>

<h2>11. 联系方式</h2>
<p>${mail}</p>
<p class="note">本政策以日文版为正本。英文版与中文版为参考译文，如内容有出入，以日文版为准。</p>
`,
  },
};

// お問い合わせ：/contact ページと、ホームの #contact モジュールで同じ文案・同じフォームを使う
export const CONTACT = {
  en: {
    title: "Contact — Attention Alpha",
    desc: "Get in touch with Attention Alpha, an AI lab and studio in Tokyo: studio work and partnerships, IDA, the Free GEO report, Alpha Sign, or anything else.",
    eyebrow: "Contact",
    h1: "Let's <em>talk</em>.",
    lead: "Studio work and partnerships, IDA, the Free GEO report, Alpha Sign, or anything else: we'd love to hear from you. We read every message and usually reply within a few days.",
    name: "Name", email: "Email", company: "Company", optional: "optional", topic: "Topic", message: "Message",
    topics: ["Studio work &amp; partnerships", "IDA", "Free GEO report", "Alpha Sign", "Other"],
    note: "We use what you send only to reply to you. See our <a href=\"{{privacy}}\">Privacy Policy</a>.",
    send: "Send", sending: "Sending…",
    ok: "Sent. We usually reply within a few days.",
    invalid: "Please check your name, email address and message.",
    links: "Please include no more than 3 links.",
    rate: "Too many messages in a short time. Please try again later, or email us.",
    fail: "We couldn't send your message. Please email us instead:",
    geohint: "For a GEO quote, you can also use <a href=\"{{geo}}\" rel=\"noopener\">the form on the Free GEO report site ↗</a>.",
    signhint: "To try Alpha Sign (demo), you can also <a href=\"{{sign}}\" rel=\"noopener\">apply on the Alpha Sign demo site ↗</a>.",
    nojs: "The form needs JavaScript. You can also email us:",
    alt: "Prefer email?", copy: "Copy", copied: "Copied",
  },
  ja: {
    title: "お問い合わせ — Attention Alpha",
    desc: "東京の AI ラボ＆スタジオ Attention Alpha へのお問い合わせ。制作・協業のご相談、IDA、無料GEO診断、Alpha Sign など、お気軽にどうぞ。",
    eyebrow: "お問い合わせ",
    h1: "<em>お話し</em>しましょう。",
    lead: "制作・協業のご相談、IDA、無料GEO診断、Alpha Sign、そのほか何でもお気軽にどうぞ。すべてのメッセージに目を通し、通常は数日以内にお返事します。",
    name: "お名前", email: "メールアドレス", company: "会社名", optional: "任意", topic: "ご用件", message: "メッセージ",
    topics: ["制作・協業", "IDA", "無料GEO診断", "Alpha Sign", "その他"],
    note: "送信内容は、お問い合わせへの回答のためにのみ使用します。詳しくは<a href=\"{{privacy}}\">プライバシーポリシー</a>をご覧ください。",
    send: "送信する", sending: "送信中…",
    ok: "送信しました。通常数日以内にお返事します。",
    invalid: "お名前、メールアドレス、メッセージをご確認ください。",
    links: "リンクは 3 件までにしてください。",
    rate: "短時間に送信が続いたため、受け付けを一時停止しています。しばらくしてからお試しいただくか、メールでご連絡ください。",
    fail: "送信できませんでした。お手数ですが、メールでお送りください：",
    geohint: "GEO のお見積もりは<a href=\"{{geo}}\" rel=\"noopener\">こちら（無料GEO診断のお問い合わせ）↗</a>からもどうぞ。",
    signhint: "Alpha Sign（デモ版）の試用申請は<a href=\"{{sign}}\" rel=\"noopener\">こちら（デモ版サイトのお申し込みフォーム）↗</a>からもどうぞ。",
    nojs: "フォームの送信には JavaScript が必要です。メールでもお送りいただけます：",
    alt: "メールでも受け付けています", copy: "コピー", copied: "コピーしました",
  },
  zh: {
    title: "联系我们 — Attention Alpha",
    desc: "联系位于东京的 AI 实验室与工作室 Attention Alpha：项目与合作、IDA、免费 GEO 报告、Alpha Sign 或任何其他问题。",
    eyebrow: "联系我们",
    h1: "<em>聊一聊</em>吧。",
    lead: "项目与合作、IDA、免费 GEO 报告、Alpha Sign，或者其他任何事，都欢迎来信。每条留言我们都会认真阅读，通常在几天内回复。",
    name: "姓名", email: "邮箱", company: "公司", optional: "选填", topic: "咨询类型", message: "留言",
    topics: ["项目与合作", "IDA", "免费 GEO 报告", "Alpha Sign", "其他"],
    note: "您提交的内容仅用于回复您的咨询。详情请见<a href=\"{{privacy}}\">隐私政策</a>。",
    send: "发送", sending: "正在发送…",
    ok: "已发送。我们通常会在几天内回复。",
    invalid: "请检查姓名、邮箱和留言内容。",
    links: "留言中的链接请不要超过 3 个。",
    rate: "短时间内提交次数过多，请稍后再试，或直接发邮件给我们。",
    fail: "发送失败。请直接发邮件给我们：",
    geohint: "GEO 报价也可以<a href=\"{{geo}}\" rel=\"noopener\">在免费 GEO 报告网站上咨询 ↗</a>。",
    signhint: "Alpha Sign（演示版）试用也可以<a href=\"{{sign}}\" rel=\"noopener\">在演示版网站上申请 ↗</a>。",
    nojs: "表单需要启用 JavaScript，也可以直接发邮件：",
    alt: "也可以直接发邮件", copy: "复制", copied: "已复制",
  },
};

const TOPIC_KEYS = ["studio", "ida", "geo", "sign", "other"];

/** お問い合わせフォーム＋メールアドレス（コピー可）。ホームと /contact で共通 */
export function contactBlock(lang, page, geoContact, signApply) {
  const c = CONTACT[lang];
  const msgs = JSON.stringify({ ok: c.ok, invalid: c.invalid, links: c.links, rate: c.rate, fail: c.fail, sending: c.sending, send: c.send, email: EMAIL }).replace(/</g, "\\u003c").replace(/'/g, "&#39;");
  return `<form class="cform" action="/api/contact" method="post" data-msgs='${msgs}'>
        <input type="hidden" name="lang" value="${lang}"><input type="hidden" name="page" value="${page}"><input type="hidden" name="t" value="">
        <div class="hp" aria-hidden="true"><label>Website <input name="website" tabindex="-1" autocomplete="off"></label></div>
        <div class="grid">
          <label><span>${c.name}</span><input name="name" required maxlength="100" autocomplete="name"></label>
          <label><span>${c.email}</span><input name="email" type="email" required maxlength="254" autocomplete="email"></label>
          <label><span>${c.company} <small>${c.optional}</small></span><input name="company" maxlength="200" autocomplete="organization"></label>
          <label><span>${c.topic}</span><select name="topic">${TOPIC_KEYS.map((k, i) => `<option value="${k}">${c.topics[i]}</option>`).join("")}</select></label>
          <p class="geo-hint full">${c.geohint.replace("{{geo}}", geoContact)}</p>
          <p class="sign-hint full">${c.signhint.replace("{{sign}}", signApply)}</p>
          <label class="full"><span>${c.message}</span><textarea name="message" required maxlength="4000" rows="6"></textarea></label>
        </div>
        <p class="note">${c.note}</p>
        <noscript><p class="note">${c.nojs} <a href="mailto:${EMAIL}">${EMAIL}</a></p></noscript>
        <div class="actions"><button class="btn" type="submit">${c.send}</button><p class="status" role="status" aria-live="polite"></p></div>
      </form>
      <div class="mail"><span>${c.alt}</span><a class="addr" href="mailto:${EMAIL}">${EMAIL}</a><button class="copy" type="button" data-copy="${EMAIL}" data-label="${c.copy}" data-done="${c.copied}">${c.copy}</button></div>`;
}

/** フォーム送信（fetch）。JS が無いときは普通の POST → ?contact=結果 で戻ってくる */
export const CONTACT_JS = `document.querySelectorAll(".cform").forEach((f) => {
  const m = JSON.parse(f.dataset.msgs), st = f.querySelector(".status"), btn = f.querySelector("button[type=submit]");
  const show = (code) => { st.className = "status " + (code === "ok" ? "ok" : "err"); st.textContent = m[code] || m.fail; if (code === "fail" || code === "rate") { const a = document.createElement("a"); a.href = "mailto:" + m.email; a.textContent = " " + m.email; st.append(a); } };
  const q = new URLSearchParams(location.search).get("contact"); if (q && f.closest("#contact, .doc")) show(q);
  // 署名つきトークンを、フォームに触れたときに取りに行く（ロボット対策）
  const tk = f.querySelector("input[name=t]"); let pending = null;
  const getToken = () => pending || (pending = fetch("/api/contact/token", { cache: "no-store" }).then((r) => r.json()).then((j) => { tk.value = j.t; }).catch(() => { pending = null; }));
  f.addEventListener("focusin", getToken, { once: true });
  f.addEventListener("submit", async (e) => {
    e.preventDefault(); if (!f.reportValidity()) return;
    btn.disabled = true; btn.textContent = m.sending; st.textContent = "";
    let code = "fail";
    try {
      if (!tk.value) await getToken(); const r = await fetch(f.action, { method: "POST", body: new FormData(f), headers: { accept: "application/json" } }); code = (await r.json()).code || "fail"; } catch (_) {}
    btn.disabled = false; btn.textContent = m.send; show(code);
    if (code === "ok") { f.querySelectorAll("input[name=name],input[name=email],input[name=company],textarea").forEach((x) => (x.value = "")); }
  });
});`;

// About：創業者（署名は K.Y.）の言葉（一人称）。素材はユーザーとの対話から。経歴・学校・社名などの事実は足さないこと
export const ABOUT = {
  en: {
    title: "About — Attention Alpha",
    desc: "Why Attention Alpha exists: a note from our founder on people lighting each other up, and on AI that helps people meet instead of replacing each other.",
    eyebrow: "About",
    h1: "People light each other <em>up</em>.",
    body: [
      "I believe we are, above all, a species sparked by one another. Stefan Zweig called the rare hours when history turns <i>Sternstunden</i>, hours of the stars. Read closely, so many of them hinge on an encounter: a letter, a meeting, someone who said the right thing at the right moment. Like stars, people light each other up. In Japanese, the word for a human being, 人間, is written with two characters: <i>person</i> and <i>between</i>. I think who we become is decided in that space between us.",
      "People used to say what they needed in public: on blogs, forums, social media and marketplaces. Without anyone planning it, that created chances for people to meet. Now more and more of it goes into private conversations with an AI: a coffee machine to buy, a ski trip with no one to go with, a designer to find. Someone else may have exactly the complementary need, and neither will ever know the other exists. How much we lose this way, I don’t know yet. It is a hypothesis to test, not a proven trend. But I would rather build in the other direction.",
      "There is a popular picture of the future in which everyone talks only to their own AI. In Spike Jonze’s <i>Her</i>, a man falls in love with an operating system. The film is tender, but what stays with me is the city around him: crowds of people speaking softly into earpieces, each one alone. Sherry Turkle has a name for it: <i>alone together</i>. I don’t think that future is realistic, and I don’t think it is the one we should build. We are social animals. As long as there are good channels between people, there is reason for hope.",
      "The attention mechanism at the heart of today’s AI taught machines to notice what matters. I want to point the same idea back at us: use AI to find a good reason for two people to meet, then step aside so they can speak for themselves. AI should find the opportunity, understand the conditions and take away the friction; the conversation, the experience, the work and the deal still belong to real people.",
      "These ideas come from a mix of many books and films, and from Tokyo itself, a city of millions where two strangers finding each other still feels like a small miracle, as it does in <i>Lost in Translation</i>. Attention Alpha is still small: a lab and studio here. We build AI products, websites and GEO for clients, and bring what we learn back into our own products, starting with IDA.",
      "If any of this resonates with you, I would be glad to hear from you.",
    ],
    cta: "Get in touch",
  },
  ja: {
    title: "私たちについて — Attention Alpha",
    desc: "Attention Alpha がなぜあるのか。人は互いに照らし合うということ、そして人の代わりではなく、人と人が出会うための AI について。創業者より。",
    eyebrow: "私たちについて",
    h1: "人は、人によって<em>灯る</em>。",
    body: [
      "人という種は、何よりも人と人との関わりによって動かされてきた。私はそう信じています。ツヴァイクは、歴史が動くまれな瞬間を「人類の星の時間」と呼びました。読み返すと、その多くはひとつの出会いにかかっています。一通の手紙、ある再会、ちょうどいいときに、ちょうどいい言葉をかけた誰か。星々のように、人は互いを照らし合います。日本語の「人間」は、「人」と「間」と書きます。私たちが何者になるかは、その「間」で決まるのだと思います。",
      "かつて人は、ブログや掲示板、SNS、フリマアプリで、自分が何を求めているかを公に書いていました。誰が意図したわけでもなく、それが人と人が出会うきっかけにもなっていました。いまは、その多くが自分の AI との個人的な会話に向かっています。コーヒーメーカーを買いたい、スキーに行きたいけれど仲間がいない、デザイナーを探している。どこかに、ちょうど補い合える誰かがいるかもしれないのに、お互いにその存在を知らないまま。それでどれだけのものが失われるのか、まだわかりません。これは確かめるべき仮説であって、証明された傾向ではありません。それでも私は、反対の方向に向けてつくりたいと思っています。",
      "いま、ひとつの未来像がよく語られます。誰もが自分の AI とだけ話し、人と人とは次第に言葉を交わさなくなっていく未来です。映画『her／世界でひとつの彼女』では、ひとりの男性が OS に恋をします。やさしい映画ですが、心に残るのは彼をとりまく街の風景です。大勢の人が、それぞれイヤホンに小さく語りかけ、ひとりで歩いている。シェリー・タークルは、それを「つながっているのに孤独」と呼びました。私は、それが現実的だとも、目指すべき方向だとも思いません。人は社会的な生き物です。人と人のあいだに、きちんと届く通り道がある限り、希望はあると考えています。",
      "いまの AI の中心にあるアテンション（注意機構）は、機械に「何が大切か」に目を向けることを教えました。私は同じ考え方を、人に向け直したい。AI を使って、二人が出会うにふさわしい理由を見つけ、そのあとはそっと退いて、人が自分の言葉で話しはじめられるようにする。機会を見つけ、条件を理解し、摩擦を減らすのは AI の仕事。でも、最後の会話や体験、協力や取引は、本物の人どうしで。",
      "この考え方は、たくさんの本や映画、そして東京という街そのものが混ざり合ってできています。何百万人もが暮らすのに、見知らぬ二人が出会うことがいまも小さな奇跡のように感じられる街。『ロスト・イン・トランスレーション』が描いたように。Attention Alpha はまだ小さな、この街のラボ兼スタジオです。お客さまの AI プロダクト開発や Web サイト、GEO をお手伝いしながら、そこで得た経験を、IDA をはじめとする自社のプロダクトに還元しています。",
      "もし何か響くものがあれば、ぜひ声をかけてください。",
    ],
    cta: "お問い合わせ",
  },
  zh: {
    title: "关于我们 — Attention Alpha",
    desc: "Attention Alpha 为什么存在：创始人谈人与人如何彼此照亮，以及帮助人们相遇、而不是取代彼此的 AI。",
    eyebrow: "关于我们",
    h1: "人，因彼此而<em>闪耀</em>。",
    body: [
      "我相信，人类这个物种，首先是被彼此激发的。茨威格把历史转折的少数时刻称为“人类群星闪耀时”。仔细读下去，其中许多都系于一次相遇：一封信，一次会面，一个在恰当的时刻说出恰当话语的人。像群星一样，人与人互相照亮。日语里，“人间”写作“人”和“间”两个字。我想，我们会成为什么样的人，正是在这个“间”里决定的。",
      "过去，人们会在博客、论坛、社交平台和二手平台上公开说出自己的需要。没有人刻意安排，这些行为却在无形中创造了人与人相遇的机会。现在，越来越多的需要只存在于人和自己的 AI 的对话里：想买一台咖啡机，想去滑雪却找不到伙伴，需要一位设计师。也许另一个人恰好有互补的需要，但双方并不知道彼此的存在。这样会失去多少，我还不知道——这是一个需要验证的假设，而不是已被证实的趋势。但我更愿意朝相反的方向去做。",
      "现在流行着一种对未来的想象：每个人都只和自己的 AI 说话，人与人渐渐不再交流。电影《她》里，一个男人爱上了一个操作系统。那是一部温柔的电影，但最让我难忘的是他身边的城市：人群里每个人都对着耳机轻声说话，各自孤单。雪莉·特克尔给这种状态起了一个名字——“群体性孤独”。我不认为这样的未来是现实的，也不认为它是我们应该走的方向。人是社会性的动物。只要人与人之间还保有真正畅通的沟通渠道，人类就有希望。",
      "今天 AI 的核心——注意力机制（attention），让机器学会了关注真正重要的东西。我想把同样的想法用回人身上：用 AI 去发现两个人值得相遇的理由，然后退到一旁，让人自己开口。发现机会、理解条件、减少摩擦，是 AI 的事；而最终的交流、体验、合作和交易，仍然由真实的人来完成。",
      "这些想法，来自许多书和电影的混合，也来自东京这座城市本身：上千万人生活在这里，两个陌生人的相遇却依然像一个小小的奇迹，就像《迷失东京》里那样。Attention Alpha 现在还很小，是这座城市里的一个实验室兼工作室。我们为客户做 AI 产品开发、网站和 GEO，再把从中积累的经验用回我们自己的产品，从 IDA 开始。",
      "如果这些话让你有所共鸣，欢迎来聊聊。",
    ],
    cta: "联系我们",
  },
};
