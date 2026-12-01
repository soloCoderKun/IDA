// Research page, privacy policy and terms (zh / ja / en). Japanese is authoritative for legal texts.
// Trusted HTML. Keep the privacy policy in sync with migrations/ and src/worker.js.
import { BRAND, CONTACT_EMAIL } from "./config.js";

export const LEGAL_UPDATED = "2026-12-01";
const mail = `<a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>`;

const REFS = [
  {
    cite: "Connelly, B. S., &amp; Ones, D. S. (2010). An other perspective on personality: Meta-analytic integration of observers' accuracy and predictive validity. <i>Psychological Bulletin, 136</i>(6), 1092–1122.",
    doi: "10.1037/a0021212",
  },
  {
    cite: "Oh, I.-S., Wang, G., &amp; Mount, M. K. (2011). Validity of observer ratings of the five-factor model of personality traits: A meta-analysis. <i>Journal of Applied Psychology, 96</i>(4), 762–773.",
    doi: "10.1037/a0021832",
  },
  {
    cite: "Vazire, S. (2010). Who knows what about a person? The self–other knowledge asymmetry (SOKA) model. <i>Journal of Personality and Social Psychology, 98</i>(2), 281–300.",
    doi: "10.1037/a0017908",
  },
];
const refList = `<ol class="refs">${REFS.map((r) => `<li>${r.cite} <a href="https://doi.org/${r.doi}" rel="noopener" target="_blank">doi:${r.doi}</a></li>`).join("")}</ol>`;

export const RESEARCH = {
  zh: {
    sections: [
      ["朋友看到的，有时比你自己更准", "Connelly 和 Ones（2010）对他人评价的人格研究做了元分析（汇总了 263 个独立样本、4 万多人）。他们发现：在预测学业成绩和工作表现时，他人评价的预测力明显高于自评，而且在自评之外还有额外的预测力。评价者和被评价者的关系越亲密，评价越准——单纯见面次数多只带来小幅提升，真正的提升来自亲密程度。"],
      ["工作表现：他人评价能补充自评", "Oh、Wang 和 Mount（2011）的元分析显示，由他人评价的大五人格特质，比自评更能预测整体工作表现；他人评价在自评之外还有明显的增量效度，而反过来自评对他人评价则没有。"],
      ["但有些事，只有你自己最清楚", "Vazire（2010）提出了「自我—他人知识不对称」（SOKA）模型：对于不容易从外部观察到的特质（例如神经质、焦虑这类内心状态），自己比别人判断得更准；对于评价色彩强的特质（例如聪明、才智），朋友反而比自己判断得更准；外向性这类特质，自己和他人的判断准确度差不多。"],
      ["这对本服务意味着什么", "没有哪个视角是「标准答案」。自己的视角能看到内心，朋友的视角能看到你在别人眼中的样子。本服务把两者并排显示，是为了给你一个有趣的、多一个角度的自我了解机会。<br><br>需要说明：本服务的题目和场景卡都是为娱乐设计的，称号也是玩笑性质的标签，没有经过上述研究所用量表那样的信效度检验；16 型人格本身也只是一种便于理解的分类方式。结果仅供娱乐与自我了解，不是心理诊断。"],
    ],
    refsTitle: "参考文献",
  },
  ja: {
    sections: [
      ["友だちのほうが正確なこともある", "Connelly と Ones（2010）は、他者評価によるパーソナリティ研究をメタ分析しました（263の独立したサンプル、4万人以上）。その結果、学業成績や仕事の成果を予測するうえで、他者評価は自己評価よりも明らかに高い予測力を持ち、自己評価に上乗せする予測力もあることがわかりました。また、評価の正確さを大きく高めるのは相手との親密さで、単に会う回数が多いだけでは小さな向上にとどまりました。"],
      ["仕事の成果：他者評価は自己評価を補う", "Oh、Wang、Mount（2011）のメタ分析では、他者が評価したビッグファイブ特性は、自己評価よりも全体的な仕事の成果をよく予測しました。他者評価には自己評価を上回る増分妥当性がありましたが、その逆はありませんでした。"],
      ["でも、自分にしかわからないこともある", "Vazire（2010）は「自己－他者の知識の非対称性（SOKA）モデル」を提唱しました。外から観察しにくい特性（神経症傾向や不安のような内面の状態）は本人のほうが正確に判断でき、評価的な意味合いの強い特性（知性など）は友だちのほうが正確に判断できる、というものです。外向性に関わる特性は、誰の視点でも同じくらいの正確さでした。"],
      ["このサービスにとっての意味", "どちらかの視点が「正解」というわけではありません。自分の視点は内面を、友だちの視点は周りから見たあなたをとらえます。本サービスはその二つを並べて、楽しみながら自分を別の角度から知るきっかけをつくります。<br><br>なお、本サービスの質問やシーンカードは娯楽用に作ったもので（称号も冗談まじりのラベルです）、上記の研究で使われた尺度のような信頼性・妥当性の検証は受けていません。16タイプもわかりやすく分類するための枠組みにすぎません。結果は娯楽と自己理解のためのもので、心理診断ではありません。"],
    ],
    refsTitle: "参考文献",
  },
  en: {
    sections: [
      ["Sometimes friends see you more accurately", "Connelly and Ones (2010) meta-analysed research on personality ratings made by other people (263 independent samples, more than 44,000 people). In predicting academic achievement and job performance, ratings by others were substantially more valid than self-ratings and added prediction beyond them. Accuracy rose with closeness: seeing someone more often helped a little, but real gains came from intimacy."],
      ["Job performance: others' ratings add to self-ratings", "In a meta-analysis by Oh, Wang and Mount (2011), observer ratings of the Big Five predicted overall job performance better than self-reports. Observer ratings added meaningful prediction over self-reports of the same traits, but not the other way around."],
      ["But some things only you know", "Vazire (2010) proposed the self–other knowledge asymmetry (SOKA) model: for traits that are hard to observe from outside (such as neuroticism and inner states like anxiety), you judge yourself more accurately than others do; for strongly evaluative traits (such as intellect), friends judge you more accurately than you do. For extraversion-related traits, all perspectives were about equally accurate."],
      ["What this means here", "Neither view is “the right answer.” Your own view sees the inside; your friends' view sees how you come across. This service puts both side by side as a fun way to see yourself from one more angle.<br><br>To be clear: our questions and scene cards were written for fun (and the titles are tongue-in-cheek labels), and have not been validated the way the instruments in these studies were. The 16 types are just an easy-to-grasp way of sorting. Results are for fun and self-reflection only and are not a psychological assessment."],
    ],
    refsTitle: "References",
  },
};
for (const l of Object.keys(RESEARCH)) RESEARCH[l].refsHtml = refList;

export const PRIVACY = {
  ja: {
    lead: `「${BRAND.ja.name}」（以下「本サービス」）は、自分で行う性格タイプ診断（シーンカードによるインタラクティブ版と、質問紙のスタンダード版）と、友だちが匿名で行う診断・予想を比べて楽しむサービスです。本サービスで取り扱う情報と、その扱い方を以下に定めます。`,
    sections: [
      ["運営者", `本サービスは Attention Alpha（現在は個人による運営）が提供しています。運営者の氏名・所在地などの情報は、ご請求があれば遅滞なくお知らせします。お問い合わせ先：${mail}`],
      ["アカウントは不要です", "本サービスには会員登録やログインはありません。氏名・電話番号などの連絡先は求めません。"],
      ["自分で診断するときに保存する情報", "<ul><li>入力したニックネーム（招待リンクを開いた友だちに表示されます）</li><li>回答（スタンダード版は質問紙の回答から計算した4つの軸のスコアと選んだ3つの言葉、インタラクティブ版は各シーンカードで選んだ選択肢）、そこから計算したタイプ、表示言語、作成日時</li><li>自分のページの鍵（リンクに含まれるランダムな文字列）のハッシュ値。鍵そのものはサーバーに保存しません</li><li>任意で登録したメールアドレス（新しい回答のお知らせのためだけに使います。現在は保存のみで、送信は行っていません）</li></ul>"],
      ["友だちとして回答するときに保存する情報", "<ul><li>選んだ関係（友だち・同僚・家族・パートナー）、回答（スタンダード版は4つの軸のスコアと選んだ3つの言葉、インタラクティブ版は予想した選択肢と相性度）、回答日時</li><li>「いちばんわかってる人ランキング」への掲載を自分で選んだ場合のみ、入力したニックネーム（診断を依頼した人に、相性度とともに表示されます）</li><li>同じブラウザから同じ人に二重に回答できないようにするための、ブラウザごとのランダムな識別子のハッシュ値</li></ul>氏名や連絡先は求めず、自由記述欄もありません。診断を依頼した人に見えるのは2人以上の回答の集計だけで（ランキングに自分で掲載した人を除く）、個々の回答や回答者が誰かは表示しません。ただし、回答者が少ない場合や、新しい回答の前後で結果を見比べた場合などには、集計から個々の回答がある程度推測できる可能性があります。"],
      ["IP アドレスと利用回数の制限", "不正利用を防ぐため、1日あたりの利用回数を制限しています。そのために IP アドレスを、秘密の値（ソルト）と日付を加えてハッシュ化した値だけを保存します。IP アドレスそのものは保存せず、日付が変わると別の値になるため、日をまたいで同じ人を追跡することはできません。"],
      ["研究への協力（任意）", "自分のページで「匿名の研究に協力する」を選んだ場合に限り、レポートが開いた後（2人以上の回答が集まった後）に、次の集計を研究用に保存します：診断の種類（インタラクティブ版・スタンダード版）、表示言語、回答者数、自分のタイプと友だちから見たタイプ、4つの軸の自己評価スコアと友だちの平均スコア（5点刻みに丸めた値）、フィルター指数、平均の相性度・一致度、更新日。ニックネーム、メールアドレス、友だち一人ひとりの回答は含みません。自己評価と他者評価の差の傾向を調べ、サービスの改善や、個人が特定されない統計の公表に使います。初期設定は不参加です。協力をやめると、その時点でこのデータを削除します。"],
      ["利用状況の集計", "サービス改善のため、診断の作成数、招待リンクが開かれた回数、回答数、回答した人が自分でも診断を始めた割合などを、日ごとの件数としてだけ集計します。個人を識別する情報は含みません。"],
      ["Cookie", "次の Cookie を使います。いずれも本サービスの機能のためのもので、広告やトラッキングには使いません。<ul><li>fr_lang：選んだ表示言語</li><li>fr_owner：自分のページに戻るための鍵</li><li>fr_r：同じ人への二重回答を防ぐためのランダムな識別子</li><li>fr_rated：回答済みのページの一覧（このブラウザ内のみ）</li><li>fr_ref：回答のあと自分でも診断を始めたかどうかを集計するため、直前に回答したページ</li></ul>"],
      ["保存先と委託先", "本サービスは Cloudflare, Inc. のインフラ（Cloudflare Workers、D1 データベース）上で動いており、データは Cloudflare に保存されます。Cloudflare は、セキュリティと運用のために技術的なアクセスログ（IP アドレスを含む）を、同社のプライバシーポリシーに従って処理することがあります。ページの閲覧数などを集計するため Cloudflare Web Analytics を使う場合があります（Cookie を使わず、個人を識別しません）。フォントは自社サーバーから配信しており、外部のフォントサービスや広告・解析ツールには接続しません。"],
      ["保存期間と削除", "<ul><li>自分のページ（自己診断・友だちの回答を含む）：自分のページの「削除」ボタンでいつでも完全に削除できます。最後の利用から12か月が過ぎたページは自動的に削除します。</li><li>メールアドレス：自分のページからいつでも削除できます。</li><li>研究用の集計：自分のページで協力をやめる、またはページを削除すると、すぐに削除します。</li><li>利用回数の記録（ハッシュ値）：最長2日程度で削除します。</li><li>日ごとの集計：個人を含まない件数のため、期限を定めず保存します。</li></ul>"],
      ["第三者への提供", "法令にもとづく場合を除き、取得した情報を第三者に提供・販売することはありません。"],
      ["開示・訂正・削除のご請求", `ご自身の情報の開示・訂正・削除をご希望の場合は、${mail} までご連絡ください。友だちとしての回答は匿名で保存しているため、個別に特定できない場合があります。`],
      ["改定", "本ポリシーは必要に応じて改定することがあります。重要な変更はこのページでお知らせします。"],
    ],
  },
  zh: {
    lead: `「${BRAND.zh.name}」（以下简称「本服务」）让你先自测性格类型（场景卡互动版或问卷标准版），再请朋友匿名替你测或猜你的选择，并对比两者。本政策说明本服务处理哪些信息，以及如何处理。`,
    sections: [
      ["运营者", `本服务由 Attention Alpha（目前为个人运营）提供。运营者的姓名、地址等信息，如有请求将及时告知。联系方式：${mail}`],
      ["无需注册账号", "本服务没有注册和登录，不要求你提供姓名、电话等联系方式。"],
      ["自测时保存的信息", "<ul><li>你输入的昵称（会显示给打开邀请链接的朋友）</li><li>你的作答（标准版为根据问卷计算出的四个维度分数和你选的 3 个词，互动版为每张场景卡选择的选项）、由此计算出的类型、显示语言、创建时间</li><li>「我的页面」钥匙（链接中的随机字符串）的哈希值；钥匙本身不会保存在服务器上</li><li>你自愿填写的邮箱（只用于通知新的回答；目前只保存，不发送邮件）</li></ul>"],
      ["作为朋友回答时保存的信息", "<ul><li>你选的关系（朋友、同事、家人、伴侣）、作答（标准版为四个维度分数和 3 个词，互动版为你猜的选项和默契度）、回答时间</li><li>仅当你主动选择上「最懂 TA 榜」时，你填写的昵称（会连同默契度显示给发起测试的人）</li><li>为防止同一浏览器重复回答同一人而使用的、随机浏览器标识的哈希值</li></ul>我们不要求姓名或联系方式，也没有自由填写栏。发起测试的人只能看到 2 人以上回答的汇总（主动上榜者除外），不会显示单条回答或回答者是谁。但在回答人数很少、或对比新回答前后的结果时，可能在一定程度上从汇总推测出单条回答。"],
      ["IP 地址与次数限制", "为防止滥用，我们限制每天的使用次数。为此只保存把 IP 地址加上秘密值（盐）和日期后计算出的哈希值，不保存 IP 地址本身；日期一变哈希值就不同，因此无法跨日追踪同一个人。"],
      ["参加研究（可选）", "仅当你在「我的页面」选择「我同意参加匿名研究」时，我们会在报告解锁后（收到 2 份以上回答后）为研究保存以下汇总：测试类型（互动版或标准版）、显示语言、回答人数、你的自评类型和朋友眼中的类型、四个维度的自评分数和朋友平均分数（取整到 5 分）、差异指数、平均默契度或吻合度、更新日期。不含昵称、邮箱，也不含任何一位朋友的单条回答。用于研究自评与他评差异的规律、改进服务，以及发布无法识别个人的统计结果。默认不参加；退出后立即删除这些数据。"],
      ["使用情况统计", "为改进服务，我们只按天统计件数：自测数、邀请链接打开次数、回答数、回答者自己也开始测试的比例等。不含可识别个人的信息。"],
      ["Cookie", "我们使用以下 Cookie，均用于本服务的功能，不用于广告或跟踪：<ul><li>fr_lang：你选择的显示语言</li><li>fr_owner：回到「我的页面」的钥匙</li><li>fr_r：防止重复回答同一人的随机标识</li><li>fr_rated：已回答过的页面列表（仅在本浏览器内）</li><li>fr_ref：为统计「回答后是否自己也开始测试」而记录的、最近回答过的页面</li></ul>"],
      ["存储与委托方", "本服务运行在 Cloudflare, Inc. 的基础设施（Cloudflare Workers、D1 数据库）上，数据保存在 Cloudflare。Cloudflare 可能出于安全和运维目的，按其隐私政策处理技术访问日志（含 IP 地址）。我们可能使用 Cloudflare Web Analytics 统计页面浏览量（不使用 Cookie，不识别个人）。字体由我们自己的服务器提供，不连接外部字体服务或广告、分析工具。"],
      ["保存期限与删除", "<ul><li>「我的页面」（含自测结果和朋友的回答）：可随时用页面上的「删除」按钮永久删除；超过 12 个月未使用的页面会自动删除。</li><li>邮箱：可随时在「我的页面」删除。</li><li>研究用汇总：在「我的页面」退出研究或删除页面后立即删除。</li><li>次数限制记录（哈希值）：最长约 2 天后删除。</li><li>按天统计：只是不含个人信息的件数，不设期限保存。</li></ul>"],
      ["向第三方提供", "除法律要求外，我们不会向第三方提供或出售所获得的信息。"],
      ["查询、更正与删除", `如需查询、更正或删除你的信息，请联系 ${mail}。作为朋友的回答是匿名保存的，可能无法单独识别。`],
      ["修订", "本政策可能根据需要修订，重要变更会在本页公告。"],
    ],
  },
  en: {
    lead: `${BRAND.en.name} (“the service”) lets you rate your own personality type (interactive scene cards or a classic questionnaire), have friends rate you or guess your picks anonymously, and compare the two. This policy explains what information the service handles and how.`,
    sections: [
      ["Operator", `The service is provided by Attention Alpha (currently operated by an individual). The operator's name and address will be disclosed without delay on request. Contact: ${mail}`],
      ["No account needed", "There is no sign-up or login. We don't ask for your name, phone number or other contact details."],
      ["What we store when you rate yourself", "<ul><li>Your nickname (shown to friends who open your invite link)</li><li>Your answers (classic: four dimension scores computed from the questionnaire and the 3 words you chose; interactive: the option you picked on each scene card), the type computed from them, your language and the creation time</li><li>A hash of your page key (the random string in your private link); the key itself is not stored on our server</li><li>Your email address, if you choose to give it (used only to tell you about new answers; for now it is only stored, and no email is sent)</li></ul>"],
      ["What we store when you rate a friend", "<ul><li>The relationship you chose (friend, colleague, family, partner), your answers (classic: four dimension scores and 3 words; interactive: your guesses and the resulting match rate), and the time</li><li>Only if you choose to join the “who knows them best” board: the nickname you enter (shown to the person with your match rate)</li><li>A hash of a random per-browser identifier, so the same browser can't rate the same person twice</li></ul>We don't ask for names or contact details, and there is no free-text field. The person who asked only sees combined results once at least 2 people have answered (except people who chose to join the board), never an individual answer or who gave it. However, when few people have answered, or by comparing results before and after a new answer, an individual answer may be partly inferable from the totals."],
      ["IP addresses and rate limits", "To prevent abuse, we limit daily usage. For this we store only a hash of your IP address combined with a secret value (salt) and the date. The IP address itself is never stored, and because the hash changes every day, it can't be used to follow anyone across days."],
      ["Research (optional)", "Only if you choose \"Join the anonymous research\" on your page, once your report unlocks (two or more answers) we keep this summary for research: test type (interactive or standard), display language, number of answers, your own type and the type friends see, the four self-rated dimension scores and the friends' average scores (rounded to 5), the gap index, the average match or agreement, and the date it was updated. No nickname, no email and no single friend's answers. We use it to study how self- and other-ratings differ, to improve the service, and to publish statistics that cannot identify anyone. You are out by default; leaving deletes this data at once."],
      ["Usage statistics", "To improve the service we count, per day only: pages created, invite links opened, answers given, and how often someone who answered goes on to start their own test. These counts contain nothing that identifies a person."],
      ["Cookies", "We use these cookies, all for the service itself and never for advertising or tracking:<ul><li>fr_lang: your chosen language</li><li>fr_owner: your key back to your page</li><li>fr_r: a random identifier that prevents rating the same person twice</li><li>fr_rated: pages you've already rated (kept in this browser only)</li><li>fr_ref: the page you last rated, so we can count whether people who answer go on to start their own test</li></ul>"],
      ["Where data is stored", "The service runs on Cloudflare, Inc. infrastructure (Cloudflare Workers, D1 database), and data is stored with Cloudflare. Cloudflare may process technical access logs (including IP addresses) for security and operations under its own privacy policy. We may use Cloudflare Web Analytics to count page views (no cookies, no personal identification). Fonts are served from our own server; we don't connect to external font services or to advertising or analytics tools."],
      ["Retention and deletion", "<ul><li>Your page (including your answers and your friends' answers): delete it permanently at any time with the Delete button on your page. Pages unused for 12 months are deleted automatically.</li><li>Email address: remove it from your page at any time.</li><li>Research summary: deleted at once when you leave the research or delete your page.</li><li>Rate-limit records (hashes): deleted after about 2 days.</li><li>Daily counts: kept indefinitely, as they contain no personal data.</li></ul>"],
      ["Sharing with third parties", "Except where required by law, we never provide or sell the information we collect to third parties."],
      ["Access, correction and deletion", `To access, correct or delete your information, contact ${mail}. Answers given as a friend are stored anonymously and may not be individually identifiable.`],
      ["Changes", "We may update this policy as needed and will announce important changes on this page."],
    ],
  },
};

export const TERMS = {
  ja: {
    lead: `この利用規約は、「${BRAND.ja.name}」（以下「本サービス」）の利用条件を定めるものです。本サービスを利用した時点で、本規約に同意したものとみなします。`,
    sections: [
      ["サービスの性質", "本サービスは娯楽と自己理解のためのもので、医学的・心理学的な診断、カウンセリング、採用や人事の判断材料を提供するものではありません。結果をもとにした判断は、ご自身の責任で行ってください。"],
      ["商標について", "本サービスは MBTI に似た16タイプの枠組みを使っていますが、The Myers-Briggs Company およびその関係者とは一切関係がなく、承認・提携を受けたものでもありません。MBTI、Myers-Briggs、Myers-Briggs Type Indicator は同社の登録商標です。"],
      ["禁止事項", "<ul><li>他人になりすますニックネームの使用、他人を傷つける・おとしめる目的での利用</li><li>回答の水増し、自動化ツールによる大量アクセスなど、本サービスの運営を妨げる行為</li><li>法令や公序良俗に反する行為</li></ul>禁止事項に当たると判断した場合、運営者は予告なくページを削除することがあります。"],
      ["自分のページの鍵の管理", "自分のページのリンクは、結果を見るための唯一の鍵です。他人に知られないよう管理してください。リンクの紛失や漏えいによって生じた不利益について、運営者は責任を負いません。"],
      ["サービスの変更・停止", "運営者は、事前の告知なく本サービスの内容を変更し、または提供を停止・終了することがあります。"],
      ["免責", "運営者は、本サービスの正確性・完全性・有用性を保証しません。本サービスの利用によって生じた損害について、運営者の故意または重大な過失による場合を除き、責任を負いません。"],
      ["準拠法と管轄", "本規約は日本法に準拠し、本サービスに関する紛争は東京地方裁判所を第一審の専属的合意管轄裁判所とします。"],
      ["お問い合わせ", `${mail}`],
    ],
  },
  zh: {
    lead: `本条款规定了「${BRAND.zh.name}」（以下简称「本服务」）的使用条件。开始使用本服务，即视为你同意本条款。`,
    sections: [
      ["服务性质", "本服务仅供娱乐与自我了解，不提供医学或心理学诊断、心理咨询，也不应作为招聘、人事判断的依据。基于结果所做的决定，由你自行负责。"],
      ["关于商标", "本服务使用类似 MBTI 的 16 型人格框架，但与 The Myers-Briggs Company 及其关联方没有任何关系，也未获其认可或授权。MBTI、Myers-Briggs、Myers-Briggs Type Indicator 是该公司的注册商标。"],
      ["禁止行为", "<ul><li>使用冒充他人的昵称，或以伤害、贬低他人为目的使用本服务</li><li>刷回答、用自动化工具大量访问等妨碍本服务运营的行为</li><li>违反法律法规或公序良俗的行为</li></ul>如判断存在禁止行为，运营者可能不经通知删除相关页面。"],
      ["「我的页面」钥匙的管理", "「我的页面」的链接是查看结果的唯一钥匙，请妥善保管，不要让他人知道。因链接丢失或泄露造成的损失，运营者不承担责任。"],
      ["服务的变更与停止", "运营者可能不经事先通知变更本服务内容，或暂停、终止提供本服务。"],
      ["免责", "运营者不保证本服务的准确性、完整性或有用性。除运营者故意或重大过失外，对因使用本服务造成的损失不承担责任。"],
      ["适用法律与管辖", "本条款适用日本法律。与本服务有关的争议，以东京地方法院为第一审专属协议管辖法院。"],
      ["联系方式", `${mail}`],
    ],
  },
  en: {
    lead: `These terms set out the conditions for using ${BRAND.en.name} (“the service”). By using the service, you agree to these terms.`,
    sections: [
      ["What the service is", "The service is for fun and self-reflection. It does not provide medical or psychological diagnosis or counselling, and must not be used for hiring or HR decisions. Any decision you make based on the results is your own responsibility."],
      ["Trademarks", "The service uses a 16-type framework similar to MBTI but is not affiliated with, endorsed by or licensed by The Myers-Briggs Company or its affiliates. MBTI, Myers-Briggs and Myers-Briggs Type Indicator are its registered trademarks."],
      ["What you must not do", "<ul><li>Use a nickname that impersonates someone else, or use the service to hurt or demean anyone</li><li>Inflate answers, send automated bulk traffic, or otherwise interfere with the service</li><li>Break the law or act against public order and morals</li></ul>If we judge that these terms have been broken, we may delete the page without notice."],
      ["Keeping your page key safe", "The link to your page is the only key to your results. Keep it private. We are not responsible for any loss caused by a lost or leaked link."],
      ["Changes and discontinuation", "We may change, suspend or end the service without prior notice."],
      ["Disclaimer", "We make no guarantee that the service is accurate, complete or useful. Except in cases of our intent or gross negligence, we are not liable for any damage arising from your use of the service."],
      ["Governing law and jurisdiction", "These terms are governed by the laws of Japan. The Tokyo District Court has exclusive jurisdiction in the first instance over any dispute relating to the service."],
      ["Contact", `${mail}`],
    ],
  },
};
