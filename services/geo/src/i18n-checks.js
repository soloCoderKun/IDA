// Check texts in en / ja / zh: title, why it matters, how to fix, and a detail line built from the findings.
// why / how are trusted HTML (our copy). detail(d) receives already-escaped values.

const list = (a, sep = ", ") => (a && a.length ? a.join(sep) : "");

export const CHECK_TEXT = {
  // ---------------- access ----------------
  ai_search: {
    en: {
      title: "AI search & answer bots are allowed",
      why: "OAI-SearchBot, ChatGPT-User, Claude-SearchBot and PerplexityBot fetch pages live to answer questions and cite sources. If robots.txt blocks them, you cannot be quoted in ChatGPT search, Claude or Perplexity answers.",
      how: "In <code>/robots.txt</code>, remove the <code>Disallow</code> for these bots, or add an explicit group:<pre>User-agent: OAI-SearchBot\nUser-agent: ChatGPT-User\nUser-agent: Claude-SearchBot\nUser-agent: PerplexityBot\nAllow: /</pre>",
      detail: (d) => d.robots === "error" ? "robots.txt returned an error or could not be read — many crawlers then treat the whole site as off-limits." : d.blocked.length ? `Blocked: ${list(d.blocked)}` : d.robots === "missing" ? "No robots.txt (everything allowed by default)." : "All allowed.",
    },
    ja: {
      title: "AI検索・回答ボットを許可している",
      why: "OAI-SearchBot、ChatGPT-User、Claude-SearchBot、PerplexityBot は、質問に答えるためにその場でページを取得し、出典として引用します。robots.txt でブロックすると、ChatGPT検索・Claude・Perplexity の回答に引用されなくなります。",
      how: "<code>/robots.txt</code> でこれらのボットへの <code>Disallow</code> を外すか、次のグループを明示的に追加します：<pre>User-agent: OAI-SearchBot\nUser-agent: ChatGPT-User\nUser-agent: Claude-SearchBot\nUser-agent: PerplexityBot\nAllow: /</pre>",
      detail: (d) => d.robots === "error" ? "robots.txt がエラーを返したか、読み込めませんでした。この場合、多くのクローラーはサイト全体をアクセス禁止とみなします。" : d.blocked.length ? `ブロック中：${list(d.blocked, "、")}` : d.robots === "missing" ? "robots.txt がありません（既定ですべて許可）。" : "すべて許可されています。",
    },
    zh: {
      title: "允许 AI 搜索 / 问答爬虫",
      why: "OAI-SearchBot、ChatGPT-User、Claude-SearchBot、PerplexityBot 会在回答问题时实时抓取页面并标注来源。robots.txt 屏蔽它们，就无法在 ChatGPT 搜索、Claude、Perplexity 的回答中被引用。",
      how: "在 <code>/robots.txt</code> 中去掉针对这些爬虫的 <code>Disallow</code>，或显式加入：<pre>User-agent: OAI-SearchBot\nUser-agent: ChatGPT-User\nUser-agent: Claude-SearchBot\nUser-agent: PerplexityBot\nAllow: /</pre>",
      detail: (d) => d.robots === "error" ? "robots.txt 返回错误或无法读取——很多爬虫会因此把整个网站视为禁止访问。" : d.blocked.length ? `已屏蔽：${list(d.blocked, "、")}` : d.robots === "missing" ? "没有 robots.txt（默认全部允许）。" : "全部允许。",
    },
  },
  ai_training: {
    en: {
      title: "AI training crawlers",
      why: "GPTBot, ClaudeBot, Google-Extended, CCBot and others collect data that future models learn from. Blocking them is a legitimate choice, but it makes your brand less likely to be known by models when they answer without searching.",
      how: "Decide per bot. If you want models to know your company, allow them in <code>/robots.txt</code> (at least for public marketing pages) and keep private areas disallowed:<pre>User-agent: GPTBot\nUser-agent: ClaudeBot\nUser-agent: Google-Extended\nAllow: /\nDisallow: /account/</pre>",
      detail: (d) => d.blocked.length ? `Blocked: ${list(d.blocked)}` : "All allowed.",
    },
    ja: {
      title: "AI学習用クローラー",
      why: "GPTBot、ClaudeBot、Google-Extended、CCBot などは、将来のモデルが学ぶデータを集めます。ブロックするのは正当な選択ですが、モデルが検索せずに答えるとき、あなたのブランドが知られている可能性は下がります。",
      how: "ボットごとに判断します。会社を知ってもらいたいなら、公開している紹介ページだけでも <code>/robots.txt</code> で許可し、非公開エリアは引き続き禁止します：<pre>User-agent: GPTBot\nUser-agent: ClaudeBot\nUser-agent: Google-Extended\nAllow: /\nDisallow: /account/</pre>",
      detail: (d) => d.blocked.length ? `ブロック中：${list(d.blocked, "、")}` : "すべて許可されています。",
    },
    zh: {
      title: "AI 训练爬虫",
      why: "GPTBot、ClaudeBot、Google-Extended、CCBot 等会收集未来模型的训练数据。屏蔽它们是合理的选择，但模型在不联网回答时，就更不容易“认识”你的品牌。",
      how: "按爬虫逐个决定。希望模型了解你的公司，就在 <code>/robots.txt</code> 中至少对公开的介绍页放行，私密区域继续禁止：<pre>User-agent: GPTBot\nUser-agent: ClaudeBot\nUser-agent: Google-Extended\nAllow: /\nDisallow: /account/</pre>",
      detail: (d) => d.blocked.length ? `已屏蔽：${list(d.blocked, "、")}` : "全部允许。",
    },
  },
  meta_robots: {
    en: {
      title: "No noindex / noai directives",
      why: "A <code>noindex</code> in the page's meta robots tag or the X-Robots-Tag header removes the page from search indexes that AI answers rely on. <code>noai</code>, <code>nosnippet</code> or <code>max-snippet:0</code> stop engines from quoting your text.",
      how: "Remove <code>noindex</code>/<code>none</code> from <code>&lt;meta name=\"robots\"&gt;</code> and from the <code>X-Robots-Tag</code> header on public pages. Use <code>noai</code>/<code>nosnippet</code> only where you really do not want to be quoted.",
      detail: (d) => d.value ? `Found: ${d.value}` : "None found.",
    },
    ja: {
      title: "noindex / noai 指定がない",
      why: "meta robots タグや X-Robots-Tag ヘッダーの <code>noindex</code> は、AIの回答が頼る検索インデックスからページを外します。<code>noai</code>、<code>nosnippet</code>、<code>max-snippet:0</code> は本文の引用を止めます。",
      how: "公開ページでは <code>&lt;meta name=\"robots\"&gt;</code> と <code>X-Robots-Tag</code> ヘッダーから <code>noindex</code> / <code>none</code> を外します。<code>noai</code> / <code>nosnippet</code> は、本当に引用されたくないページだけに使いましょう。",
      detail: (d) => d.value ? `検出：${d.value}` : "指定はありません。",
    },
    zh: {
      title: "没有 noindex / noai 指令",
      why: "页面 meta robots 标签或 X-Robots-Tag 响应头中的 <code>noindex</code> 会让页面退出 AI 回答所依赖的搜索索引；<code>noai</code>、<code>nosnippet</code>、<code>max-snippet:0</code> 会阻止引擎引用你的文字。",
      how: "公开页面去掉 <code>&lt;meta name=\"robots\"&gt;</code> 和 <code>X-Robots-Tag</code> 中的 <code>noindex</code> / <code>none</code>。只有确实不想被引用的页面才使用 <code>noai</code> / <code>nosnippet</code>。",
      detail: (d) => d.value ? `检测到：${d.value}` : "未检测到。",
    },
  },
  bot_status: {
    en: {
      title: "AI bots get the same page as people",
      why: "Many CDNs and firewalls challenge or block bot traffic. Even when robots.txt says yes, a 403 or a JavaScript challenge means AI crawlers never see your content.",
      how: "In your CDN/WAF (Cloudflare, Akamai, AWS WAF…), allow verified AI crawlers: e.g. Cloudflare → Security → Bots → allow “Verified bots” and check the AI Crawl Control settings. Confirm in your server logs that GPTBot, ClaudeBot and PerplexityBot receive 200.",
      detail: (d) => `Browser: ${d.browser} · GPTBot user agent: ${d.bot}${d.mitigated ? " (challenged)" : ""}${d.cdn ? " — the site is on Cloudflare, which may block our test because it does not come from OpenAI's IP range. Check your bot settings and logs." : ""}`,
    },
    ja: {
      title: "AIボットにも人と同じページを返している",
      why: "多くのCDNやファイアウォールは、ボットのアクセスをチャレンジやブロックで止めます。robots.txt で許可していても、403 や JavaScript チャレンジが返ると、AIクローラーは中身を一切読めません。",
      how: "CDN / WAF（Cloudflare、Akamai、AWS WAF など）で、検証済みのAIクローラーを許可します。例：Cloudflare → セキュリティ → ボット で「確認済みボット」を許可し、AI Crawl Control の設定も確認。サーバーログで GPTBot・ClaudeBot・PerplexityBot が 200 を受け取っているか確かめてください。",
      detail: (d) => `ブラウザ：${d.browser} ／ GPTBot のUA：${d.bot}${d.mitigated ? "（チャレンジ）" : ""}${d.cdn ? " ── Cloudflare 上のサイトです。今回の確認は OpenAI のIP範囲からではないため、なりすまし対策でブロックされた可能性があります。ボット設定とログをご確認ください。" : ""}`,
    },
    zh: {
      title: "AI 爬虫拿到的页面和人一样",
      why: "很多 CDN 和防火墙会对爬虫流量发起质询或直接拦截。即使 robots.txt 允许，只要返回 403 或 JavaScript 质询，AI 爬虫就看不到任何内容。",
      how: "在 CDN / WAF（Cloudflare、Akamai、AWS WAF 等）中放行经过验证的 AI 爬虫，例如 Cloudflare → 安全性 → 自动程序 中允许“已验证的机器人”，并检查 AI Crawl Control 设置。再到服务器日志确认 GPTBot、ClaudeBot、PerplexityBot 收到的是 200。",
      detail: (d) => `浏览器：${d.browser} · GPTBot UA：${d.bot}${d.mitigated ? "（被质询）" : ""}${d.cdn ? " —— 网站使用 Cloudflare，我们的测试不是来自 OpenAI 的 IP 段，可能被防伪造机制拦截。请检查爬虫设置和日志。" : ""}`,
    },
  },

  // ---------------- discovery ----------------
  llms_txt: {
    en: {
      title: "/llms.txt",
      why: "<code>llms.txt</code> is an emerging convention: a short Markdown file at the site root that tells language models what the site is and which pages matter most. It is cheap to add and easy for AI agents to read.",
      how: "Create <code>/llms.txt</code> (plain text, Markdown):<pre># Company name\n\n&gt; One-sentence summary of what you do and for whom.\n\n## Key pages\n- [Services](https://example.com/services): what we offer\n- [Pricing](https://example.com/pricing): plans and prices\n- [About](https://example.com/about): team and history</pre>",
      detail: (d) => !d.found ? "Not found." : `Found · ${d.h1 ? "has a # title" : "no # title"} · ${d.links} links`,
    },
    ja: {
      title: "/llms.txt",
      why: "<code>llms.txt</code> は広まりつつある慣習で、サイトのルートに置く短い Markdown ファイルです。サイトが何で、どのページが大事かを言語モデルに伝えます。手軽に追加でき、AIエージェントにも読みやすい形式です。",
      how: "<code>/llms.txt</code> を作成します（プレーンテキスト / Markdown）：<pre># 会社名\n\n&gt; 何を、誰のためにしているかを一文で。\n\n## 主なページ\n- [サービス](https://example.com/services): 提供内容\n- [料金](https://example.com/pricing): プランと価格\n- [会社概要](https://example.com/about): チームと沿革</pre>",
      detail: (d) => !d.found ? "見つかりません。" : `あり ・ ${d.h1 ? "# 見出しあり" : "# 見出しなし"} ・ リンク ${d.links} 件`,
    },
    zh: {
      title: "/llms.txt",
      why: "<code>llms.txt</code> 是正在普及的约定：放在网站根目录的简短 Markdown 文件，告诉语言模型这个网站是做什么的、哪些页面最重要。添加成本低，AI 代理也容易读取。",
      how: "创建 <code>/llms.txt</code>（纯文本 / Markdown）：<pre># 公司名称\n\n&gt; 用一句话说明你为谁做什么。\n\n## 主要页面\n- [服务](https://example.com/services): 提供的内容\n- [价格](https://example.com/pricing): 方案与价格\n- [关于我们](https://example.com/about): 团队与历史</pre>",
      detail: (d) => !d.found ? "未找到。" : `已找到 · ${d.h1 ? "有 # 标题" : "缺少 # 标题"} · ${d.links} 个链接`,
    },
  },
  sitemap: {
    en: {
      title: "XML sitemap",
      why: "A sitemap lists every page you want found, with update dates. Search engines and AI crawlers use it to discover new and changed pages quickly.",
      how: "Publish <code>/sitemap.xml</code> (most CMSs can generate it) and declare it in robots.txt:<pre>Sitemap: https://example.com/sitemap.xml</pre>Include <code>&lt;lastmod&gt;</code> for each URL.",
      detail: (d) => d.urls ? `${d.urls} URLs · ${d.declared ? "declared in robots.txt" : "not declared in robots.txt"}` : d.declared ? "Declared in robots.txt but could not be read." : "Not found.",
    },
    ja: {
      title: "XMLサイトマップ",
      why: "サイトマップは、見つけてほしいページの一覧と更新日です。検索エンジンやAIクローラーは、これを使って新しいページや更新されたページを素早く見つけます。",
      how: "<code>/sitemap.xml</code> を公開し（多くのCMSで自動生成できます）、robots.txt に記載します：<pre>Sitemap: https://example.com/sitemap.xml</pre>各URLに <code>&lt;lastmod&gt;</code> を入れましょう。",
      detail: (d) => d.urls ? `${d.urls} 件のURL ・ robots.txt に${d.declared ? "記載あり" : "記載なし"}` : d.declared ? "robots.txt に記載はありますが、読み込めませんでした。" : "見つかりません。",
    },
    zh: {
      title: "XML 站点地图",
      why: "站点地图列出你希望被发现的所有页面及更新时间。搜索引擎和 AI 爬虫靠它快速发现新增和更新的页面。",
      how: "发布 <code>/sitemap.xml</code>（大多数 CMS 可自动生成），并在 robots.txt 中声明：<pre>Sitemap: https://example.com/sitemap.xml</pre>每个 URL 都写上 <code>&lt;lastmod&gt;</code>。",
      detail: (d) => d.urls ? `${d.urls} 个 URL · robots.txt ${d.declared ? "已声明" : "未声明"}` : d.declared ? "robots.txt 已声明，但无法读取。" : "未找到。",
    },
  },
  canonical: {
    en: {
      title: "Canonical URL",
      why: "<code>rel=\"canonical\"</code> tells engines which URL is the original. Without it, duplicates (tracking parameters, http/https, www) split your signals and engines may cite the wrong copy.",
      how: "Add to every page's <code>&lt;head&gt;</code> an absolute URL on your own domain:<pre>&lt;link rel=\"canonical\" href=\"https://example.com/page\"&gt;</pre>",
      detail: (d) => d.href ? `${d.href}` : "Not found.",
    },
    ja: {
      title: "canonical URL",
      why: "<code>rel=\"canonical\"</code> は、どのURLが正本かを伝えます。ないと、計測パラメータ付き・http/https・www の有無などの重複に評価が分散し、間違ったURLが引用されることがあります。",
      how: "各ページの <code>&lt;head&gt;</code> に、自社ドメインの絶対URLで追加します：<pre>&lt;link rel=\"canonical\" href=\"https://example.com/page\"&gt;</pre>",
      detail: (d) => d.href ? `${d.href}` : "見つかりません。",
    },
    zh: {
      title: "规范网址（canonical）",
      why: "<code>rel=\"canonical\"</code> 告诉引擎哪个 URL 是原始版本。没有它，带跟踪参数、http/https、www 等重复版本会分散权重，引擎可能引用错误的地址。",
      how: "在每个页面的 <code>&lt;head&gt;</code> 中加入本域名下的绝对 URL：<pre>&lt;link rel=\"canonical\" href=\"https://example.com/page\"&gt;</pre>",
      detail: (d) => d.href ? `${d.href}` : "未找到。",
    },
  },
  html_lang: {
    en: {
      title: "Page language (html lang)",
      why: "AI engines answer in many languages. <code>&lt;html lang&gt;</code> tells them which language the page is in, so it is used for the right audience.",
      how: "Set it on the root element, e.g. <code>&lt;html lang=\"en\"&gt;</code>, <code>lang=\"ja\"</code> or <code>lang=\"zh-Hans\"</code>.",
      detail: (d) => d.lang ? `lang="${d.lang}"` : "Not set.",
    },
    ja: {
      title: "ページの言語（html lang）",
      why: "AIエンジンは多言語で回答します。<code>&lt;html lang&gt;</code> でページの言語を伝えると、適切な読者向けに使われます。",
      how: "ルート要素に設定します。例：<code>&lt;html lang=\"ja\"&gt;</code>、<code>lang=\"en\"</code>、<code>lang=\"zh-Hans\"</code>。",
      detail: (d) => d.lang ? `lang="${d.lang}"` : "未設定です。",
    },
    zh: {
      title: "页面语言（html lang）",
      why: "AI 引擎用多种语言作答。<code>&lt;html lang&gt;</code> 告诉它页面是什么语言，内容才会被用在合适的读者身上。",
      how: "在根元素上设置，例如 <code>&lt;html lang=\"zh-Hans\"&gt;</code>、<code>lang=\"ja\"</code>、<code>lang=\"en\"</code>。",
      detail: (d) => d.lang ? `lang="${d.lang}"` : "未设置。",
    },
  },
  hreflang: {
    en: {
      title: "Language versions (hreflang)",
      why: "If you publish several languages, hreflang links connect them so engines show and cite the version that matches the user's language.",
      how: "In each page's <code>&lt;head&gt;</code>, list every language version (including itself):<pre>&lt;link rel=\"alternate\" hreflang=\"en\" href=\"https://example.com/\"&gt;\n&lt;link rel=\"alternate\" hreflang=\"ja\" href=\"https://example.com/ja/\"&gt;</pre>If your site has only one language, you can ignore this.",
      detail: (d) => d.langs.length ? list(d.langs) : "None.",
    },
    ja: {
      title: "言語別ページ（hreflang）",
      why: "複数言語で公開しているなら、hreflang で各言語版をつなぐと、利用者の言語に合った版が表示・引用されます。",
      how: "各ページの <code>&lt;head&gt;</code> に、自分自身を含むすべての言語版を並べます：<pre>&lt;link rel=\"alternate\" hreflang=\"ja\" href=\"https://example.com/\"&gt;\n&lt;link rel=\"alternate\" hreflang=\"en\" href=\"https://example.com/en/\"&gt;</pre>単一言語のサイトなら、この項目は気にしなくて構いません。",
      detail: (d) => d.langs.length ? list(d.langs) : "なし。",
    },
    zh: {
      title: "多语言版本（hreflang）",
      why: "如果网站有多种语言，用 hreflang 把各语言版本连起来，引擎就会展示并引用与用户语言一致的版本。",
      how: "在每个页面的 <code>&lt;head&gt;</code> 中列出所有语言版本（包括自身）：<pre>&lt;link rel=\"alternate\" hreflang=\"zh\" href=\"https://example.com/\"&gt;\n&lt;link rel=\"alternate\" hreflang=\"en\" href=\"https://example.com/en/\"&gt;</pre>如果网站只有一种语言，可以忽略此项。",
      detail: (d) => d.langs.length ? list(d.langs) : "无。",
    },
  },

  // ---------------- schema ----------------
  jsonld: {
    en: {
      title: "JSON-LD structured data",
      why: "Structured data states facts — who you are, what you sell, prices, dates — in a form machines read without guessing. Engines use it to build knowledge about entities and to answer with confidence.",
      how: "Add a <code>&lt;script type=\"application/ld+json\"&gt;</code> block using schema.org vocabulary. Validate it with the <a href=\"https://validator.schema.org/\" rel=\"noopener\" target=\"_blank\">Schema Markup Validator</a>.",
      detail: (d) => d.blocks ? `${d.blocks} block(s)${d.errors ? ` · ${d.errors} could not be parsed` : ""}${d.types.length ? ` · ${list(d.types)}` : ""}` : "None found.",
    },
    ja: {
      title: "JSON-LD 構造化データ",
      why: "構造化データは、誰なのか・何を売っているか・価格・日付といった事実を、機械が推測せずに読める形で示します。エンジンはこれで企業や製品についての知識を作り、確信を持って回答します。",
      how: "schema.org の語彙で <code>&lt;script type=\"application/ld+json\"&gt;</code> ブロックを追加し、<a href=\"https://validator.schema.org/\" rel=\"noopener\" target=\"_blank\">Schema Markup Validator</a> で検証します。",
      detail: (d) => d.blocks ? `${d.blocks} ブロック${d.errors ? ` ・ ${d.errors} 件は解析できません` : ""}${d.types.length ? ` ・ ${list(d.types)}` : ""}` : "見つかりません。",
    },
    zh: {
      title: "JSON-LD 结构化数据",
      why: "结构化数据用机器无需猜测就能读懂的形式写明事实——你是谁、卖什么、价格、日期。引擎据此建立对企业和产品的认知，回答时更有把握。",
      how: "用 schema.org 词汇添加 <code>&lt;script type=\"application/ld+json\"&gt;</code> 代码块，并用 <a href=\"https://validator.schema.org/\" rel=\"noopener\" target=\"_blank\">Schema Markup Validator</a> 验证。",
      detail: (d) => d.blocks ? `${d.blocks} 个代码块${d.errors ? ` · ${d.errors} 个无法解析` : ""}${d.types.length ? ` · ${list(d.types)}` : ""}` : "未找到。",
    },
  },
  organization: {
    en: {
      title: "Organization / LocalBusiness",
      why: "An Organization (or LocalBusiness) node is how engines tie your website to a real-world entity: name, logo, address, contact. It is the anchor for being recommended by name.",
      how: "Add on the home page:<pre>{\n  \"@context\": \"https://schema.org\",\n  \"@type\": \"Organization\",\n  \"name\": \"Example Inc.\",\n  \"url\": \"https://example.com\",\n  \"logo\": \"https://example.com/logo.png\",\n  \"sameAs\": [\"https://www.linkedin.com/company/example\"]\n}</pre>Shops, clinics and offices with an address should use <code>LocalBusiness</code> with <code>address</code> and <code>telephone</code>.",
      detail: (d) => d.type ? `${d.type}` : "Not found.",
    },
    ja: {
      title: "Organization / LocalBusiness",
      why: "Organization（または LocalBusiness）は、サイトを現実の企業と結びつけるための情報です。社名・ロゴ・住所・連絡先。名前で推薦されるための土台になります。",
      how: "トップページに追加します：<pre>{\n  \"@context\": \"https://schema.org\",\n  \"@type\": \"Organization\",\n  \"name\": \"株式会社サンプル\",\n  \"url\": \"https://example.com\",\n  \"logo\": \"https://example.com/logo.png\",\n  \"sameAs\": [\"https://www.linkedin.com/company/example\"]\n}</pre>店舗・クリニック・事務所など所在地がある場合は、<code>address</code> と <code>telephone</code> を含めた <code>LocalBusiness</code> を使います。",
      detail: (d) => d.type ? `${d.type}` : "見つかりません。",
    },
    zh: {
      title: "Organization / LocalBusiness",
      why: "Organization（或 LocalBusiness）把网站和现实中的实体关联起来：名称、标志、地址、联系方式。这是被 AI 点名推荐的基础。",
      how: "在首页加入：<pre>{\n  \"@context\": \"https://schema.org\",\n  \"@type\": \"Organization\",\n  \"name\": \"示例公司\",\n  \"url\": \"https://example.com\",\n  \"logo\": \"https://example.com/logo.png\",\n  \"sameAs\": [\"https://www.linkedin.com/company/example\"]\n}</pre>有实体地址的门店、诊所、事务所请使用 <code>LocalBusiness</code>，并写上 <code>address</code> 和 <code>telephone</code>。",
      detail: (d) => d.type ? `${d.type}` : "未找到。",
    },
  },
  website: {
    en: {
      title: "WebSite",
      why: "A WebSite node names the site and links it to its publisher, helping engines understand which pages belong together.",
      how: "Add <code>{\"@type\": \"WebSite\", \"name\": \"Example\", \"url\": \"https://example.com\", \"publisher\": {\"@id\": \"https://example.com/#org\"}}</code> on the home page.",
      detail: () => "",
    },
    ja: {
      title: "WebSite",
      why: "WebSite はサイト名を示し、運営者と結びつけます。どのページが同じサイトに属するかをエンジンが理解しやすくなります。",
      how: "トップページに <code>{\"@type\": \"WebSite\", \"name\": \"サンプル\", \"url\": \"https://example.com\", \"publisher\": {\"@id\": \"https://example.com/#org\"}}</code> を追加します。",
      detail: () => "",
    },
    zh: {
      title: "WebSite",
      why: "WebSite 写明网站名称并关联发布者，帮助引擎理解哪些页面属于同一个网站。",
      how: "在首页加入 <code>{\"@type\": \"WebSite\", \"name\": \"示例\", \"url\": \"https://example.com\", \"publisher\": {\"@id\": \"https://example.com/#org\"}}</code>。",
      detail: () => "",
    },
  },
  same_as: {
    en: {
      title: "sameAs profile links",
      why: "<code>sameAs</code> links your entity to profiles elsewhere (LinkedIn, Wikipedia, Crunchbase, GitHub, X…). Engines cross-check these to confirm you are who you say you are.",
      how: "In your Organization (or Person) JSON-LD, list official profiles:<pre>\"sameAs\": [\n  \"https://www.linkedin.com/company/example\",\n  \"https://github.com/example\",\n  \"https://x.com/example\"\n]</pre>",
      detail: (d) => `${d.count} link(s)`,
    },
    ja: {
      title: "sameAs（公式プロフィールへのリンク）",
      why: "<code>sameAs</code> は、他の場所にある公式プロフィール（LinkedIn、Wikipedia、Crunchbase、GitHub、X など）と結びつけます。エンジンはこれを照合して、本人であることを確かめます。",
      how: "Organization（または Person）の JSON-LD に公式プロフィールを並べます：<pre>\"sameAs\": [\n  \"https://www.linkedin.com/company/example\",\n  \"https://github.com/example\",\n  \"https://x.com/example\"\n]</pre>",
      detail: (d) => `${d.count} 件`,
    },
    zh: {
      title: "sameAs 官方主页链接",
      why: "<code>sameAs</code> 把你的实体和其他平台上的官方主页（LinkedIn、维基百科、Crunchbase、GitHub、X 等）关联起来，引擎会交叉核对，确认身份。",
      how: "在 Organization（或 Person）的 JSON-LD 中列出官方主页：<pre>\"sameAs\": [\n  \"https://www.linkedin.com/company/example\",\n  \"https://github.com/example\",\n  \"https://x.com/example\"\n]</pre>",
      detail: (d) => `${d.count} 个链接`,
    },
  },
  rich_types: {
    en: {
      title: "What you offer, in schema",
      why: "Product, SoftwareApplication, Service, Article, FAQPage, Event… describe the page's main thing. Engines use these types to answer “which tool / service / product…” questions.",
      how: "Mark up the page's main entity with the most specific type: <code>Product</code> (with <code>offers</code>), <code>SoftwareApplication</code> (with <code>applicationCategory</code>, <code>offers</code>), <code>Service</code> (with <code>areaServed</code>), or <code>Article</code> for content.",
      detail: (d) => d.types.length ? list(d.types) : "None found.",
    },
    ja: {
      title: "提供しているものを schema で示す",
      why: "Product、SoftwareApplication、Service、Article、FAQPage、Event などは、ページの主題を表します。「どのツール／サービス／製品が…」という質問に答えるとき、エンジンはこの型を使います。",
      how: "ページの主題に最も近い型で記述します：<code>Product</code>（<code>offers</code> 付き）、<code>SoftwareApplication</code>（<code>applicationCategory</code>、<code>offers</code> 付き）、<code>Service</code>（<code>areaServed</code> 付き）、記事なら <code>Article</code>。",
      detail: (d) => d.types.length ? list(d.types) : "見つかりません。",
    },
    zh: {
      title: "用 schema 说明你提供什么",
      why: "Product、SoftwareApplication、Service、Article、FAQPage、Event 等类型描述页面的主体。回答“哪个工具 / 服务 / 产品……”这类问题时，引擎会用到它们。",
      how: "用最贴切的类型标注页面主体：<code>Product</code>（含 <code>offers</code>）、<code>SoftwareApplication</code>（含 <code>applicationCategory</code>、<code>offers</code>）、<code>Service</code>（含 <code>areaServed</code>），内容页用 <code>Article</code>。",
      detail: (d) => d.types.length ? list(d.types) : "未找到。",
    },
  },
  article_meta: {
    en: {
      title: "Article author & dates",
      why: "For articles, engines weigh who wrote it and how recent it is. <code>author</code>, <code>datePublished</code> and <code>dateModified</code> make that explicit.",
      how: "In the Article JSON-LD add <code>\"author\": {\"@type\": \"Person\", \"name\": \"…\", \"url\": \"…\"}</code>, <code>\"datePublished\"</code> and <code>\"dateModified\"</code> (ISO 8601, e.g. <code>2026-05-01</code>). Update <code>dateModified</code> when you revise the content.",
      detail: (d) => d.missing.length ? `Missing: ${list(d.missing)}` : "All present.",
    },
    ja: {
      title: "記事の著者と日付",
      why: "記事では、誰が書いたか・どれだけ新しいかが重視されます。<code>author</code>、<code>datePublished</code>、<code>dateModified</code> で明示しましょう。",
      how: "Article の JSON-LD に <code>\"author\": {\"@type\": \"Person\", \"name\": \"…\", \"url\": \"…\"}</code>、<code>\"datePublished\"</code>、<code>\"dateModified\"</code>（ISO 8601、例：<code>2026-05-01</code>）を追加し、内容を更新したら <code>dateModified</code> も更新します。",
      detail: (d) => d.missing.length ? `不足：${list(d.missing)}` : "すべてあります。",
    },
    zh: {
      title: "文章的作者与日期",
      why: "对文章来说，引擎会看是谁写的、有多新。用 <code>author</code>、<code>datePublished</code>、<code>dateModified</code> 明确写出来。",
      how: "在 Article 的 JSON-LD 中加入 <code>\"author\": {\"@type\": \"Person\", \"name\": \"…\", \"url\": \"…\"}</code>、<code>\"datePublished\"</code> 和 <code>\"dateModified\"</code>（ISO 8601，例如 <code>2026-05-01</code>），内容修改后同步更新 <code>dateModified</code>。",
      detail: (d) => d.missing.length ? `缺少：${list(d.missing)}` : "齐全。",
    },
  },
  faq: {
    en: {
      title: "FAQPage",
      why: "People ask AI questions; FAQ content is already in question-and-answer form, which engines can lift directly into an answer.",
      how: "Add a short FAQ section with the questions customers actually ask, and mark it up as <code>FAQPage</code> with <code>mainEntity</code> → <code>Question</code> / <code>acceptedAnswer</code>. Keep answers to 2–4 sentences.",
      detail: () => "",
    },
    ja: {
      title: "FAQPage",
      why: "人はAIに質問します。FAQはすでに問いと答えの形なので、エンジンがそのまま回答に使いやすいのです。",
      how: "お客様が実際に聞く質問で短いFAQを作り、<code>FAQPage</code>（<code>mainEntity</code> → <code>Question</code> / <code>acceptedAnswer</code>）でマークアップします。回答は2〜4文に。",
      detail: () => "",
    },
    zh: {
      title: "FAQPage",
      why: "人们向 AI 提问；FAQ 本身就是问答形式，引擎可以直接拿来组织回答。",
      how: "用客户真正会问的问题写一段简短 FAQ，并用 <code>FAQPage</code>（<code>mainEntity</code> → <code>Question</code> / <code>acceptedAnswer</code>）标注。每个回答 2–4 句。",
      detail: () => "",
    },
  },
  breadcrumb: {
    en: {
      title: "BreadcrumbList",
      why: "Breadcrumbs show where a page sits in your site, which helps engines understand context and hierarchy.",
      how: "Add a <code>BreadcrumbList</code> with <code>itemListElement</code> entries (Home → Section → Page) on inner pages.",
      detail: () => "",
    },
    ja: {
      title: "BreadcrumbList（パンくず）",
      why: "パンくずはページがサイトのどこにあるかを示し、文脈と階層の理解を助けます。",
      how: "下層ページに、<code>itemListElement</code>（ホーム → カテゴリ → ページ）を持つ <code>BreadcrumbList</code> を追加します。",
      detail: () => "",
    },
    zh: {
      title: "BreadcrumbList（面包屑）",
      why: "面包屑说明页面在网站中的位置，帮助引擎理解上下文与层级。",
      how: "在内页加入 <code>BreadcrumbList</code>，用 <code>itemListElement</code> 依次列出：首页 → 栏目 → 当前页。",
      detail: () => "",
    },
  },

  // ---------------- content ----------------
  text_volume: {
    en: {
      title: "Readable text without JavaScript",
      why: "Most AI crawlers do not run JavaScript. If your text is only rendered in the browser (a single-page app), they see an almost empty page.",
      how: "Render the important content on the server: use SSR or static generation (Next.js, Nuxt, Astro, SvelteKit…) or pre-rendering. Aim for a few hundred words of real, specific text on key pages.",
      detail: (d) => `About ${d.words} words in the raw HTML${d.spa ? " · empty app container found (likely client-side rendering)" : ""}`,
    },
    ja: {
      title: "JavaScriptなしで読める本文",
      why: "多くのAIクローラーはJavaScriptを実行しません。本文がブラウザ側でしか描画されない（SPA）場合、ほぼ空のページに見えます。",
      how: "大事な内容はサーバー側で描画します。SSR や静的生成（Next.js、Nuxt、Astro、SvelteKit など）、またはプリレンダリングを使いましょう。主要ページには、具体的な本文を数百語（日本語なら千字前後）用意します。",
      detail: (d) => `元のHTML内に約 ${d.words} 語相当${d.spa ? " ・ 空のアプリ用コンテナあり（クライアント描画の可能性）" : ""}`,
    },
    zh: {
      title: "无需 JavaScript 就能读到正文",
      why: "大多数 AI 爬虫不执行 JavaScript。如果正文只在浏览器中渲染（单页应用），它们看到的几乎是一张空白页。",
      how: "把重要内容放在服务端渲染：使用 SSR 或静态生成（Next.js、Nuxt、Astro、SvelteKit 等）或预渲染。关键页面准备几百词（中文约一千字）具体、真实的正文。",
      detail: (d) => `原始 HTML 中约 ${d.words} 个词${d.spa ? " · 发现空的应用容器（可能是客户端渲染）" : ""}`,
    },
  },
  h1: {
    en: {
      title: "One clear H1",
      why: "The H1 is the page's headline. One H1 that says what the page is about gives engines an unambiguous topic.",
      how: "Use exactly one <code>&lt;h1&gt;</code> per page, describing the topic in plain words (not just a slogan or the logo).",
      detail: (d) => d.count ? `${d.count} H1${d.text ? ` · “${d.text}”` : ""}` : "No H1.",
    },
    ja: {
      title: "明確なH1が1つ",
      why: "H1はページの見出しです。内容を表すH1が1つあると、エンジンにとってテーマが明確になります。",
      how: "1ページに <code>&lt;h1&gt;</code> は1つだけ。キャッチコピーやロゴだけでなく、ページの内容を平易な言葉で書きます。",
      detail: (d) => d.count ? `H1 ${d.count} 個${d.text ? ` ・「${d.text}」` : ""}` : "H1がありません。",
    },
    zh: {
      title: "一个清晰的 H1",
      why: "H1 是页面的标题。一个说明页面主题的 H1，能让引擎明确理解页面在讲什么。",
      how: "每页只用一个 <code>&lt;h1&gt;</code>，用平实的话描述主题（不要只放口号或标志）。",
      detail: (d) => d.count ? `${d.count} 个 H1${d.text ? ` · “${d.text}”` : ""}` : "没有 H1。",
    },
  },
  headings: {
    en: {
      title: "Heading structure",
      why: "H2/H3 headings split a page into sections an engine can quote on their own. Skipped levels (H1 → H3) blur that structure.",
      how: "Give each section an <code>&lt;h2&gt;</code>, sub-sections <code>&lt;h3&gt;</code>, without skipping levels. Write headings that would make sense out of context.",
      detail: (d) => `${d.h2} H2 · ${d.total} headings${d.skips ? ` · ${d.skips} skipped level(s)` : ""}`,
    },
    ja: {
      title: "見出しの構造",
      why: "H2/H3 の見出しはページを、単独でも引用できるまとまりに分けます。階層を飛ばす（H1 → H3）と、その構造がぼやけます。",
      how: "各セクションに <code>&lt;h2&gt;</code>、その下に <code>&lt;h3&gt;</code> を、階層を飛ばさずに使います。見出しだけ読んでも意味が通るように書きましょう。",
      detail: (d) => `H2 ${d.h2} 個 ・ 見出し計 ${d.total} 個${d.skips ? ` ・ 階層飛び ${d.skips} か所` : ""}`,
    },
    zh: {
      title: "标题层级",
      why: "H2/H3 把页面切分成可以单独被引用的段落。跳级（H1 → H3）会让结构变得模糊。",
      how: "每个板块用 <code>&lt;h2&gt;</code>，子板块用 <code>&lt;h3&gt;</code>，不要跳级。标题要脱离上下文也能看懂。",
      detail: (d) => `${d.h2} 个 H2 · 共 ${d.total} 个标题${d.skips ? ` · ${d.skips} 处跳级` : ""}`,
    },
  },
  title: {
    en: {
      title: "Title tag",
      why: "The title is what engines show and often what they call your page when they cite it. Too short says nothing; too long gets cut.",
      how: "Write a specific title of about 30–60 characters: what it is + who it's for + brand, e.g. <code>Accounting software for freelancers | Example</code>.",
      detail: (d) => d.text ? `“${d.text}”` : "Missing.",
    },
    ja: {
      title: "titleタグ",
      why: "タイトルはエンジンに表示され、引用時のページ名にもなります。短すぎると何も伝わらず、長すぎると切れます。",
      how: "全角15〜30字程度で具体的に。「何か＋誰向けか＋ブランド」、例：<code>フリーランス向け会計ソフト｜サンプル</code>。",
      detail: (d) => d.text ? `「${d.text}」` : "ありません。",
    },
    zh: {
      title: "title 标签",
      why: "标题会显示在引擎中，被引用时也常作为页面名称。太短说不清，太长会被截断。",
      how: "写一个约 15–30 个汉字的具体标题：是什么 + 给谁用 + 品牌，例如 <code>面向自由职业者的记账软件｜示例</code>。",
      detail: (d) => d.text ? `“${d.text}”` : "缺失。",
    },
  },
  description: {
    en: {
      title: "Meta description",
      why: "The description is a ready-made summary. Engines often reuse it when they describe your page or company.",
      how: "Write 70–160 characters that answer “what is this and why should I care?” with one concrete fact. <code>&lt;meta name=\"description\" content=\"…\"&gt;</code>",
      detail: (d) => d.text ? `“${d.text}”` : "Missing.",
    },
    ja: {
      title: "meta description",
      why: "description はすぐ使える要約です。エンジンがページや会社を説明するとき、よく再利用されます。",
      how: "全角40〜120字程度で、「これは何か、なぜ大事か」に具体的な事実を1つ添えて答えます。<code>&lt;meta name=\"description\" content=\"…\"&gt;</code>",
      detail: (d) => d.text ? `「${d.text}」` : "ありません。",
    },
    zh: {
      title: "meta description 描述",
      why: "描述是现成的摘要，引擎介绍你的页面或公司时经常直接引用。",
      how: "用约 40–120 个汉字回答“这是什么、为什么值得关注”，并带上一个具体事实。<code>&lt;meta name=\"description\" content=\"…\"&gt;</code>",
      detail: (d) => d.text ? `“${d.text}”` : "缺失。",
    },
  },
  paragraphs: {
    en: {
      title: "Short, self-contained paragraphs",
      why: "Engines quote passages, not pages. Short paragraphs that each make one point are easy to lift into an answer; walls of text are not.",
      how: "Keep paragraphs to 2–4 sentences (under ~100 words). Lead with the point, then the supporting detail.",
      detail: (d) => `${d.count} paragraphs${d.long ? ` · ${d.long} very long` : ""}`,
    },
    ja: {
      title: "短く完結した段落",
      why: "エンジンが引用するのはページ全体ではなく一節です。1段落1トピックの短い段落は回答に使いやすく、長い文章の塊は使いにくいのです。",
      how: "段落は2〜4文（日本語なら200字程度まで）に。結論を先に、補足を後に書きます。",
      detail: (d) => `段落 ${d.count} 個${d.long ? ` ・ うち長すぎる段落 ${d.long} 個` : ""}`,
    },
    zh: {
      title: "简短、自成一体的段落",
      why: "引擎引用的是段落，不是整页。每段讲清一个要点的短段落容易被直接用进回答，大段文字则不然。",
      how: "每段 2–4 句（中文约 200 字以内）。先说结论，再补充细节。",
      detail: (d) => `${d.count} 个段落${d.long ? ` · 其中 ${d.long} 个过长` : ""}`,
    },
  },
  lists_tables: {
    en: {
      title: "Lists and tables",
      why: "Steps, features, specs and comparisons in lists or tables are structured facts that engines extract reliably.",
      how: "Turn feature lists, steps and plan comparisons into <code>&lt;ul&gt;</code>/<code>&lt;ol&gt;</code> and real <code>&lt;table&gt;</code> elements (not images or styled divs).",
      detail: (d) => `${d.lists} list(s) · ${d.tables} table(s)`,
    },
    ja: {
      title: "リストと表",
      why: "手順・機能・仕様・比較をリストや表にすると、エンジンが確実に抜き出せる構造化された事実になります。",
      how: "機能一覧・手順・プラン比較は <code>&lt;ul&gt;</code> / <code>&lt;ol&gt;</code> や本物の <code>&lt;table&gt;</code> で書きます（画像や装飾した div ではなく）。",
      detail: (d) => `リスト ${d.lists} ・ 表 ${d.tables}`,
    },
    zh: {
      title: "列表与表格",
      why: "把步骤、功能、规格、对比写成列表或表格，就成了引擎可以可靠提取的结构化事实。",
      how: "功能清单、步骤、方案对比用 <code>&lt;ul&gt;</code> / <code>&lt;ol&gt;</code> 和真正的 <code>&lt;table&gt;</code> 来写（不要用图片或样式化的 div）。",
      detail: (d) => `${d.lists} 个列表 · ${d.tables} 个表格`,
    },
  },
  question_headings: {
    en: {
      title: "Question-style headings",
      why: "Headings phrased like real questions (“How much does it cost?”) match how people prompt AI, and signal that the following paragraph is the answer.",
      how: "Rewrite a few H2/H3s as the questions customers ask, and answer in the first sentence below each one.",
      detail: (d) => d.count ? `${d.count} found · e.g. “${d.example}”` : "None found.",
    },
    ja: {
      title: "問いの形の見出し",
      why: "「料金はいくら？」のような問いの形の見出しは、人がAIに尋ねる言い方と一致し、直後の段落が答えであることを示します。",
      how: "H2/H3 のいくつかを、お客様が実際にする質問の形に書き換え、その直後の一文で答えます。",
      detail: (d) => d.count ? `${d.count} 件 ・ 例：「${d.example}」` : "見つかりません。",
    },
    zh: {
      title: "问句式标题",
      why: "像真实问题一样的标题（“价格是多少？”）与人们向 AI 提问的方式一致，也表明下一段就是答案。",
      how: "把几个 H2/H3 改写成客户真正会问的问题，并在其后的第一句话直接作答。",
      detail: (d) => d.count ? `${d.count} 个 · 例如“${d.example}”` : "未找到。",
    },
  },
  img_alt: {
    en: {
      title: "Image alt text",
      why: "Engines cannot see images. Alt text describes them, and is also read by multimodal search and screen readers.",
      how: "Give every meaningful image a short, specific <code>alt</code> (what it shows, not “image”). Use <code>alt=\"\"</code> for purely decorative images.",
      detail: (d) => d.total ? `${d.pct}% of ${d.total} images have alt${d.missing ? ` · ${d.missing} missing` : ""}` : "No images.",
    },
    ja: {
      title: "画像のalt",
      why: "エンジンは画像を見られません。alt はその内容を説明し、マルチモーダル検索やスクリーンリーダーにも読まれます。",
      how: "意味のある画像には、具体的で短い <code>alt</code> を付けます（「画像」ではなく何が写っているか）。装飾だけの画像は <code>alt=\"\"</code> に。",
      detail: (d) => d.total ? `画像 ${d.total} 枚中 ${d.pct}% に alt あり${d.missing ? ` ・ ${d.missing} 枚なし` : ""}` : "画像はありません。",
    },
    zh: {
      title: "图片 alt 文本",
      why: "引擎看不到图片。alt 文本描述图片内容，多模态搜索和读屏软件也会读取。",
      how: "每张有意义的图片都写简短具体的 <code>alt</code>（写画面内容，而不是“图片”）。纯装饰图片用 <code>alt=\"\"</code>。",
      detail: (d) => d.total ? `${d.total} 张图片中 ${d.pct}% 有 alt${d.missing ? ` · ${d.missing} 张缺失` : ""}` : "没有图片。",
    },
  },

  // ---------------- trust ----------------
  statistics: {
    en: {
      title: "Concrete numbers",
      why: "In the GEO study (Aggarwal et al., KDD 2024), adding statistics was among the most effective changes, raising visibility in generative answers by up to ~40%. Numbers are specific, checkable and quotable.",
      how: "Replace vague claims with figures and their source: “used by 1,200 clinics in Japan”, “cuts setup time from 3 days to 2 hours”, “founded in 2015”.",
      detail: (d) => `${d.count} number(s) with units found`,
    },
    ja: {
      title: "具体的な数字",
      why: "GEOの研究（Aggarwal ほか, KDD 2024）では、統計データの追加が最も効果の高い施策の一つで、生成AIの回答での可視性が最大約40%向上しました。数字は具体的で、検証でき、引用しやすいのです。",
      how: "あいまいな表現を、出典つきの数字に置き換えます。例：「全国1,200のクリニックが導入」「導入期間を3日から2時間に短縮」「2015年創業」。",
      detail: (d) => `単位つきの数字 ${d.count} 件`,
    },
    zh: {
      title: "具体的数字",
      why: "GEO 研究（Aggarwal 等，KDD 2024）发现，加入统计数据是最有效的改动之一，可使内容在生成式回答中的可见度提升约 40%。数字具体、可核查、易被引用。",
      how: "用带出处的数字替换模糊表述，例如“日本 1,200 家诊所在用”“上线时间从 3 天缩短到 2 小时”“创立于 2015 年”。",
      detail: (d) => `找到 ${d.count} 个带单位的数字`,
    },
  },
  quotes: {
    en: {
      title: "Quotations",
      why: "The GEO study found that quoting credible people (customers, experts) was one of the strongest levers — around 40% higher visibility in their benchmark.",
      how: "Add a short customer or expert quote with name and role, marked up as <code>&lt;blockquote&gt;</code> with a <code>&lt;cite&gt;</code>.",
      detail: (d) => d.count ? `${d.count} found` : "None found.",
    },
    ja: {
      title: "引用（お客様・専門家の言葉）",
      why: "GEOの研究では、信頼できる人（お客様、専門家）の言葉を引用することが最も強い施策の一つで、ベンチマークで約40%の可視性向上が見られました。",
      how: "お客様や専門家の短い言葉を、氏名と肩書きとともに <code>&lt;blockquote&gt;</code> と <code>&lt;cite&gt;</code> で掲載します。",
      detail: (d) => d.count ? `${d.count} 件` : "見つかりません。",
    },
    zh: {
      title: "引语（客户 / 专家原话）",
      why: "GEO 研究发现，引用可信人士（客户、专家）的原话是最有效的手段之一，在其基准测试中可见度提升约 40%。",
      how: "加入一段简短的客户或专家原话，注明姓名和职位，用 <code>&lt;blockquote&gt;</code> 和 <code>&lt;cite&gt;</code> 标注。",
      detail: (d) => d.count ? `${d.count} 处` : "未找到。",
    },
  },
  citations: {
    en: {
      title: "Links to authoritative sources",
      why: "Citing sources was another top method in the GEO study. Linking to official statistics, research or standards shows your claims are grounded.",
      how: "Where you state a fact or number, link the source: government statistics, papers (doi.org, arxiv.org), standards bodies, reputable media.",
      detail: (d) => d.authority.length ? `Authoritative: ${list(d.authority)}` : `${d.external} external domain(s), none recognised as authoritative`,
    },
    ja: {
      title: "権威ある情報源へのリンク",
      why: "出典を示すことも、GEOの研究で効果の高かった施策です。公的統計・研究・標準規格へのリンクは、主張に根拠があることを示します。",
      how: "事実や数字を書いたところに出典をリンクします。官公庁の統計、論文（doi.org、arxiv.org）、標準化団体、信頼できる報道など。",
      detail: (d) => d.authority.length ? `権威ある情報源：${list(d.authority, "、")}` : `外部ドメイン ${d.external} 件（権威ある情報源は見つかりません）`,
    },
    zh: {
      title: "链接到权威来源",
      why: "标注出处同样是 GEO 研究中效果最好的方法之一。链接到官方统计、研究论文或标准，说明你的说法有据可查。",
      how: "在陈述事实或数字的地方链接出处：政府统计、论文（doi.org、arxiv.org）、标准组织、可靠媒体。",
      detail: (d) => d.authority.length ? `权威来源：${list(d.authority, "、")}` : `${d.external} 个外部域名，未识别到权威来源`,
    },
  },
  about_contact: {
    en: {
      title: "About and contact pages",
      why: "Engines and people trust sources that say who is behind them. Clear About and Contact pages are basic signals of a real organisation.",
      how: "Link to an About page (team, history, location) and a Contact page (form, email or phone) from the navigation or footer of every page.",
      detail: (d) => `About: ${d.about ? "yes" : "no"} · Contact: ${d.contact ? "yes" : "no"}`,
    },
    ja: {
      title: "会社概要とお問い合わせ",
      why: "エンジンも人も、誰が運営しているかを示す情報源を信頼します。会社概要とお問い合わせのページは、実在する組織であることの基本的なシグナルです。",
      how: "全ページのナビゲーションかフッターから、会社概要（チーム、沿革、所在地）とお問い合わせ（フォーム、メール、電話）にリンクします。",
      detail: (d) => `会社概要：${d.about ? "あり" : "なし"} ・ お問い合わせ：${d.contact ? "あり" : "なし"}`,
    },
    zh: {
      title: "关于我们与联系方式",
      why: "引擎和人都更信任说明了“谁在背后”的来源。清晰的“关于我们”和“联系我们”页面，是真实组织的基本信号。",
      how: "在每个页面的导航或页脚链接到“关于我们”（团队、历史、地址）和“联系我们”（表单、邮箱或电话）。",
      detail: (d) => `关于我们：${d.about ? "有" : "无"} · 联系方式：${d.contact ? "有" : "无"}`,
    },
  },
  author: {
    en: {
      title: "Named author or publisher",
      why: "Knowing who stands behind content (E-E-A-T) helps engines decide whom to trust and cite.",
      how: "Show a byline on articles and add <code>&lt;meta name=\"author\"&gt;</code> or an <code>author</code> / <code>founder</code> in JSON-LD, linking to a profile page.",
      detail: () => "",
    },
    ja: {
      title: "著者・運営者の明示",
      why: "誰が書いた・運営しているか（E-E-A-T）が分かると、エンジンは信頼して引用しやすくなります。",
      how: "記事に著者名を表示し、<code>&lt;meta name=\"author\"&gt;</code> または JSON-LD の <code>author</code> / <code>founder</code> を追加して、プロフィールページにリンクします。",
      detail: () => "",
    },
    zh: {
      title: "署名作者或发布者",
      why: "知道内容背后是谁（E-E-A-T），引擎更容易决定是否信任和引用。",
      how: "在文章中显示作者署名，并添加 <code>&lt;meta name=\"author\"&gt;</code> 或 JSON-LD 中的 <code>author</code> / <code>founder</code>，链接到个人介绍页。",
      detail: () => "",
    },
  },
  freshness: {
    en: {
      title: "Visible update date",
      why: "AI answers prefer current information. A machine-readable date tells engines the content is maintained.",
      how: "Add <code>dateModified</code> in JSON-LD (or <code>&lt;time datetime=\"2026-05-01\"&gt;</code>) and show “Updated on …” on the page. Review key pages at least yearly.",
      detail: (d) => d.date ? `Latest date found: ${d.date}` : "No date found.",
    },
    ja: {
      title: "更新日の明示",
      why: "AIの回答は新しい情報を好みます。機械が読める日付は、内容が手入れされていることを伝えます。",
      how: "JSON-LD に <code>dateModified</code>（または <code>&lt;time datetime=\"2026-05-01\"&gt;</code>）を入れ、ページに「最終更新日」を表示します。主要ページは少なくとも年1回見直しましょう。",
      detail: (d) => d.date ? `見つかった最新の日付：${d.date}` : "日付が見つかりません。",
    },
    zh: {
      title: "可见的更新日期",
      why: "AI 回答偏好最新信息。机器可读的日期能告诉引擎内容一直在维护。",
      how: "在 JSON-LD 中加入 <code>dateModified</code>（或 <code>&lt;time datetime=\"2026-05-01\"&gt;</code>），并在页面上显示“更新于……”。关键页面至少每年复查一次。",
      detail: (d) => d.date ? `找到的最新日期：${d.date}` : "未找到日期。",
    },
  },
  https: {
    en: {
      title: "HTTPS",
      why: "Engines and browsers treat plain HTTP as unsafe. Secure pages are a baseline for being recommended.",
      how: "Serve every page over HTTPS, redirect HTTP → HTTPS with a 301, and enable HSTS (<code>Strict-Transport-Security</code>).",
      detail: (d) => d.hsts ? "HSTS enabled." : "",
    },
    ja: {
      title: "HTTPS",
      why: "エンジンもブラウザも、暗号化されていないHTTPを安全でないとみなします。HTTPSは推薦される前提条件です。",
      how: "全ページをHTTPSで配信し、HTTPからは301でリダイレクト、HSTS（<code>Strict-Transport-Security</code>）も有効にします。",
      detail: (d) => d.hsts ? "HSTS 有効。" : "",
    },
    zh: {
      title: "HTTPS",
      why: "引擎和浏览器都把未加密的 HTTP 视为不安全。HTTPS 是被推荐的前提。",
      how: "所有页面都通过 HTTPS 提供，HTTP 用 301 跳转到 HTTPS，并启用 HSTS（<code>Strict-Transport-Security</code>）。",
      detail: (d) => d.hsts ? "已启用 HSTS。" : "",
    },
  },
};
