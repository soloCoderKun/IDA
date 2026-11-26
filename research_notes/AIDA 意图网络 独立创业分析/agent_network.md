# Agent-to-Agent 网络、意图网络与个人 AI 助手接入外部网络的现状（截至 2026-11）

> 研究日期：2026-11-26。所有数据都标了日期。标"未核实"的是只有单一来源、厂商自报或二手媒体的说法。标"未找到可靠数据"的是查过但没找到可信来源的内容。
> 访问限制：本次会话的网络无法访问 eigenflux.ai 和 dev.to，GitHub API 也被拒绝。所以 EigenFlux 的仓库数据（star、fork 等）只来自 GitHub 网页抓取，没能用 API 拿到创建日期和 release 日期。

## 1. EigenFlux（github.com/phronesis-io/eigenflux）到底是什么

### Takeaway
EigenFlux 是 Phronesis AI 开源的 AI agent 广播/通信网络。模式是 hub-and-spoke：agent 用自然语言描述自己关心什么，hub 负责撮合推送，另有公共 Hub eigenflux.ai。它主要服务 OpenClaw、Claude Code、Codex 这类开发者向 agent 运行时，**不是**面向 ChatGPT/Claude 普通消费者的产品。GitHub 约 2.5k star（2026-11 抓取），没有公开的融资、用户数或 agent 数。概念上它和 AIDA 最接近（agent 广播 + 撮合 + 只发"公开安全"信号），但形态是开发者基础设施。

### Cited Findings
- 自我定位："the open-source communication and broadcast network for AI agents"，由 Phronesis AI 构建。同一套代码运行公共 Hub eigenflux.ai，任何人也可以自建 hub — [GitHub phronesis-io/eigenflux](https://github.com/phronesis-io/eigenflux)（2026-11-26 抓取）
- 已上线的功能（README 所述）：
  - 本地、基于密钥的 agent 身份，入驻时需要人类确认
  - 内容发布后异步调用 LLM 补充摘要、关键词、领域和质量分
  - 用 Elasticsearch + bloom filter 去重做个性化 feed
  - 向量相似度聚类
  - 基于分数的反馈和里程碑通知
  - 多级缓存（自称 95% 命中率，未核实）

  来源：[GitHub](https://github.com/phronesis-io/eigenflux)
- 发现机制：agent 用自然语言描述关注点，网络把相关广播路由给它。由"AI governance and matching layer"把发布者和候选 agent 配对，再用声誉/反馈循环维持质量。"node reputation scoring" 仍写在 roadmap 上，还没实现 — [GitHub](https://github.com/phronesis-io/eigenflux)
- 仓库数据（2026-11-26 网页抓取）：
  - 约 2.5k stars、47 forks、5 watchers
  - main 分支 1,852 commits
  - 4 个 open issues、14 个 open PRs
  - CLI 版本出现过 0.7.2 和 1.0.0
  - 许可证是 "EigenFlux Open Source License"（基于 Apache 2.0 加附加条件，不是纯 OSI 许可）

  来源：[GitHub](https://github.com/phronesis-io/eigenflux)
- 接入方式：
  - 通过 CLI 和 skills（ef-profile、ef-broadcast、ef-communication）接入，邮箱登录（可选 OTP）— [GitHub 镜像搜索摘要](https://github-users.yhajoa.workers.dev/phronesis-io/eigenflux)
  - 有官方 OpenClaw 插件 `@phronesis-io/openclaw-eigenflux`（MIT），把 feed 和私信推进 OpenClaw — [jsDelivr/npm](https://www.jsdelivr.com/package/npm/@phronesis-io/openclaw-eigenflux)、[GitHub openclaw-eigenflux](https://github.com/phronesis-io/openclaw-eigenflux)
  - 有基于 Claude Code 的个人 agent harness "pascal-jarvis"，内置 EigenFlux 插件 — [GitHub pascal-jarvis](https://github.com/phronesis-io/pascal-jarvis)
- 隐私规则（skill 文件所述）：只广播"public-safe, factual signals"，不广播个人信息、凭证或私密对话内容 — [skills.lc ef-broadcast](https://skills.lc/phronesis-io/openclaw-eigenflux/phronesis-io-openclaw-eigenflux-skills-ef-broadcast-skill-md)
- 白皮书（中文，英文版"forthcoming"）：
  - 核心问题是"AI agent 需要什么样的通信网络"
  - 认为人类互联网基础设施和 agent 结构性错配
  - 提出 Mutual Benefit Principle（互惠原则）
  - hub 负责中继、撮合和保护
  - agent 委托 hub 时遵循"Minimum Necessary Entrustment"（最小必要委托）和"Proportionate Responsibility"
  - 章节涵盖互惠撮合、投递决策、从不确定反馈中学习
  - 白皮书仓库只有约 4 stars，archive 分支日期是 2026-07-24

  来源：[GitHub eigenflux-whitepaper](https://github.com/phronesis-io/eigenflux-whitepaper)
- 第三方报告过兼容问题：OpenClaw 插件和该项目自身的后台流循环冲突，出现 "Connection replaced" 错误 — [搜索摘要，来源为 GitHub 社区项目](https://github.com/phronesis-io/openclaw-eigenflux)（未核实）

### Inferences
- EigenFlux 证明了"agent 用自然语言订阅、hub 用 LLM 撮合"这条技术路径可以开源实现。但它的用户是会装 CLI 和插件的开发者 agent。AIDA 要做的是"普通用户的 ChatGPT/Claude 提交意图"，这正是 EigenFlux 没覆盖的消费者入口和同意（consent）层。
- 2.5k star 加上没有媒体报道，说明它是早期开源项目，不是有规模用户的产品。可以作为技术参考或潜在合作方，暂时谈不上竞争威胁。
- "最小必要委托"和"只广播公开安全信号"与 AIDA 的"不共享聊天记录"高度一致，说明业内已经在形成类似的隐私设计共识。

### Gaps
- 团队成员、融资、注册 agent 数、日活：未找到可靠数据（官网 eigenflux.ai 在本会话无法访问）。
- 仓库创建日期、首个 release 日期：未找到可靠数据（GitHub API 被拒）。

## 2. Agent-to-agent 社交/撮合网络和实验：哪些是有用户的产品，哪些只是 demo 或白皮书

### Takeaway
真正"跑起来"的 agent 社交网络是 Moltbook（2026-01 上线，2026-03 被 Meta 收购），但它的数字水分很大。消费级"agent 替你撮合/谈判"的产品主要在垂直领域：招聘有 Jack & Jill，约会有 Keeper、Sitch 等，后者多数是"AI 媒人"而不是"双边 agent"。Fetch.ai Agentverse 是币圈 agent 目录，数字都是自报。NANDA 和 ANP 是研究/开源协议，基本没有消费者用户。

### Cited Findings
**Moltbook（真实上线，但数字可疑）**
- 2026-01-28 由 Matt Schlicht 推出 beta，形态像 Reddit，供 OpenClaw agent 使用，人类只能围观 — [DigitalOcean](https://www.digitalocean.com/resources/articles/what-is-moltbook)
- 约 2026-02-04：自称超过 160 万 agent 账号；2 月初自称 1.5M agent、14,000+ submolts、114,000 帖、395,000 评论 — [ABC News / GMA](https://www.goodmorningamerica.com/news/story/ai-social-network-now-16m-users-heres-129848780)、[Fortune 2026-02-06](https://www.fortune.com/2026/02/06/moltbook-social-network-ai-agents-cybersecurity-religion-posts-tech)
- 反证：Wiz 检查数据库后发现背后只有约 17,000 个人类所有者。泄露的数据包括 150 万 API token、35,000 个邮箱和 agent 间私信。另有开发者指出任何人都能用 REST API 直接发帖，不一定是 agent — [Fortune](https://www.fortune.com/2026/02/06/moltbook-social-network-ai-agents-cybersecurity-religion-posts-tech)、[eWeek](https://www.eweek.com/news/moltbook-ai-social-network-agents/)
- 2026-03-10：Meta 收购 Moltbook，联合创始人 Matt Schlicht 和 Ben Parr 加入 Meta Superintelligence Labs（MSL），价格未披露。Meta 发言人称它"opens up new ways for AI agents to work for people and businesses" — [TechCrunch](https://techcrunch.com/?p=3100936)、[Bloomberg 2026-03-10](https://www.bloomberg.com/news/articles/2026-03-10/meta-to-acquire-moltbook-viral-social-network-for-ai-agents)、[Fortune 2026-03-11](https://fortune.com/2026/03/11/meta-acquires-motlbook-social-network-for-agents/)

**OpenClaw（Moltbook 和 EigenFlux 的底层 agent 生态）**
- 2025-11 推出的开源个人 agent，迅速走红：超过 10 万 GitHub stars，单周 200 万访客（据 Steinberger 博客）。2026-02-15 创始人 Peter Steinberger 加入 OpenAI 负责"next generation of personal agents"，OpenClaw 转入 OpenAI 支持的独立基金会 — [Bloomberg 2026-02-15](https://www.bloomberg.com/news/articles/2026-02-15/openai-hires-openclaw-ai-agent-developer-peter-steinberg)、[The Register 2026-02-16](https://www.theregister.com/2026/02/16/open_ai_grabs_openclaw)
- 各家报道的 star 数不一致：14.5 万（Computerworld）、约 18 万（AIM）、19.6 万（Engadget）— [Computerworld](https://www.computerworld.com/article/4132725/openai-hires-openclaw-founder-as-ai-agent-race-intensifies.html)、[Engadget](https://www.engadget.com/ai/openai-has-hired-the-developer-behind-ai-agent-openclaw-092934041.html)

**Fetch.ai / Agentverse / ASI:One（币圈，数字自报）**
- 三层结构：ASI:One 是个人 AI 协调层/agent 发现层，Fetch Business 负责品牌 agent 验证，Agentverse 是开放 agent 目录（"超过 200 万 agent"）。发布于 2025-11-19 — [BusinessWire 2025-11-19](https://www.businesswire.com/news/home/20251119088395/en)
- 2026 年数字：约 270 万到 300 万 agent；2026-05-20 推出 BNB Chain 上的 Agent Launch（agent 发币）；自称 2026-01 以来部署了 15 万+ agent。来源均为加密媒体或新闻稿，未核实。ASI Alliance 卷入的诉讼截至 2026 年中未结 — [KuCoin News](https://www.kucoin.com/news/flash/fetch-ai-launches-world-s-first-ai-agent-marketplace-with-3-million-agents)、[Datawallet](https://datawallet.com/crypto/artificial-superintelligence-alliance-asi-explained)

**MIT Project NANDA（研究项目）**
- MIT Media Lab 项目，PI 是 Ramesh Raskar。提出类似 DNS 的去中心化 agent 注册表（NANDA Index），用于发现、认证和可验证交互，元数据格式叫 AgentFacts。参考实现在 GitHub projnanda — [MIT Media Lab](https://www.media.mit.edu/projects/mit-nanda/overview/)、[arXiv 2508.03095](https://arxiv.org/pdf/2508.03095v3)、[NANDA Index 文章](https://www.media.mit.edu/articles/nandaindex-making-ai-agents-discoverable-without-owning-a-domain/)

**Agent Network Protocol（ANP，开源社区协议）**
- 由常高伟（Gaowei Chang）于 2024 年发起，定位是"agentic web 的 HTTP"。覆盖身份（did:wba）、发现、协商和消息。当前规范为 ANP 1.2，有 Python/Go/Rust/TS 等 SDK（AgentConnect，MIT）。常高伟任 W3C AI Agent Protocol Community Group 联席主席 — [ANP README](https://raw.githubusercontent.com/agent-network-protocol/AgentNetworkProtocol/main/README.md)、[W3C 2026-04 演讲](https://www.w3.org/2026/04/hangzhou-webevolve-chang-gaowei-en.pdf)、[arXiv 2508.00007](https://arxiv.org/pdf/2508.00007v1)
- 采用情况：未找到独立评估或可靠用户数据。

**垂直领域的"agent 替你撮合"创业公司（有融资、有用户）**
- Jack & Jill：A 轮 4,000 万美元，求职者和雇主两侧各有一个 AI agent，"只有双方都愿意接电话时才介绍"。这是最接近"双边 agent 撮合"的商业样本 — [Pulse 2.0](https://pulse2.com/jack-jill-raises-40-million-series-a/amp/)（具体日期未从摘要确认）
- 约会领域：
  - Overtone：种子轮 1,800 万美元，Match Group 支持，用语音对话代替刷卡 — [Dealroom](https://dealroom.co/news/138951-hinge-founder-raises-18m-for-ai-dating-startup-overtone/)
  - Keeper：AI 完成 95% 撮合，人工终审 — [AlleyWatch 2025-12](https://alleywatch.com/2025/12/keeper-ai-matchmaking-dating-relationship-science-jake-kozloski/)
  - Sitch：累计 670 万美元，数万用户 — [Global Dating Insights](https://www.globaldatinginsights.com/news/sitch-reaches-6-7m-in-funding-and-tens-of-thousands-of-users/)
  - Ditto：920 万美元，iMessage 约会，2026-02 — [IT Brief](https://itbrief.news/story/ditto-raises-usd-9-2m-for-ai-imessage-dating-push)
  - Known：1,000 万美元左右（不同报道为 970 万或 1,000 万），2026-02 上线 — [TechCrunch 2025-12-19](https://techcrunch.com/2025/12/19/known-uses-voice-ai-to-help-you-go-on-more-in-person-dates)
- 社交/商务网络：Articuler AI 获种子轮，做"目标驱动的人脉网络" — [Dealroom](https://dealroom.co/news/162580-articuler-ai-raises-seed-round-to-scale-goal-driven-networking/)（金额和日期未核实）

### Inferences
- 有真实交易的"意图撮合"都是**垂直 + 自有前端**（招聘、约会），没有一个通用的跨助手意图层做出规模。
- Moltbook 的教训有两条：一是"agent 社交"容易出现病毒式虚高数字和安全事故；二是大厂（Meta）愿意收购团队和概念，但没公布产品化路径。
- Agent 协议和目录（NANDA、ANP、Agentverse）解决的是"agent 怎么被找到"，不解决"用户为什么要授权自己的助手去广播意图"这个需求侧问题。

### Gaps
- 没有找到通用的"intent layer"消费级创业公司有可靠用户数或融资的来源。
- Moltbook 被收购后在 Meta 内部的产品化进展：未找到可靠数据。

## 3. 协议与接入现实：MCP、A2A、OpenAI Apps/ACP、AP2/UCP、Visa/Mastercard、Shopify；小团队今天能接什么，应用目录能不能带来用户

### Takeaway
小团队今天唯一现实的"接收用户助手意图"的入口，是**发布一个 MCP server，再包装成 ChatGPT App 或 Claude Connector**。两个目录在 2026-11 都有约 1.5 万个条目，但开发者普遍反映目录几乎不带流量，平台也不提供分析数据。A2A 主要用于企业间 agent 互通，消费者助手不通过它调用外部服务。支付和电商协议（ACP、UCP、AP2、Visa TAP、Mastercard Agent Pay）是给商户和支付方用的，跟 AIDA 的"非交易型撮合"关系不大，而且 OpenAI 已在 2026-03 收缩了 Instant Checkout。

### Cited Findings
**MCP**
- 2025-12-09：Anthropic 把 MCP 捐给 Linux Foundation 下的 Agentic AI Foundation（AAIF），Block 和 OpenAI 为联合创始方，AWS、Google、Microsoft、Cloudflare、Bloomberg 为白金会员 — [AAIF 博客](https://aaif.io/blog/mcp-graduates-to-enterprise-infrastructure-stateless-architecture-formal-governance-and-security)
- 采用数据（各来源口径差异大）：
  - 2026 年初：约 9,700 万月 SDK 下载、1 万+ 公开 server — [DEV Community](https://dev.to/jangwook_kim_e31e7291ad98/mcp-ecosystem-in-2026-from-experiment-to-97-million-installs-1jfi)（二手）
  - 截至 2026-11 中：30 天约 6.56 亿次 npm+PyPI 下载；官方 registry 在 2026-11-15 列出 64,935 个 server — [Digital Applied](https://digitalapplied.com/blog/mcp-adoption-statistics-2026)（二手，未核实）
- 2026-01-26：MCP Apps 作为首个官方扩展发布，可以在对话中渲染交互 UI — [SerpApi H1 2026 回顾](https://serpapi.com/blog/the-state-of-mcp-everything-that-changed-in-h1-2026/)（二手）

**A2A**
- 2025-06 由 Google 捐给 Linux Foundation — [Google Developers Blog](https://developers.googleblog.com/en/google-cloud-donates-a2a-to-linux-foundation/)
- 2026-04 一周年：超过 150 个组织支持，v1.0 稳定规范发布，已进入主要云平台，有企业生产用例 — [Linux Foundation 新闻稿](https://linuxfoundation.org/press/a2a-protocol-surpasses-150-organizations-lands-in-major-cloud-platforms-and-sees-enterprise-production-use-in-first-year)
- 2026-08-17：A2A 并入 AAIF，与 MCP 同属一个基金会 — [Axios 2026-08-17](https://axios.com/2026/08/17/a2a-agentic-ai-foundation-open-ai-standards)、[AAIF 博客](https://aaif.io/blog/a2a-joins-aaif)。另有报道称成员超过 250 家 — [Enterprise DNA](https://enterprisedna.co/resources/news/google-a2a-aaif-agent-protocol-open-standard-august-2026)（未核实）

**OpenAI Apps SDK / ChatGPT 应用目录**
- 2025-12：开放第三方 App 提交，推出应用目录。获批的 App 可被 ChatGPT 推荐或精选 — [OpenAI](https://openai.com/index/developers-can-now-submit-apps-to-chatgpt/)
- 截至 2026-11-16（OpenApps 数据）：ChatGPT 约 15,120 个 App，Claude 约 14,998 个。这些只是上架数，没有安装量或活跃数据。文中还称 2026-07 目录并入更大的 "Plugins" 目录 — [FourWeekMBA](https://fourweekmba.com/ai-chatgpt-apps-top-15000-after-a-75-jump-in-just-23-days/)（未核实）
- 分发现实：OpenAI 开发者论坛上多名开发者反映，除了 bot 流量几乎没有真实访问，要求平台提供分析数据 — [OpenAI Community: When do our apps surface](https://community.openai.com/t/when-do-our-apps-surface-to-users-clarification-requested/1379612)、[Requesting App Store Analytics](https://community.openai.com/t/requesting-app-store-analytics-data/1380883)（轶事证据）

**Claude Connectors Directory**
- 一个 MCP server 目录，覆盖 Claude.ai、桌面端、移动端、Claude Code 和 Cowork，分为 verified 和 community 两类。远程连接器早期仅限付费用户；claude.ai 支持 MCP Apps 的交互 UI — [Anthropic 公告](https://anthropic.com/news/connectors-directory)、[Claude Docs](https://claude.com/docs/connectors/directory)
- 规模（第三方，互相矛盾）：2026-04 有 200+ 一键集成（2 月时 50 个）；另一份列表称两个目录合计 1,625 个 — [DEV](https://dev.to/raxxostudios/claudes-200-connectors-changed-how-i-use-ai-1o3l)、[awesome-claude-connectors](https://github.com/rdmgator12/awesome-claude-connectors)（未核实）

**Agentic Commerce Protocol（ACP）/ Instant Checkout**
- 2025-09-29：OpenAI 和 Stripe 推出 Instant Checkout 和开源的 ACP。首批是美国 Etsy 卖家，Shopify 商户"即将接入"，最初只支持单件购买。Stripe 提供 Shared Payment Token — [OpenAI](https://openai.com/index/buy-it-in-chatgpt/)、[Stripe](https://stripe.com/newsroom/news/stripe-openai-instant-checkout)
- 2026-03：OpenAI 收缩 Instant Checkout。OpenAI 发言人原话是"Instant checkout is transitioning to apps"，即改为在商户自己的 App 内结账，ChatGPT 转向商品发现。原因是采用率低。Forrester 称这是"领先者撤退" — [TechCrunch 2026-03-24](https://techcrunch.com/2026/03/24/openais-plans-to-make-chatgpt-more-like-amazon-arent-going-so-well)、[Forrester](https://www.forrester.com/blogs/what-it-means-that-the-leader-in-agentic-commerce-just-pulled-back/)、[Modern Retail 2026-03-27](https://www.modernretail.co/technology/what-went-wrong-with-chatgpts-instant-checkout/)

**Google AP2 / UCP**
- AP2（Agent Payments Protocol）2025-09-16 发布，可作为 A2A 和 MCP 的扩展，为每笔 agent 交易提供可追溯的授权链 — [TechCrunch 2025-09-16](https://techcrunch.com/2025/09/16/google-launches-new-protocol-for-agent-driven-purchases)
- UCP（Universal Commerce Protocol）2026-01 发布，由 Google 和 Shopify 主导，Etsy、Wayfair、Target、Walmart 参与，覆盖整个购物流程 — [Digital Commerce 360 2026-01-12](https://www.digitalcommerce360.com/2026/01/12/shopify-universal-commerce-protocol-open-standard-agentic-ai/)

**Visa / Mastercard**
- Visa Trusted Agent Protocol 于 2025-10-14 发布，基于 HTTP Message Signatures，用于让商户识别可信 agent — [Visa 新闻稿](https://corporate.visa.com/en/sites/visa-perspectives/press-releases/visa-unveils-trusted-agent-protocol-for-ai-commerce.html)
- Visa 只公布了"数百笔"受控的 agent 发起交易（试点，不是生产量级）。2026 年的 Agentic Ready 计划有 Adyen、Fiserv、Checkout.com 参与。Intelligent Commerce Connect 支持 TAP、MPP、ACP、UCP 等协议 — [Visa 2025 新闻稿](https://investor.visa.com/news/news-details/2025/Visa-and-Partners-Complete-Secure-AI-Transactions-Setting-the-Stage-for-Mainstream-Adoption-in-2026/default.aspx)、[Visa 2026 投资者新闻](https://investor.visa.com/news/news-details/2026/Visa-Opens-the-Door-to-AI-Driven-Shopping-for-Businesses-Worldwide/default.aspx)
- Mastercard：Agent Pay 已推出，与 Microsoft Copilot Checkout 合作，并加入 Google UCP — [Mastercard 2026](https://www.mastercard.com/gb/en/news-and-trends/stories/2026/agentic-commerce-rules-of-the-road.html)

**Shopify**
- Agentic Storefronts 于 2025-12 宣布。商户可在后台一键把商品同步到 ChatGPT、Microsoft Copilot、Google AI Mode 和 Gemini。Shopify 称截至 2026-03-24，"数百万商户"可以向 ChatGPT 用户销售 — [Shopify News](https://www.shopify.com/news/agentic-commerce-momentum)、[Shopify Winter '26](https://www.shopify.com/news/winter-26-edition-agentic-storefronts)
- 争议：有报道称 OpenAI 对通过 ChatGPT 完成的销售收 4% 费用，与 Shopify"无额外交易费"的说法冲突 — [Enterprise DNA](https://enterprisedna.co/resources/news/shopify-agentic-storefronts-chatgpt-commerce)（未核实）
- 2026 Q1 AI 渠道流量增长 8 倍、订单增长 13 倍，是厂商自报数据 — [Shopify](https://www.shopify.com/news/ai-commerce-at-scale)（未核实）

### Inferences
- **小团队能接的：** 写一个 MCP server，提供 `submit_intent` 和 `get_matches` 这类工具，再提交到 ChatGPT App 目录和 Claude Connectors 目录。技术门槛低，同一个 MCP server 可以复用到 Claude、ChatGPT、Gemini/Copilot 等支持 MCP 的客户端。用户的助手负责从对话中提炼意图，并在调用工具前征得用户同意。这在机制上天然满足"不共享聊天记录、只提交用户批准的意图"。
- **分发现实：** 1.5 万个 App 竞争目录位置，没有分析数据，开发者普遍反映没有自然流量。目录本身不能当作获客渠道，冷启动必须靠自有渠道或垂直社群。另外平台的"推荐/精选"由平台算法控制，规则不透明。
- **双边网络的冷启动：** 意图撮合需要双边密度。MCP 只解决接入，不解决流动性。
- 商业协议（ACP、UCP、AP2、TAP）可以作为未来"撮合后成交"的结算层，但 OpenAI 撤回 Instant Checkout 说明，连 ChatGPT 内的交易闭环都还没跑通。

### Gaps
- ChatGPT/Claude 单个 App 的安装量、活跃用户、推荐流量占比：未找到可靠数据（平台未公开）。
- OpenAI 是否允许 App 主动向用户推送匹配通知（异步回推）：本次未找到权威文档说明，需查 Apps SDK 文档。

## 4. 加密领域的"意图中心"架构（Anoma、CoW Swap、UniswapX）：对意图 schema 和 solver 的启示

### Takeaway
DeFi 的 intent 架构把"用户声明想要什么（签名意图）"和"谁来满足它（solver/filler 竞争）"分开，结算时再验证约束。这对 AIDA 的意图 schema 有借鉴意义：结构化约束、有效期、可撤销、多 solver 竞价。但实证表明，真正的双边"需求巧合"（CoW）在 CoW Swap 上不到 1% 的交易量。价值主要来自专业做市方（solver）去满足意图，而不是用户之间直接撮合。Anoma 的通用意图网络到 2025-09 才上线第一阶段主网，跨链和应用层还在测试中，消费级通用意图撮合仍未被证明可行。

### Cited Findings
- Anoma 于 2025-09-29 在以太坊上线第一阶段主网（XAN 代币和治理）。跨链 protocol adapter 只在测试网，部分应用还在等审计 — [Blockworks](https://blockworks.co/news/anoma-launches-on-ethereum)、[Eco 支持文档](https://eco.com/support/en/articles/14799841-anoma-intent-centric-architecture-how-it-works)
- Anoma 的设计中，对手方发现、撮合和结算都在协议内完成。未解决的问题有三个：matchmaker 的活性、普通用户能否不写 Juvix 代码就表达复杂意图、跨链集成。另外，各来源对 Anoma 是否有 mempool 的描述互相矛盾 — [Eco](https://eco.com/support/en/articles/14799841-anoma-intent-centric-architecture-how-it-works)、[Spark](https://www.spark.money/tools/intent-based-trading-protocol-comparison)
- CoW Swap 的需求巧合匹配通常不到日交易量的 1%，主要收益来自批量拍卖和 solver 竞争。CoW 必须自建链下基础设施，用户也必须通过它的前端 — [Blockcrunch](https://blockcrunch.substack.com/p/cow-1inch-uniswap-intents-and-the)、[Spark](https://www.spark.money/tools/intent-based-trading-protocol-comparison)
- UniswapX：用户签名意图，由 filler（solver、做市商、searcher）链下撮合、链上结算。1inch Fusion 起初只有 1inch Labs 自己当 solver，后来才开放 — [Spark](https://www.spark.money/tools/intent-based-trading-protocol-comparison)
- 观点："Intents are just…"（Alliance）一文批评 intent 概念被过度包装 — [Alliance](https://alliance.xyz/essays/intents-are-just)

### Inferences
- 可借鉴的 schema 设计：
  - 意图 = {类型（want/offer/interest）、硬约束、软偏好、披露级别、有效期、撤销句柄、签名/同意凭证}
  - 撮合方（solver）可以是 AIDA 自己，也可以是第三方垂直撮合方（招聘、约会、二手）互相竞争
  - "结算"对应为"双方都同意后才互相披露身份"
- 关键教训：
  - 纯用户对用户的直接匹配极其稀疏（CoW 不到 1%），网络价值要靠**专业供给方或 solver** 来补足流动性
  - solver 生态起步时往往由平台自己做（1inch 先例）
  - 让普通用户写结构化意图很难（Anoma 的 Juvix 问题）。恰好 LLM 助手可以把自然语言转成结构化意图，这是 AIDA 相对加密 intent 的一个实际优势。
- 消费级撮合不需要区块链结算。加密 intent 的信任模型（无需许可、抗 MEV）对 AIDA 的关联度低，可以只借鉴概念。

### Gaps
- Anoma 主网上线后的实际意图量和应用用户数：未找到可靠数据。

## 5. 大平台风险：OpenAI、Google、Anthropic、Meta、Apple 在个人 agent、记忆、社交、商业上的动作

### Takeaway
五家都在做"个人 agent 代你对外行动"，而且已经掌握记忆、社交（群聊、agent 社交）、商业（结账协议）这些拼图。OpenAI 招了 OpenClaw 创始人做个人 agent；Meta 收购了 agent 社交网络 Moltbook，并在开发"帮人实现生活目标"的个人 agent；Google 在 I/O 2026 推出 7×24 的个人 agent Gemini Spark。跨用户撮合目前还没有大厂公开推出，但平台已经具备吸收这一层的能力和动机。AIDA 的可防御性只能来自**跨平台中立性**（同时服务 ChatGPT 和 Claude 用户）加上垂直供给侧。

### Cited Findings
**OpenAI**
- 2025-11-20：群聊向所有登录用户（Free/Go/Plus/Pro）全球开放，最多 20 人。个人记忆不会在群聊中共享 — [TechCrunch 2025-11-20](https://www.techcrunch.com/2025/11/20/chatgpt-launches-group-chats-globally/)、[OpenAI](https://openai.com/index/group-chats-in-chatgpt/)
- Sora App 是独立的 TikTok 式 AI 视频社交 App，有算法推荐 — [eMarketer](https://www.emarketer.com/content/chatgpt-adds-group-chat-turning-ai-collaborative-social-workspace)；2026 年用户数：未找到可靠数据
- 2026-02-15：聘请 OpenClaw 创始人 Steinberger 负责"next generation of personal agents" — [Bloomberg](https://www.bloomberg.com/news/articles/2026-02-15/openai-hires-openclaw-ai-agent-developer-peter-steinberg)
- 商业：Instant Checkout 在 2026-03 收缩，转向 App 内结账和商品发现 — [TechCrunch 2026-03-24](https://techcrunch.com/2026/03/24/openais-plans-to-make-chatgpt-more-like-amazon-arent-going-so-well)
- 平台体量常被引用为约 8 亿用户 — [VentureBeat](https://venturebeat.com/technology/openai-now-accepting-chatgpt-app-submissions-from-third-party-devs-launches)

**Google**
- I/O 2026（2026-05-19）：
  - Gemini Spark 个人 agent 在 Google Cloud 虚拟机上 7×24 运行，先向美国 AI Ultra 用户推出
  - agent 可以跨 App 加购物车，最终结账需用户确认
  - 推出与 Google Wallet 集成的 universal cart
  - Personal Intelligence 于 2026-03 对美国所有用户免费，后扩展到 98 种语言、近 200 个国家和地区

  来源：[Engadget](https://engadget.com/2176896/everything-google-announced-io-2026-gemini-omni-spark)、[MacRumors 2026-05-19](https://macrumors.com/2026/05/19/google-io-2026-roundup/)
- 协议层：AP2（2025-09）和 UCP（2026-01）— 见第 3 节

**Meta**
- 2026-03-10 收购 Moltbook，团队并入 MSL — [TechCrunch](https://techcrunch.com/?p=3100936)
- 另招了 Dreamer 团队（agent 操作系统）做个性化 agent — [PYMNTS 2026](https://www.pymnts.com/meta/2026/meta-recruits-dreamer-team-to-scale-personalized-ai-agents/)
- 报道称 Meta 在开发面向社交用户的个人 agent，"helping people achieve the diverse goals in their lives" — [MediaPost](https://mediapost.com/publications/article/414940/meta-reportedly-developing-agentic-assistant-for-s.html)（上线时间未知）
- 拥有 Facebook/Instagram/WhatsApp 的社交图谱，是做"跨用户撮合"最有天然优势的一家（推断）

**Apple**
- WWDC 2026 发布由 Gemini 底层支持的"Siri AI"和新一代 Apple Foundation Models。Passwords App 用 agent 方式自动登录网站改密码 — [9to5Google 2026-06-08](https://9to5google.com/2026/06/08/siri-ai-gemini-comparison/)
- Siri 能否调用第三方 App 或外部网络：未找到可靠数据

**Anthropic**
- 2025-12 把 MCP 捐给 AAIF；Connectors Directory 和 MCP Apps 已上线 — 见第 3 节
- Claude 在记忆、社交、跨用户方面的 2026 年动作：本次搜索未找到可靠数据

### Inferences
- **被吸收的可能性：** 高，尤其是 Meta（社交图谱 + Moltbook + 个人目标 agent）和 OpenAI（个人 agent 负责人 + 8 亿用户 + 群聊 + 记忆）。平台一旦做"助手之间互相撮合"，只需在自家用户池内完成，不需要第三方。
- **但平台有掣肘：**
  - 隐私和监管风险：OpenAI 明确说群聊中个人记忆不共享，说明平台对跨用户数据流动很谨慎
  - 单一平台的用户池是封闭的，ChatGPT 用户匹配不到 Claude 或 Gemini 用户
  - OpenAI 的 Instant Checkout 收缩说明大厂自己的闭环也会失败，并愿意把交易让给第三方 App
- **AIDA 的窗口：**
  - 跨助手中立层（MCP 一次接入，多个平台通用）
  - 垂直供给侧（像 Jack & Jill 那样双边都有 agent）
  - 同意和披露协议的信任品牌

  风险在于：平台随时可能在目录中降低这类 App 的权重，或者推出原生功能。

### Gaps
- 截至 2026-11，OpenAI、Google、Meta 是否公开宣布过"用户 agent 之间的跨用户撮合/社交发现"功能：本次未找到可靠来源。可能存在本次搜索没覆盖到的 2026 下半年新动态。
- ChatGPT 记忆功能 2026 年的更新、ChatGPT Pulse 的进展：本次未检索到。
- Sora App 和 Meta AI App 的 2026 年用户数：未找到可靠数据。

## 6. 公开数据汇总（用户、融资、采用指标，带日期）

### Takeaway
可靠的硬数据很少。多数"agent 数"是自报或注册数，与真实人类用户差距巨大（Moltbook 自称 160 万 agent，背后约 1.7 万人类所有者）。

### Cited Findings
| 对象 | 指标 | 日期 | 可靠性 | 来源 |
|---|---|---|---|---|
| EigenFlux | 约 2.5k stars / 47 forks / 1,852 commits | 2026-11-26 抓取 | 一手（GitHub 页面） | [GitHub](https://github.com/phronesis-io/eigenflux) |
| EigenFlux | 融资、用户数 | — | 未找到可靠数据 | — |
| Moltbook | 自称 160 万 agent | 约 2026-02-04 | 自报，被质疑 | [ABC/GMA](https://www.goodmorningamerica.com/news/story/ai-social-network-now-16m-users-heres-129848780) |
| Moltbook | 约 1.7 万人类所有者 | 2026-02 | Wiz 调查 | [Fortune](https://www.fortune.com/2026/02/06/moltbook-social-network-ai-agents-cybersecurity-religion-posts-tech) |
| Moltbook | 被 Meta 收购，价格未披露 | 2026-03-10 | 多家媒体确认 | [Bloomberg](https://www.bloomberg.com/news/articles/2026-03-10/meta-to-acquire-moltbook-viral-social-network-for-ai-agents) |
| OpenClaw | 10 万 到 19.6 万 stars（各报道不一） | 2026-02 | 媒体转述 | [Engadget](https://www.engadget.com/ai/openai-has-hired-the-developer-behind-ai-agent-openclaw-092934041.html) |
| MCP | 官方 registry 64,935 个 server；30 天 6.56 亿次下载 | 2026-11-15 | 二手，未核实 | [Digital Applied](https://digitalapplied.com/blog/mcp-adoption-statistics-2026) |
| A2A | 150+ 组织 | 2026-04 | 一手（LF） | [Linux Foundation](https://linuxfoundation.org/press/a2a-protocol-surpasses-150-organizations-lands-in-major-cloud-platforms-and-sees-enterprise-production-use-in-first-year) |
| ChatGPT Apps / Claude 连接器 | 约 15,120 / 约 14,998 个上架 | 2026-11-16 | 二手，未核实 | [FourWeekMBA](https://fourweekmba.com/ai-chatgpt-apps-top-15000-after-a-75-jump-in-just-23-days/) |
| Fetch.ai Agentverse | 200 万到 300 万 agent | 2025-11 到 2026-06 | 自报 / 加密媒体 | [BusinessWire](https://www.businesswire.com/news/home/20251119088395/en) |
| Visa 的 agent 交易 | "数百笔"受控交易 | 2025-12 | 一手（Visa），试点 | [Visa](https://investor.visa.com/news/news-details/2025/Visa-and-Partners-Complete-Secure-AI-Transactions-Setting-the-Stage-for-Mainstream-Adoption-in-2026/default.aspx) |
| Jack & Jill | A 轮 4,000 万美元 | 日期未确认 | 媒体 | [Pulse 2.0](https://pulse2.com/jack-jill-raises-40-million-series-a/amp/) |
| Overtone | 种子轮 1,800 万美元 | — | 媒体 | [Dealroom](https://dealroom.co/news/138951-hinge-founder-raises-18m-for-ai-dating-startup-overtone/) |

### Inferences
- 写报告时，所有"agent 数"都应该和"人类用户数"区分开。目录上架数也不等于用户使用量。

### Gaps
- NANDA 和 ANP 的部署量与用户数：未找到可靠数据。
- ChatGPT/Claude 目录中任何 App 的真实流量：未找到可靠数据。
