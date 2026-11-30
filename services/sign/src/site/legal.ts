// Alpha Sign のプライバシーポリシーと利用規約。日本語版が正本、英語・中国語は参考訳。
// 運営者は個人のため氏名・住所は掲載せず、請求があれば遅滞なく回答する。
import type { Lang } from "./i18n";

const EMAIL = "hello@attention-alpha.com";

const mail = `<a href="mailto:${EMAIL}">${EMAIL}</a>`;
const CF = "https://www.cloudflare.com/privacypolicy/";
export const LEGAL_UPDATED = "2026-11-29";

export interface LegalDoc {
  title: string;
  h1: string;
  updated: string;
  body: string;
}

const privacyJa = `
<p>Attention Alpha（以下「私たち」）は、電子契約サービス「Alpha Sign」およびそのウェブサイト（sign.attention-alpha.com。以下あわせて「本サービス」）における個人情報を、個人情報の保護に関する法律その他の法令に従って取り扱います。</p>

<h2>1. 運営者</h2>
<p>本サービスは個人が運営しています。運営者の氏名・住所などの情報は、ご請求があれば遅滞なくお知らせします。下記の窓口までご連絡ください。</p>

<h2>2. 取得する情報</h2>
<ul>
<li><b>試用の申し込み</b>：会社名・団体名、お名前、メールアドレス、おおよその署名件数、連携したいツール、ご希望の言語、ご質問など、申し込みの日時。不正な送信を防ぐため、IP アドレスから計算した識別子（IP アドレスそのものは保存しません）。</li>
<li><b>本サービスを利用する会社（以下「利用企業」）の情報</b>：会社名、担当者を表す ID と名前、Webhook の送信先。</li>
<li><b>署名の依頼に含まれる情報</b>：利用企業がアップロードした文書、契約名や付随情報、署名する方・閲覧する方のお名前とメールアドレス、表示言語。</li>
<li><b>署名する方の操作の記録</b>：リンクを開いた日時、署名の筆跡、同意した文言、署名した日時、IP アドレス、ブラウザの情報（User-Agent）、暗証番号の入力の成否。</li>
<li><b>アクセスログ</b>：本サービスを表示する際、IP アドレス、ブラウザの種類、アクセス日時などが、ホスティング事業者の Cloudflare によって処理・記録されます。</li>
<li><b>アクセス統計</b>：本サービスのウェブサイト（製品紹介・規約などのページ）では、Cloudflare Web Analytics により、表示されたページ、参照元、国・地域、ブラウザの種類、表示速度などを集計します。Cookie は使用せず、個人を識別したり、サイトをまたいで追跡したりはしません。署名ページでは使用していません。</li>
<li><b>お問い合わせ</b>：メールでご連絡いただいた場合、メールアドレス、お名前、ご連絡の内容。</li>
</ul>

<h2>3. 利用目的</h2>
<ul>
<li>試用の申し込みを審査し、ご連絡するため</li>
<li>署名の依頼・署名・締結済み文書の保管と提供など、本サービスを提供するため</li>
<li>署名の経緯を記録し、利用企業と署名した方が後から確認できるようにするため</li>
<li>利用件数を数え、料金を計算するため</li>
<li>本サービスを安全に運営するため（障害対応、不正アクセスや不正な送信の防止など）</li>
<li>ウェブサイトの利用状況を集計し、改善するため</li>
<li>お問い合わせに回答するため</li>
</ul>
<p>これ以外の目的で利用する場合は、あらかじめお知らせします。</p>

<h2>4. 利用企業から預かる情報</h2>
<p>署名の依頼に含まれる文書や、署名する方の情報（2 の 3 つ目と 4 つ目）は、利用企業が本サービスを使うために私たちに預けるものです。私たちはこれを利用企業から委託を受けて取り扱い、本サービスの提供以外には使用しません。署名する方からのお問い合わせは、まず依頼元の利用企業にご連絡ください。私たちにご連絡いただいた場合は、利用企業と協力して対応します。</p>

<h2>5. 第三者への提供と委託</h2>
<p>法令に基づく場合を除き、ご本人の同意なく個人情報を第三者に提供しません（4 のとおり、利用企業から預かった情報はその利用企業に提供します）。本サービスの運営のため、次の事業者に取り扱いを委託しています。</p>
<ul>
<li><b>Cloudflare, Inc.</b>（米国）：本サービスのホスティング、データベース、ファイルの保存、メールの送信、アクセスログ、アクセス統計（Cloudflare Web Analytics）。データは米国その他の国で処理・保存されることがあります。同社の取り扱いは <a href="${CF}" rel="noopener">Cloudflare のプライバシーポリシー</a> をご覧ください。</li>
<li><b>運営者が利用するメールサービス</b>：試用のお申し込みの内容は運営者のメールアドレスに通知され、そのメールサービスで保管されます。お申し込みやお問い合わせへのご連絡にも使用します。</li>
</ul>
<p>本サービスで使用するフォントや表示用のプログラムは本サービスのサーバーから配信しています。外部への送信は、上記の Cloudflare Web Analytics（ウェブサイトのページのみ）だけです。広告のツールは使用していません。</p>

<h2>6. Cookie などについて</h2>
<p>本サービスがブラウザに保存するのは、次の 2 つの Cookie だけです。</p>
<ul>
<li><code>sf_</code> で始まる名前：署名ページで暗証番号を確認した状態を覚えます（HttpOnly、保存期間 24 時間）。</li>
<li><code>as_lang</code>：ウェブサイトで選んだ表示言語を覚えます（保存期間 1 年）。</li>
</ul>
<p>どちらも広告、アクセス解析、サイトをまたいだ追跡には使用しません。アクセス統計（Cloudflare Web Analytics）は Cookie を使用しません。このほか、Cloudflare がセキュリティ上必要な Cookie を設定する場合があります。</p>

<h2>7. 保存期間</h2>
<ul>
<li>試用の申し込み：審査とご連絡に必要な期間保管し、原則として最後のやり取りから 3 年以内に削除します。</li>
<li>署名の依頼・締結済み文書・操作の記録：利用企業との契約に従って保管します。締結済み文書と操作の記録は、署名の証拠として後から書き換えられない形で保存します。</li>
<li>アクセスログ：Cloudflare の設定に従い、短期間で削除されます。</li>
</ul>

<h2>8. 安全管理</h2>
<p>会社ごとのデータの分離、通信の暗号化、署名用リンクと暗証番号の保護、操作の記録の改ざん検出など、個人情報の漏えい・滅失・毀損を防ぐための措置を講じています。</p>

<h2>9. 開示・訂正・削除などのご請求</h2>
<p>ご本人から、保有する個人データの開示、訂正、追加、削除、利用の停止、第三者への提供の停止、第三者提供の記録の開示のご請求があった場合は、ご本人であることを確認したうえで、法令に従い遅滞なく対応します。ただし、締結済みの契約の記録など、法令または利用企業との契約により保存が必要なものは、削除できない場合があります。</p>

<h2>10. お問い合わせ窓口</h2>
<p>個人情報の取り扱いに関するご質問・ご請求は、${mail} までご連絡ください。</p>

<h2>11. 改定</h2>
<p>本ポリシーは、法令の変更や本サービスの変更に応じて改定することがあります。重要な変更は本サイトでお知らせします。</p>
`;

const privacyEn = `
<p>Attention Alpha (“we”) handles personal information in the e-signature service “Alpha Sign” and its website (sign.attention-alpha.com; together, “the Service”) in accordance with Japan's Act on the Protection of Personal Information and other applicable laws.</p>

<h2>1. Operator</h2>
<p>The Service is run by an individual. We will promptly provide the operator's name, address and other details on request; please contact us at the address below.</p>

<h2>2. Information we collect</h2>
<ul>
<li><b>Trial applications</b>: company or organization name, your name, email address, approximate signing volume, tools you want to connect, preferred language, any questions, and the time of the application. To prevent abuse, an identifier computed from your IP address (we do not store the IP address itself).</li>
<li><b>Companies using the Service (“customers”)</b>: company name, IDs and names identifying their staff, and webhook destinations.</li>
<li><b>Information in signing requests</b>: documents uploaded by customers, contract titles and accompanying information, the names, email addresses and display language of signers and viewers.</li>
<li><b>Records of signers' actions</b>: when a link was opened, the handwritten signature, the consent wording agreed to, when the document was signed, IP address, browser information (User-Agent), and whether passcode entries succeeded.</li>
<li><b>Access logs</b>: when the Service is displayed, your IP address, browser type, access time and similar data are processed and recorded by our hosting provider, Cloudflare.</li>
<li><b>Usage statistics</b>: on the website pages of the Service (product, terms and similar pages), Cloudflare Web Analytics aggregates the pages viewed, referrers, country or region, browser type and page load performance. It uses no cookies and does not identify individuals or track you across sites. It is not used on the signing page.</li>
<li><b>Inquiries</b>: if you email us, your email address, name and message.</li>
</ul>

<h2>3. How we use it</h2>
<ul>
<li>To review trial applications and contact you</li>
<li>To provide the Service: sending signing requests, collecting signatures, storing and providing signed documents</li>
<li>To record how each document was signed so that customers and signers can verify it later</li>
<li>To count usage and calculate fees</li>
<li>To operate the Service safely (handling incidents, preventing unauthorized access and abusive submissions)</li>
<li>To understand and improve how the website is used, in aggregate</li>
<li>To answer inquiries</li>
</ul>
<p>We will tell you in advance before using information for any other purpose.</p>

<h2>4. Information entrusted to us by customers</h2>
<p>Documents in signing requests and information about signers (the third and fourth items in section 2) are entrusted to us by customers so that they can use the Service. We handle it on their behalf and use it only to provide the Service. If you are a signer with a question, please first contact the company that sent you the request; if you contact us, we will work with that company to respond.</p>

<h2>5. Disclosure to third parties and service providers</h2>
<p>Except as required by law, we do not provide personal information to third parties without your consent (as described in section 4, information entrusted by a customer is provided to that customer). We use the following service providers to run the Service:</p>
<ul>
<li><b>Cloudflare, Inc.</b> (USA): hosting, databases, file storage, email sending, access logs and usage statistics (Cloudflare Web Analytics). Data may be processed and stored in the United States and other countries. See <a href="${CF}" rel="noopener">Cloudflare's privacy policy</a>.</li>
<li><b>The email service used by the operator</b>: trial applications are sent as a notification to the operator's email address and stored by that email service; it is also used to reply to applications and inquiries.</li>
</ul>
<p>Fonts and page scripts are served from our own servers. The only outside request is Cloudflare Web Analytics, described above (website pages only). We use no advertising tools.</p>

<h2>6. Cookies</h2>
<p>The Service stores only these two cookies in your browser:</p>
<ul>
<li>Names starting with <code>sf_</code>: remember on the signing page that you entered the passcode (HttpOnly, kept for 24 hours).</li>
<li><code>as_lang</code>: remembers the display language you chose on the website (kept for 1 year).</li>
</ul>
<p>Neither is used for advertising, analytics or cross-site tracking. Usage statistics (Cloudflare Web Analytics) use no cookies. Cloudflare may also set cookies needed for security.</p>

<h2>7. Retention</h2>
<ul>
<li>Trial applications: kept as long as needed to review and contact you, and in principle deleted within 3 years of our last exchange.</li>
<li>Signing requests, signed documents and action records: kept according to our agreement with the customer. Signed documents and action records are stored in a form that cannot later be altered, as evidence of the signing.</li>
<li>Access logs: deleted after a short period according to Cloudflare's settings.</li>
</ul>

<h2>8. Security</h2>
<p>We take measures to prevent leaks, loss or damage of personal information, including separating each company's data, encrypting communications, protecting signing links and passcodes, and detecting tampering with action records.</p>

<h2>9. Requests for disclosure, correction or deletion</h2>
<p>If you ask us to disclose, correct, add to, delete or stop using your personal data, stop providing it to third parties, or disclose records of such provision, we will verify your identity and respond promptly as required by law. Records that must be kept by law or under our agreement with a customer, such as records of concluded contracts, may not be deletable.</p>

<h2>10. Contact</h2>
<p>For questions or requests about personal information, please contact ${mail}.</p>

<h2>11. Changes</h2>
<p>We may revise this policy when laws or the Service change. We will announce important changes on this website.</p>
`;

const privacyZh = `
<p>Attention Alpha（以下称「我们」）依照日本《个人信息保护法》及其他法令，处理电子签约服务「Alpha Sign」及其网站（sign.attention-alpha.com，以下合称「本服务」）中的个人信息。</p>

<h2>1. 运营者</h2>
<p>本服务由个人运营。如有请求，我们会及时告知运营者的姓名、地址等信息，请通过下方的联系方式与我们联系。</p>

<h2>2. 我们收集的信息</h2>
<ul>
<li><b>试用申请</b>：公司或团体名称、姓名、邮箱、大致签署份数、希望连接的工具、希望使用的语言、问题等，以及申请时间。为防止滥用，还会保存由 IP 地址计算出的标识符（不保存 IP 地址本身）。</li>
<li><b>使用本服务的公司（以下称「客户企业」）的信息</b>：公司名称、代表其员工的 ID 与姓名、Webhook 接收地址。</li>
<li><b>签署请求中包含的信息</b>：客户企业上传的文件、合同名称及附带信息、签署人和查看人的姓名、邮箱和显示语言。</li>
<li><b>签署人的操作记录</b>：打开链接的时间、手写签名笔迹、所同意的文字、签署时间、IP 地址、浏览器信息（User-Agent）、口令输入是否成功。</li>
<li><b>访问日志</b>：显示本服务时，IP 地址、浏览器类型、访问时间等由托管服务商 Cloudflare 处理和记录。</li>
<li><b>访问统计</b>：在本服务的网站页面（产品介绍、条款等）上，通过 Cloudflare Web Analytics 汇总统计浏览的页面、来源、国家或地区、浏览器类型和加载速度等。不使用 Cookie，不识别个人，也不跨站追踪。签署页面不使用。</li>
<li><b>咨询</b>：通过邮件联系我们时，你的邮箱、姓名和内容。</li>
</ul>

<h2>3. 使用目的</h2>
<ul>
<li>审核试用申请并与你联系</li>
<li>提供本服务：发起签署请求、收集签名、保存和提供已签署的文件</li>
<li>记录签署经过，便于客户企业和签署人事后核实</li>
<li>统计使用份数，计算费用</li>
<li>安全地运营本服务（处理故障、防止未授权访问和恶意提交等）</li>
<li>汇总统计网站的使用情况并加以改进</li>
<li>回复咨询</li>
</ul>
<p>如需用于其他目的，我们会事先告知。</p>

<h2>4. 客户企业委托给我们的信息</h2>
<p>签署请求中的文件和签署人的信息（第 2 节第 3、4 项）是客户企业为使用本服务而委托给我们的。我们受客户企业委托处理这些信息，仅用于提供本服务。签署人如有疑问，请先联系发出请求的客户企业；如联系我们，我们会与该企业合作处理。</p>

<h2>5. 向第三方提供与委托</h2>
<p>除法令规定的情形外，未经本人同意，我们不会向第三方提供个人信息（如第 4 节所述，客户企业委托的信息会提供给该企业）。为运营本服务，我们委托以下服务商处理：</p>
<ul>
<li><b>Cloudflare, Inc.</b>（美国）：本服务的托管、数据库、文件存储、邮件发送、访问日志和访问统计（Cloudflare Web Analytics）。数据可能在美国及其他国家处理和保存。详见 <a href="${CF}" rel="noopener">Cloudflare 隐私政策</a>。</li>
<li><b>运营者使用的邮件服务</b>：试用申请的内容会通知到运营者的邮箱，并保存在该邮件服务中；也用于回复申请和咨询。</li>
</ul>
<p>本服务使用的字体和页面程序均由本服务自己的服务器提供。向外部发送的只有上述 Cloudflare Web Analytics（仅限网站页面）。我们不使用广告工具。</p>

<h2>6. Cookie 等</h2>
<p>本服务在浏览器中只保存以下两种 Cookie：</p>
<ul>
<li>名称以 <code>sf_</code> 开头：在签署页面记住「已通过口令验证」（HttpOnly，保存 24 小时）。</li>
<li><code>as_lang</code>：记住你在网站上选择的显示语言（保存 1 年）。</li>
</ul>
<p>两者都不用于广告、统计或跨站追踪。访问统计（Cloudflare Web Analytics）不使用 Cookie。此外，Cloudflare 可能出于安全需要设置 Cookie。</p>

<h2>7. 保存期限</h2>
<ul>
<li>试用申请：在审核和联系所需期间内保存，原则上自最后一次往来起 3 年内删除。</li>
<li>签署请求、已签署文件和操作记录：按照与客户企业的约定保存。已签署文件和操作记录作为签署的证据，以事后无法改写的方式保存。</li>
<li>访问日志：按照 Cloudflare 的设置，在短期内删除。</li>
</ul>

<h2>8. 安全管理</h2>
<p>我们采取了按公司隔离数据、通信加密、保护签署链接和口令、检测操作记录篡改等措施，防止个人信息泄露、丢失或损坏。</p>

<h2>9. 查阅、更正、删除等请求</h2>
<p>本人请求查阅、更正、补充、删除、停止使用其个人数据，停止向第三方提供，或查阅向第三方提供的记录时，我们会在确认本人身份后，依照法令及时处理。但已缔结合同的记录等依法或依与客户企业的约定必须保存的信息，可能无法删除。</p>

<h2>10. 联系方式</h2>
<p>关于个人信息处理的问题或请求，请联系 ${mail}。</p>

<h2>11. 修订</h2>
<p>我们可能因法令或本服务的变化修订本政策。重要变更会在本网站公告。</p>
`;

const termsJa = `
<p>この利用規約（以下「本規約」）は、Attention Alpha（以下「私たち」）が提供する電子契約サービス「Alpha Sign」（以下「本サービス」）の利用条件を定めるものです。本サービスを利用する会社・団体・個人事業主（以下「利用企業」）は、本規約に同意したうえで本サービスを利用するものとします。</p>

<h2>第1条（本サービス）</h2>
<p>本サービスは、利用企業が文書をアップロードし、署名する方に署名用リンクを送り、署名を集め、締結済みの文書と操作の記録を保管・提供する仕組みです。現在は Beta 版として提供しており、機能・仕様・料金は予告のうえ変更することがあります。</p>

<h2>第2条（申し込みと利用開始）</h2>
<ol>
<li>本サービスの利用は申請制です。私たちは申し込みの内容を確認し、利用を認める場合に API キーなどを発行します。</li>
<li>私たちは、理由を示さずに申し込みをお断りすることがあります。</li>
</ol>

<h2>第3条（API キーなどの管理）</h2>
<p>利用企業は、発行された API キー、Webhook の秘密鍵、暗証番号を自らの責任で管理し、第三者に知られないようにするものとします。これらを使った操作は、利用企業による操作とみなします。漏えいのおそれがある場合は、すぐに私たちにご連絡ください。</p>

<h2>第4条（料金）</h2>
<ol>
<li>料金は、本サービスのウェブサイトに掲載するか、利用企業に個別に通知した内容によります。Beta 期間中の料金は、個別にお知らせして合意した内容によります。</li>
<li>料金を変更する場合は、事前にお知らせします。</li>
</ol>

<h2>第5条（利用企業の責任）</h2>
<ol>
<li>署名する方が本人であることの確認、署名を依頼する文書の内容、契約が法的に有効に成立するための手続き（相手方への説明、書面の交付が必要な場合の対応などを含みます）は、利用企業の責任で行うものとします。</li>
<li>利用企業は、署名する方の個人情報を本サービスに登録するにあたり、法令に従って必要な通知や同意の取得を行うものとします。</li>
<li>暗証番号は、メール以外の方法で署名する方にお伝えください。</li>
</ol>

<h2>第6条（禁止事項）</h2>
<p>利用企業は、次の行為をしてはなりません。</p>
<ul>
<li>法令または公序良俗に反する行為、犯罪に関わる行為</li>
<li>第三者の権利を侵害する文書や、無関係な広告・勧誘を署名の依頼として送る行為</li>
<li>本サービスや他の利用企業の運営を妨げる行為、不正なアクセス、過大な負荷をかける行為</li>
<li>本サービスの脆弱性を、私たちの許可なく調査・利用する行為（発見した場合はお知らせください）</li>
<li>API キーなどを第三者に貸与・譲渡する行為</li>
</ul>

<h2>第7条（データの取り扱い）</h2>
<ol>
<li>利用企業がアップロードした文書と、署名の依頼に含まれる情報は、利用企業のものです。私たちは、本サービスの提供、障害対応、法令に基づく対応以外の目的では使用しません。</li>
<li>個人情報の取り扱いは、<a href="{{privacy}}">プライバシーポリシー</a>によります。</li>
<li>締結済みの文書と操作の記録は、署名の証拠として、後から書き換えられない形で保存します。</li>
</ol>

<h2>第8条（停止と解約）</h2>
<ol>
<li>私たちは、利用企業が本規約に違反した場合、または本サービスの安全を守るために必要な場合、事前の通知なく API キーを停止することがあります。</li>
<li>利用企業はいつでも、私たちに連絡して利用をやめることができます。利用終了後のデータの扱い（締結済み文書の引き渡しや削除の時期など）は、利用企業と協議して決めます。</li>
<li>私たちは、1か月前までにお知らせしたうえで、本サービスの提供を終了することがあります。その場合、締結済みの文書をダウンロードできる期間を設けます。</li>
</ol>

<h2>第9条（保証の否認）</h2>
<ol>
<li>本サービスは Beta 版であり、中断、遅延、不具合が起こることがあります。私たちは、本サービスが特定の目的に適合すること、常に利用できること、不具合がないことを保証しません。</li>
<li>本サービスを使って締結した契約の法的な効力、証拠としての力、特定の法令（電子帳簿保存法などを含みます）の要件を満たすことは、私たちが保証するものではありません。</li>
<li>メールの送信結果は、送信サービスが受け付けたことを示すもので、相手に届いたことを保証するものではありません。</li>
</ol>

<h2>第10条（責任の制限）</h2>
<p>私たちが利用企業に損害を与えた場合、私たちの故意または重大な過失による場合を除き、私たちの責任は、損害が生じた月の前 12 か月に利用企業が私たちに支払った料金の総額を上限とします。</p>

<h2>第11条（規約の変更）</h2>
<p>私たちは、本規約を変更することがあります。変更する場合は、変更の内容と効力が生じる日を、その日より前に本サービスのウェブサイトまたはメールでお知らせします。</p>

<h2>第12条（準拠法と管轄）</h2>
<p>本規約は日本法に従って解釈されます。本サービスに関して紛争が生じた場合は、東京地方裁判所を第一審の専属的合意管轄裁判所とします。</p>

<h2>運営者とお問い合わせ</h2>
<p>本サービスは個人が運営しています。運営者の氏名・住所などの情報は、ご請求があれば遅滞なくお知らせします。お問い合わせは ${mail} までご連絡ください。</p>
`;

const termsEn = `
<p>These Terms of Use (“Terms”) set out the conditions for using the e-signature service “Alpha Sign” (“the Service”) provided by Attention Alpha (“we”). Companies, organizations and sole proprietors that use the Service (“customers”) use it on agreeing to these Terms.</p>

<h2>Article 1 (The Service)</h2>
<p>The Service lets customers upload documents, send signing links to signers, collect signatures, and store and provide signed documents and action records. It is currently offered as a beta; features, specifications and prices may change with notice.</p>

<h2>Article 2 (Application and start of use)</h2>
<ol>
<li>Use of the Service is by application. We review each application and, if we approve it, issue API keys and other credentials.</li>
<li>We may decline an application without giving reasons.</li>
</ol>

<h2>Article 3 (Managing API keys)</h2>
<p>Customers are responsible for keeping their API keys, webhook secrets and passcodes safe and out of the hands of third parties. Actions performed with them are deemed to be the customer's own. If you suspect a leak, contact us immediately.</p>

<h2>Article 4 (Fees)</h2>
<ol>
<li>Fees are as published on the Service's website or as notified individually to the customer. During the beta, fees are as individually notified and agreed.</li>
<li>We will give notice in advance before changing fees.</li>
</ol>

<h2>Article 5 (Customer responsibilities)</h2>
<ol>
<li>Customers are responsible for verifying signers' identity, for the content of the documents they send, and for the steps required for a contract to be legally valid (including explanations to the other party and any delivery of paper documents required by law).</li>
<li>When registering signers' personal information in the Service, customers must give any notices and obtain any consents required by law.</li>
<li>Please tell signers their passcode by a means other than email.</li>
</ol>

<h2>Article 6 (Prohibited acts)</h2>
<p>Customers must not:</p>
<ul>
<li>act against laws or public order, or engage in anything related to crime;</li>
<li>send, as signing requests, documents that infringe others' rights, or unrelated advertising or solicitation;</li>
<li>disrupt the Service or other customers, access it without authorization, or place an excessive load on it;</li>
<li>probe or exploit vulnerabilities in the Service without our permission (please tell us if you find one);</li>
<li>lend or transfer API keys or other credentials to third parties.</li>
</ul>

<h2>Article 7 (Data)</h2>
<ol>
<li>Documents uploaded by a customer and the information in its signing requests belong to the customer. We use them only to provide the Service, to handle incidents and to comply with law.</li>
<li>Personal information is handled under our <a href="{{privacy}}">privacy policy</a>.</li>
<li>Signed documents and action records are stored, as evidence of signing, in a form that cannot later be altered.</li>
</ol>

<h2>Article 8 (Suspension and termination)</h2>
<ol>
<li>We may suspend a customer's API keys without prior notice if the customer breaches these Terms or if needed to protect the Service.</li>
<li>Customers may stop using the Service at any time by contacting us. What happens to data afterwards (such as handing over signed documents and when data is deleted) will be agreed with the customer.</li>
<li>We may end the Service with at least one month's notice. In that case we will provide a period during which signed documents can be downloaded.</li>
</ol>

<h2>Article 9 (Disclaimer)</h2>
<ol>
<li>The Service is a beta and may be interrupted, delayed or faulty. We do not warrant that it is fit for any particular purpose, always available or free of defects.</li>
<li>We do not warrant the legal effect or evidential value of contracts concluded through the Service, or that they meet the requirements of any particular law (including Japan's Electronic Bookkeeping Act).</li>
<li>An email “sent” status means the sending service accepted the message; it does not guarantee delivery.</li>
</ol>

<h2>Article 10 (Limitation of liability)</h2>
<p>Except in cases of our intent or gross negligence, our liability for any damage to a customer is limited to the total fees the customer paid us in the 12 months before the month in which the damage occurred.</p>

<h2>Article 11 (Changes to these Terms)</h2>
<p>We may change these Terms. Before a change takes effect, we will announce its content and effective date on the Service's website or by email.</p>

<h2>Article 12 (Governing law and jurisdiction)</h2>
<p>These Terms are governed by the laws of Japan. The Tokyo District Court has exclusive jurisdiction in the first instance over any dispute relating to the Service.</p>

<h2>Operator and contact</h2>
<p>The Service is run by an individual. We will promptly provide the operator's name, address and other details on request. Contact: ${mail}.</p>
`;

const termsZh = `
<p>本用户条款（以下称「本条款」）规定了使用 Attention Alpha（以下称「我们」）提供的电子签约服务「Alpha Sign」（以下称「本服务」）的条件。使用本服务的公司、团体及个体经营者（以下称「客户企业」）在同意本条款后使用本服务。</p>

<h2>第 1 条（本服务）</h2>
<p>本服务供客户企业上传文件、向签署人发送签署链接、收集签名，并保存和提供已签署的文件与操作记录。目前以 Beta 版提供，功能、规格和价格可能在事先通知后变更。</p>

<h2>第 2 条（申请与开始使用）</h2>
<ol>
<li>本服务采用申请制。我们审核申请内容，同意使用时发放 API 密钥等。</li>
<li>我们可能不说明理由而拒绝申请。</li>
</ol>

<h2>第 3 条（API 密钥等的管理）</h2>
<p>客户企业应自行负责妥善保管所发放的 API 密钥、Webhook 密钥和口令，不让第三方知悉。使用这些信息进行的操作，视为客户企业本身的操作。如有泄露风险，请立即联系我们。</p>

<h2>第 4 条（费用）</h2>
<ol>
<li>费用以本服务网站上公布的内容或单独通知客户企业的内容为准。Beta 期间的费用以单独通知并经双方同意的内容为准。</li>
<li>变更费用时，我们会事先通知。</li>
</ol>

<h2>第 5 条（客户企业的责任）</h2>
<ol>
<li>确认签署人是否为本人、所发送文件的内容，以及为使合同依法有效成立所需的手续（包括向对方说明、法律要求交付书面文件时的处理等），由客户企业负责。</li>
<li>客户企业在本服务中登记签署人的个人信息时，应依照法令进行必要的告知或取得同意。</li>
<li>请通过邮件以外的方式告知签署人口令。</li>
</ol>

<h2>第 6 条（禁止事项）</h2>
<p>客户企业不得进行以下行为：</p>
<ul>
<li>违反法令或公序良俗的行为、与犯罪相关的行为；</li>
<li>以签署请求的形式发送侵犯他人权利的文件，或无关的广告、推销；</li>
<li>妨碍本服务或其他客户企业运营、未经授权访问、造成过大负荷的行为；</li>
<li>未经我们许可调查或利用本服务漏洞的行为（如发现漏洞，请告知我们）；</li>
<li>将 API 密钥等出借或转让给第三方的行为。</li>
</ul>

<h2>第 7 条（数据的处理）</h2>
<ol>
<li>客户企业上传的文件和签署请求中包含的信息归客户企业所有。我们仅为提供本服务、处理故障和依法应对而使用。</li>
<li>个人信息的处理依照<a href="{{privacy}}">隐私政策</a>。</li>
<li>已签署的文件和操作记录作为签署证据，以事后无法改写的方式保存。</li>
</ol>

<h2>第 8 条（停用与解约）</h2>
<ol>
<li>客户企业违反本条款，或为保护本服务安全所必要时，我们可能不经事先通知停用其 API 密钥。</li>
<li>客户企业可以随时联系我们停止使用。停止使用后的数据处理（如已签署文件的交付和删除时间等）与客户企业协商决定。</li>
<li>我们可能在至少提前一个月通知后终止本服务。届时会留出可下载已签署文件的期间。</li>
</ol>

<h2>第 9 条（免责声明）</h2>
<ol>
<li>本服务为 Beta 版，可能出现中断、延迟或故障。我们不保证本服务适合特定目的、始终可用或没有缺陷。</li>
<li>我们不保证通过本服务缔结的合同的法律效力、证据效力，也不保证其满足特定法令（包括日本《电子账簿保存法》等）的要求。</li>
<li>邮件「已发送」只表示发信服务已受理，不保证对方已收到。</li>
</ol>

<h2>第 10 条（责任限制）</h2>
<p>除我们存在故意或重大过失的情形外，我们对客户企业造成损害时的责任，以损害发生月份之前 12 个月内客户企业向我们支付的费用总额为上限。</p>

<h2>第 11 条（条款的变更）</h2>
<p>我们可能变更本条款。变更时，会在生效日之前通过本服务网站或邮件公告变更内容和生效日期。</p>

<h2>第 12 条（准据法与管辖）</h2>
<p>本条款依日本法律解释。因本服务发生纠纷时，以东京地方法院为第一审专属合意管辖法院。</p>

<h2>运营者与联系方式</h2>
<p>本服务由个人运营。如有请求，我们会及时告知运营者的姓名、地址等信息。联系方式：${mail}。</p>
`;

export const PRIVACY: Record<Lang, LegalDoc> = {
  ja: { title: "プライバシーポリシー — Alpha Sign", h1: "プライバシーポリシー", updated: "制定日：2026年11月29日", body: privacyJa },
  en: { title: "Privacy policy — Alpha Sign", h1: "Privacy policy", updated: "Effective: November 29, 2026", body: privacyEn },
  zh: { title: "隐私政策 — Alpha Sign", h1: "隐私政策", updated: "制定日期：2026年11月29日", body: privacyZh },
};
export const TERMS: Record<Lang, LegalDoc> = {
  ja: { title: "利用規約 — Alpha Sign", h1: "利用規約", updated: "制定日：2026年11月29日", body: termsJa },
  en: { title: "Terms of use — Alpha Sign", h1: "Terms of use", updated: "Effective: November 29, 2026", body: termsEn },
  zh: { title: "用户条款 — Alpha Sign", h1: "用户条款", updated: "制定日期：2026年11月29日", body: termsZh },
};
