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
<li><b>お問い合わせ</b>：メールでご連絡いただいた場合、メールアドレス、お名前、ご連絡の内容。</li>
<li><b>アクセス統計</b>：Cloudflare Web Analytics により、閲覧されたページ、参照元、国・地域、端末やブラウザの種類などを、個人を特定しない集計データとして取得します。Cookie は使用しません。</li>
<li><b>ブラウザに保存する設定</b>：後述の「Cookie などについて」をご覧ください。</li>
</ul>
<p>本サイトには会員登録や入力フォームはなく、広告も掲載していません。</p>

<h2>3. 利用目的</h2>
<ul>
<li>本サイトを表示し、安全に運営するため（障害対応、不正アクセスの防止など）</li>
<li>お問い合わせに回答するため</li>
<li>アクセス状況を把握し、本サイトを改善するため（集計データのみ）</li>
</ul>
<p>これ以外の目的で利用する場合は、あらかじめお知らせします。</p>

<h2>4. 第三者への提供と委託</h2>
<p>法令に基づく場合を除き、ご本人の同意なく個人情報を第三者に提供しません。本サイトの運営のため、次の事業者に取り扱いを委託しています。</p>
<ul>
<li><b>Cloudflare, Inc.</b>（米国）：ウェブサイトのホスティング、配信、アクセスログ、アクセス統計（Cloudflare Web Analytics）、メール転送。データは米国その他の国で処理されることがあります。同社の取り扱いは <a href="${CF_PRIVACY}" rel="noopener">Cloudflare のプライバシーポリシー</a> をご覧ください。</li>
<li><b>運営者が利用するメールサービス</b>：お問い合わせのメールは、転送先のメールサービスで保管されます。</li>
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
<li>お問い合わせ：対応に必要な期間保管し、原則として最後のやり取りから 3 年以内に削除します。</li>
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
<li><b>Enquiries</b>: if you email us, your email address, name and the content of your message.</li>
<li><b>Visit statistics</b>: Cloudflare Web Analytics collects aggregated data that does not identify you, such as the pages viewed, referrer, country or region, and device and browser type. It does not use cookies.</li>
<li><b>Settings stored in your browser</b>: see “Cookies and similar storage” below.</li>
</ul>
<p>The Site has no sign-up or forms, and shows no advertising.</p>

<h2>3. Why we use it</h2>
<ul>
<li>To show the Site and keep it running safely (troubleshooting, preventing abuse)</li>
<li>To reply to your enquiries</li>
<li>To understand how the Site is used and improve it (aggregated data only)</li>
</ul>
<p>If we ever want to use information for another purpose, we will tell you first.</p>

<h2>4. Sharing and service providers</h2>
<p>We do not share personal information with third parties without your consent, except where required by law. We use the following providers to run the Site:</p>
<ul>
<li><b>Cloudflare, Inc.</b> (United States): hosting, content delivery, access logs, visit statistics (Cloudflare Web Analytics) and email forwarding. Data may be processed in the United States and other countries. See <a href="${CF_PRIVACY}" rel="noopener">Cloudflare’s privacy policy</a>.</li>
<li><b>The email service used by the operator</b>: enquiry emails are stored in the mailbox they are forwarded to.</li>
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
<li>Enquiries: kept as long as needed to respond, and as a rule deleted within 3 years of our last exchange.</li>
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
<li><b>咨询</b>：如您通过邮件联系我们，我们会获得您的邮箱地址、姓名及来信内容。</li>
<li><b>访问统计</b>：通过 Cloudflare Web Analytics，以无法识别个人的汇总形式，收集浏览的页面、来源页面、国家或地区、设备与浏览器类型等数据，不使用 Cookie。</li>
<li><b>保存在浏览器中的设置</b>：请见下文“关于 Cookie 等”。</li>
</ul>
<p>本网站没有注册功能和表单，也不展示任何广告。</p>

<h2>3. 使用目的</h2>
<ul>
<li>显示本网站并保障其安全运行（故障处理、防止滥用等）</li>
<li>回复您的咨询</li>
<li>了解网站的访问情况并加以改进（仅限汇总数据）</li>
</ul>
<p>如需用于其他目的，我们会事先告知。</p>

<h2>4. 向第三方提供与委托</h2>
<p>除法律规定的情形外，未经您本人同意，我们不会向第三方提供个人信息。为运营本网站，我们委托以下服务商处理：</p>
<ul>
<li><b>Cloudflare, Inc.</b>（美国）：网站托管、内容分发、访问日志、访问统计（Cloudflare Web Analytics）与邮件转发。数据可能在美国及其他国家处理。详情请见 <a href="${CF_PRIVACY}" rel="noopener">Cloudflare 隐私政策</a>。</li>
<li><b>运营者使用的邮件服务</b>：咨询邮件会保存在转发目标的邮箱中。</li>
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
<li>咨询：在处理所需期间内保存，原则上自最后一次往来起 3 年内删除。</li>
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

// お問い合わせ：/contact ページと、ホームの #contact モジュールで同じ文案を使う
export const CONTACT = {
  en: {
    title: "Contact — Attention Alpha",
    desc: "Get in touch with Attention Alpha, an AI lab and studio in Tokyo: working together, product feedback, or anything else.",
    eyebrow: "Contact",
    h1: "Let's <em>talk</em>.",
    lead: "Working together, feedback on our products, or anything else: we'd love to hear from you. We read every message and usually reply within a few days.",
    copy: "Copy",
    copied: "Copied",
    topicsh: "What's it about?",
    soon: "Coming soon",
    langs: "We read English, Japanese and Chinese.",
    privacy: "How we handle your email: see our <a href=\"{{privacy}}\">Privacy Policy</a>.",
  },
  ja: {
    title: "お問い合わせ — Attention Alpha",
    desc: "東京の AI ラボ＆スタジオ Attention Alpha へのお問い合わせ。協業のご相談、プロダクトへのご意見など、お気軽にどうぞ。",
    eyebrow: "お問い合わせ",
    h1: "<em>お話し</em>しましょう。",
    lead: "協業のご相談、プロダクトへのご意見、そのほかのご質問まで、お気軽にご連絡ください。すべてのメッセージに目を通し、通常は数日以内にお返事します。",
    copy: "コピー",
    copied: "コピーしました",
    topicsh: "ご用件",
    soon: "近日公開",
    langs: "日本語・英語・中国語で対応できます。",
    privacy: "いただいたメールの取り扱いは<a href=\"{{privacy}}\">プライバシーポリシー</a>をご覧ください。",
  },
  zh: {
    title: "联系我们 — Attention Alpha",
    desc: "联系位于东京的 AI 实验室与工作室 Attention Alpha：项目合作、产品反馈或任何其他问题。",
    eyebrow: "联系我们",
    h1: "<em>聊一聊</em>吧。",
    lead: "无论是合作、产品反馈还是其他问题，都欢迎来信。每封邮件我们都会认真阅读，通常在几天内回复。",
    copy: "复制",
    copied: "已复制",
    topicsh: "您想聊什么？",
    soon: "即将推出",
    langs: "我们可以用中文、日文和英文交流。",
    privacy: "我们如何处理您的邮件，请见<a href=\"{{privacy}}\">隐私政策</a>。",
  },
};

// お問い合わせの種類。subject = 件名を入れたメール、url = 各サービスのフォーム、どちらもなければ「近日公開」
// GEO・Alpha Sign は正式公開時に url を入れる（フォームは各サービス側）
export const TOPICS = {
  en: [
    { t: "Studio work &amp; partnerships", d: "AI products, generative systems, web design, SEO &amp; GEO.", subject: "Studio enquiry" },
    { t: "IDA feedback", d: "Thoughts, bugs or questions about IDA.", subject: "IDA feedback" },
    { t: "GEO quote", d: "Want help improving how AI search sees your site?" },
    { t: "Alpha Sign trial", d: "Try our pay-per-document e-signature service." },
    { t: "Anything else", d: "Press, research, or just saying hello.", subject: "Hello" },
  ],
  ja: [
    { t: "制作・協業のご相談", d: "AIプロダクト、生成システム、Webデザイン、SEO・GEO など。", subject: "制作・協業のご相談" },
    { t: "IDA へのご意見", d: "IDA についての感想、不具合、ご質問。", subject: "IDA へのご意見" },
    { t: "GEO のお見積もり", d: "AI 検索での見つかりやすさを改善したい方へ。" },
    { t: "Alpha Sign の試用", d: "1 件ごとの支払いで使える電子署名を試してみたい方へ。" },
    { t: "そのほか", d: "取材、研究、ちょっとしたご挨拶も。", subject: "お問い合わせ" },
  ],
  zh: [
    { t: "项目与合作", d: "AI 产品、生成式系统、网页设计、SEO 与 GEO。", subject: "项目与合作咨询" },
    { t: "IDA 反馈", d: "关于 IDA 的想法、问题或建议。", subject: "IDA 反馈" },
    { t: "GEO 报价", d: "希望提升网站在 AI 搜索中的可见度？" },
    { t: "Alpha Sign 试用", d: "想试用按件付费的电子签名服务？" },
    { t: "其他", d: "媒体采访、研究交流，或者只是打个招呼。", subject: "你好" },
  ],
};

/** 邮箱（可复制）＋按用途的入口。ホームと /contact で共通 */
export function contactBlock(lang) {
  const c = CONTACT[lang];
  const row = (x) => {
    const tail = x.subject || x.url ? `<i aria-hidden="true">${x.url ? "↗" : "→"}</i>` : `<em class="soon">${c.soon}</em>`;
    const inner = `<b>${x.t}</b><span>${x.d}</span>${tail}`;
    if (x.url) return `<li><a href="${x.url}" rel="noopener">${inner}</a></li>`;
    if (x.subject) return `<li><a href="mailto:${EMAIL}?subject=${encodeURIComponent(x.subject)}">${inner}</a></li>`;
    return `<li><div>${inner}</div></li>`;
  };
  return `<div class="mail"><a class="addr" href="mailto:${EMAIL}">${EMAIL}</a><button class="copy" type="button" data-copy="${EMAIL}" data-label="${c.copy}" data-done="${c.copied}">${c.copy}</button></div>
      <h3 class="th">${c.topicsh}</h3>
      <ul class="topics">${TOPICS[lang].map(row).join("")}</ul>
      <div class="small"><p>${c.langs}</p><p>${c.privacy}</p></div>`;
}
