# A4 技术竞争调研：让现有网站/服务商「Agent 可发现、可理解、可调用」

查询日期：2026-12-04（所有事实均为「查询 2026-12-04」）

## 方法与可信度说明（请先读）

- **WebFetch 在本会话不可用**：gofastmcp.com、speakeasy.com 返回 DNS 解析失败（会话网络白名单限制），所以没能打开任何原始页面全文。下文**除 GitHub 数据外，所有事实都来自 WebSearch 的结果摘要，统一标注「仅搜索摘录」**。摘要由搜索工具生成，可能有改写，关键数字（价格、日期）在决策前应打开原页复核。
- **GitHub 数据**：`gh api repos/...` 被会话策略拒绝（403，非本会话仓库），改用 `gh api search/repositories`（REST），能返回 stars / license / created_at / pushed_at / archived。这些数据是 **API 直接返回值**（查询 2026-12-04），可信度高。
- **WebSearch 配额中途用完**（每轮共 200 次，各 agent 共用），以下几项**没查到，标为「未核实」**：MCP Registry 是否已 GA（2026 年）、OpenAI 2026 年 commerce 战略的一手声明、Google AI Mode 结账在日本是否可用、WebMCP CG 草案正文、Squarespace / ペライチ / a-blog cms / Movable Type 各自的 MCP 状态（只做过一轮合并搜索，没有结果）。
- 「日本可用性」凡是写「未见」的，都只代表在已查资料里没有找到，不能当作「确认不可用」。

---

## 1. OpenAPI → MCP 自动转换

| 名称 | URL | 许可 / 定价 | 首发 / created_at | 最近活跃 | 核心能力 | 局限 |
|---|---|---|---|---|---|---|
| **FastMCP**（`FastMCP.from_openapi()` / OpenAPI provider） | https://gofastmcp.com/integrations/openapi ；GitHub `PrefectHQ/fastmcp` | Apache-2.0，免费 | 仓库 created 2024-11-30 | pushed 2026-12-04；28,872★ | 读 OpenAPI spec，把每个 endpoint 自动变成 tool，可用 route maps 控制映射方式，组件名取自 operationId | **官方警告**：文档说从 OpenAPI 生成 server 适合起步，但 LLM 用精心设计、人工整理的 server 明显效果更好（仅搜索摘录，原文措辞未逐字核对，gofastmcp.com 不可达）。默认把所有 endpoint 都变成 tool，容易 tool 膨胀 |
| **Stainless**（MCP server generation） | https://www.stainless.com/products/mcp ；https://stainless.com/blog/stainless-is-joining-anthropic/ | 早期文档称 MCP 生成实验阶段对所有用户免费（仅搜索摘录） | — | **2026-05-18 宣布并入 Anthropic，所有托管产品（含 SDK generator）关停**，新注册和新项目不再开放（仅搜索摘录：Stainless 博客、TechCrunch 2026-05-18）。GitHub `stainless-api/mcp-front` 已 archived | 曾经能从 OpenAPI 生成 SDK 和 MCP server | **已退出市场**，不再是可选的竞品或供应商 |
| **Speakeasy / Gram** | https://www.speakeasy.com/pricing ；https://www.speakeasy.com/product/gram ；GitHub `speakeasy-api/gram` | Gram 仓库 AGPL-3.0。现行定价页（仅搜索摘录）：按量付费、无平台费，agent session 存储 $0.35/M tokens，风险扫描 $0.99/M tokens，MCP gateway 出口流量 $20/GiB。早期 beta 博客写「免费层 1K tool calls」；Speakeasy 自己的对比文写「Free；Pro $29/mo」——**各来源不一致** | Gram 仓库 created 2025-08-06 | pushed 2026-12-03；282★ | 从 OpenAPI 生成或托管 MCP，现在定位转向企业 MCP gateway / AI control plane | 定位已偏向企业治理；免费层的具体额度未核实 |
| **openapi-mcp-generator** | https://github.com/harsha-iiiv/openapi-mcp-generator | MIT | created 2025-03-09 | pushed 2026-11-19；651★ | CLI，从 OpenAPI 生成 TypeScript MCP server | 个人维护的社区项目；生成后的质量和描述需要人工调 |
| 其他社区 OpenAPI→MCP | `janwilmake/openapi-mcp-server`（MIT，906★，created 2024-12-07）、`gujord/OpenAPI-MCP`（MIT）、`ckanthony/openapi-mcp` | 开源免费 | 2024-12 至 2025-04 | 活跃度不一 | 同类转换器 | 同质化严重 |
| **Postman MCP Generator** | https://learning.postman.com/docs/postman-ai/mcp-servers/generate/ | 包含在 Postman 内，单独定价未核实 | 未核实 | 文档有 v11 / v12 版本 | 从 Postman API Network 选公共 API 请求，每个请求生成一个 tool，打包成 zip 下载，在本地 Node 18+ 运行，支持 STDIO 和 streamable HTTP（仅搜索摘录） | 只面向 Postman 网络上的公共 API；产出是本地代码，不提供托管 |
| **Mintlify**（文档站自动 MCP） | https://www.mintlify.com/docs/ai/model-context-protocol.md ；https://www.mintlify.com/pricing | 入门层（Hobby / Starter $0）就含 MCP server；第三方称 Pro 约 $450/月（年付）（仅搜索摘录，档位名不一致） | 未核实 | — | 自动为文档站生成并托管 `/mcp`，提供搜索 tool | 只能搜索公开页面，需要登录的文档不行；**只读**，不能调业务 API |
| **AWS Bedrock AgentCore Gateway** | https://aws.amazon.com/bedrock/agentcore/pricing/ | 按量计费。第三方称约 $0.005 / 1,000 次调用；**哪些 MCP 方法计费各来源矛盾**：中文官方页列了 ListTools、CallTool、Ping，Serverworks 博客说只有 tools/call 计费（仅搜索摘录） | 未核实（AgentCore 已 GA，日期未核实） | — | 把 OpenAPI / Lambda / Smithy 目标转成 MCP tools，支持语义搜索 tools | 绑定 AWS；Lambda 等后端另行计费 |
| **Azure API Management**（REST API 暴露为 MCP） | https://learn.microsoft.com/azure/api-management/export-rest-mcp-server ；https://learn.microsoft.com/azure/api-management/mcp-server-overview | 包含在 APIM 各层（classic 和 v2 SKU） | 2025-05 public preview，2025-08 扩展到 v2 | 文档里仍写「preview」，**是否 GA 未核实** | 把 APIM 管理的 HTTP API 一键变成 MCP tools | 只支持 tools，不支持 resources 和 prompts；只能用于 APIM 内的 HTTP API |
| **Google Apigee MCP** | https://docs.cloud.google.com/apigee/docs/api-platform/apigee-mcp/apigee-mcp-overview | 包含在 Apigee | 2025-12-10 宣布（preview）；hybrid 1.17.0 支持（2026-09/10，日期两处不一致） | — | 把 OpenAPI 中的 operations 直接当 tool list，不需要改 API 也不需要部署 MCP server；用 API products 控制哪些 tool 可用以及配额；可在 API hub 发现 | 每个组织最多 1,000 个 MCP tools；preview 状态 |
| **Google MCP Toolbox**（原 genai-toolbox） | https://github.com/googleapis/mcp-toolbox | Apache-2.0 | created 2024-06-07 | pushed 2026-12-04；17,061★ | 面向**数据库**的 MCP server（SQL → tools） | 不是 OpenAPI 转换工具，对「网站业务操作」只是间接相关 |
| **Kong AI Gateway**（AI MCP Proxy 插件 / AI MCP Server entity） | https://developer.konghq.com/mcp/autogenerate-mcp-tools ；https://developer.konghq.com/plugins/ai-mcp-proxy/ | **只在 AI Gateway Enterprise 提供**（需要 license），版本要求 3.12+ | 未核实 | 文档有 v1 / v2 | 不需要 LLM，把 REST 转成 MCP tools，可把多个 API 聚合成一个 MCP 端点；新流程需要 Konnect | 企业付费 |
| **Cloudflare** | 远程 MCP：https://blog.cloudflare.com/remote-model-context-protocol-servers-mcp/ ；OAuth：https://github.com/cloudflare/workers-oauth-provider ；Portals：https://blog.cloudflare.com/zero-trust-mcp-server-portals/ ；Code Mode：https://blog.cloudflare.com/code-mode/ 和 https://blog.cloudflare.com/code-mode-mcp/ | workers-oauth-provider 为 MIT（created 2025-03-11，1,905★，pushed 2026-12-03）；`cloudflare/agents` 为 MIT（6,223★）。Workers 免费计划（第三方称约 10ms CPU、10 万请求/天，未核实） | 远程 MCP + McpAgent 约 2025-03（具体日期未核实）；Portals 2025-08-26 changelog（Open Beta）；Code Mode 2025-09，Cloudflare API MCP 2026-02 | 活跃 | McpAgent 处理 transport 和 auth；OAuth provider 库；**MCP Server Portals** 在一个 URL 后聚合多个 MCP server，套用 Zero Trust 策略并集中日志；**Code Mode** 让模型写 TS 代码调用 API，2 个 tool 覆盖 2,500+ endpoint、约 1,000 tokens（对比原生约 117 万 tokens）；2026-04 Portals 支持 Code Mode | Portals 无法阻止客户端绕过直连，需要源站自己做授权（Cloudflare 自述）。以上均仅搜索摘录 |
| **Zuplo** | https://zuplo.com/docs/mcp-server/introduction ；https://zuplo.com/blog/introducing-remote-mcp-servers | MCP Server handler **所有计划含免费层都可用**；第三方称免费层 10 万请求/月、2 席（未核实） | 未核实 | — | 读 OpenAPI，勾选哪些 operation 变成 tool，复用网关上的 policies；还提供 MCP 调用收费相关能力 | — |
| **Tyk** | https://tyk.io/docs/ai-management/mcps/api-to-mcp ；https://github.com/TykTechnologies/api-to-mcp | api-to-mcp CLI 为 MIT（created 2025-04-23，51★，**pushed 2025-06-27，基本停更**）；网关 API-to-MCP 据称属开源网关（MPL 2.0，未核实） | 2025-04 | CLI 不活跃 | OpenAPI（含 overlays）→ MCP tools；网关可直接从 Tyk OAS API 生成 MCP 代理 | 只支持 Tyk OAS API，不支持 GraphQL 和 Classic |

**本节小结**：「OpenAPI → MCP」至少有 6 个开源实现，所有主流 API 网关和云厂商（AWS、Azure、Google、Kong、Zuplo、Tyk、Cloudflare）都已内建。FastMCP 官方也明确说自动生成只适合起步。Stainless 已退出市场。

---

## 2. 连接器托管与授权

| 名称 | URL | 许可 / 定价（仅搜索摘录） | created_at / 活跃（GitHub API） | 核心能力 | 局限 / 备注 |
|---|---|---|---|---|---|
| **Composio** | https://composio.dev/pricing ；GitHub `ComposioHQ/composio` | SDK 为 MIT。免费层数字**各来源矛盾**：官方页摘录写 $2 一次性额度、托管 app tool calls 每月上限 1 万；第三方写免费 2 万次；自带 OAuth app 可到 10 万次/月。2026-08-15 起 Pro $29/月含 5 万次（第三方） | created 2024-02-23，31,422★，pushed 2026-12-04 | 1000+ 工具连接、托管 OAuth 和 triggers | 以海外 SaaS 为主，日本本土服务覆盖未核实 |
| **Pipedream Connect / MCP** | https://pipedream.com/pricing ；https://pipedream.com/docs/connect/mcp | 开发模式免费；生产环境用 Startup 档，含 100 个外部用户（超出每人 $2）和 1 万 credits，第三方称 $99/月（年付）或 $150/月（月付） | `PipedreamHQ/pipedream` created 2020-01-22，11,810★ | 托管 MCP、处理终端用户 OAuth，数千个 app | 按终端用户计费 |
| **Zapier MCP** | https://docs.zapier.com/mcp/usage ；https://zapier.com/pricing | 正常价每次成功 tool call 消耗 2 tasks；**促销期内（到 2027-01-05）免费**；Free 计划 100 tasks/月（另有旧博客写 750，不一致） | 闭源 | 8000+ app 动作 | 按 task 计费；读写都走 Zapier |
| **Smithery** | https://smithery.ai/docs/build/deployments | 注册表和 CLI 免费，托管有付费层（价格未核实）。**有一篇 2026-10 第三方文章称 Smithery 于 2026-10-31 关停代理 URL、API 和 CLI，未核实**（官方确认没找到） | — | MCP 注册表 + 托管 | 托管状态存疑 |
| **Klavis AI**（Strata） | https://klavis.ai ；GitHub `Klavis-AI/klavis` | Apache-2.0。官方 FAQ 称有免费档；付费价格各来源不一（$19 / $79.2 / $99 起） | created 2025-04-14，5,823★，**GitHub 显示 archived=true**（pushed 2026-11-05）；归档原因未核实 | 开源和托管 MCP servers，Strata 做渐进式工具发现 | 主仓库已归档，持续性存疑 |
| **Arcade.dev** | https://arcade.dev/pricing ；GitHub `ArcadeAI/arcade-mcp` | Hobby 免费：每月 100 次 user challenges、1,000 次标准 tool executions、50 次 pro executions；Growth $25/月 + 用量 | arcade-mcp MIT，created 2024-04-26，1,115★，pushed 2026-12-04 | 专注 **agent 代用户授权**（user challenge / OAuth）和工具执行 | — |
| **Merge Agent Handler** | https://www.merge.dev/pricing/agent-handler | 官方称免费起步，超过免费 tool call 后按量计费；第三方有 Pro $1,000/月、按席位等说法，**互相矛盾** | 闭源 | 统一 API 的 agent 版，带权限和审计 | 价格不透明 |

**本节小结**：「托管 OAuth + 现成 SaaS 连接器」已是红海，免费层普遍有 1,000 到 2 万次调用/月。但这些平台连的都是 **SaaS 的 API（Gmail、Slack 等）**，不是「把任意中小商家的网站变成可调用服务」。日本本土 SaaS 的覆盖度未核实。

---

## 3. 网站内容结构化与发现

### 3.1 schema.org / JSON-LD 与 Google AI Overviews
- Google 的官方「Optimizing your website for generative AI features」指南（仅搜索摘录）说：要出现在生成式 AI 搜索中，**不需要**新建机器可读文件、AI 文本文件、markup 或 Markdown；结构化数据**不是**生成式 AI 搜索的必要条件，也**没有特殊的 schema.org 标记**；但仍建议为 rich results 继续使用结构化数据。技术前提只有「页面已被索引、能带 snippet 展示」。另要求结构化数据与可见文本一致。来源：https://developers.google.com/search/docs/fundamentals/ai-optimization-guide ，https://developers.google.com/search/docs/appearance/ai-features
- 汇总：**目前没有证据显示 Google AI Overviews 对 JSON-LD 有额外加权**（官方明确否认需要特殊标记）。

### 3.2 llms.txt
- 规范：https://llmstxt.org/ ；GitHub `AnswerDotAI/llms-txt`（Apache-2.0，created 2024-09-01，2,711★，pushed 2026-12-03）。
- **Google**：John Mueller 2025-06-17 在 Bluesky 说「目前没有 AI 系统使用 llms.txt」（https://www.seroundtable.com/google-llms-txt-39607.html ，仅搜索摘录）。Search Central 的 AI 指南也说不需要 llms.txt。**矛盾点**：Chrome **Lighthouse 13.3 新增「Agentic Browsing」类别**（Chrome M150 起），其中就有 llms.txt 检查，此外还有 WebMCP tools、agent accessibility、CLS 等检查（https://developer.chrome.com/docs/lighthouse/agentic-browsing ，https://developer.chrome.com/blog/agent-ready-toolkit ，仅搜索摘录）。也就是说，Google 搜索团队说不需要，Chrome 团队却在检查它。
- Gary Illyes 关于 llms.txt 的声明：**未核实**（没有找到）。
- **主要 AI 厂商是否读取**：没有找到 OpenAI、Anthropic、Perplexity 承诺读取 llms.txt 的官方声明（**未核实 / 未见**）。日志研究方面（仅搜索摘录）：Ahrefs 2026-05 分析 13.7 万站点，「97% 的 llms.txt 从未被请求」，请求者中 GPTBot、Claude-Code 排前几位，AI retrieval bot 只占 llms.txt 请求的 1.1%（https://ahrefs.com/blog/llmstxt-study/ ）；Otterly 单站 90 天内 62,100 次 AI bot 访问中只有 84 次访问 llms.txt。
- 结论：llms.txt 生成工具到处都有（Mintlify、Webflow 等都内建），但**实际效用证据很弱**。

### 3.3 Microsoft NLWeb
- https://github.com/nlweb-ai/NLWeb ：MIT，created 2025-04-28，6,265★，**pushed 2026-08-11**（近 4 个月没有推送）；在 Build 2025（2025-05-19）发布，由 R.V. Guha 主导。每个 NLWeb 实例都是一个 MCP server，基于 Schema.org 数据提供自然语言问答（https://news.microsoft.com/source/features/company-news/introducing-nlweb-bringing-conversational-interfaces-directly-to-the-web/ ，仅搜索摘录）。
- Cloudflare 合作：2025-08-28 推出「NLWeb + AutoRAG」，可一键部署 NLWeb Website（https://blog.cloudflare.com/conversational-search-with-nlweb-and-autorag ）。2026 年进展：**未核实**。

### 3.4 Cloudflare 内容侧
- **AI Crawl Control**（原 AI Audit 改名）；**Pay per crawl** 于 2025-07-01 宣布，Cloudflare 作为 Merchant of Record；官方文档 2026-07/08 仍标「private beta」。另据媒体（The Register、TNW，2026-07）报道将改名为「Pay Per Use」、按内容影响 AI 回答付费，**官方未核实**。来源：https://blog.cloudflare.com/introducing-pay-per-crawl/ ，https://developers.cloudflare.com/ai-crawl-control/
- **Markdown for Agents**（2026-02-12 changelog）：客户端发 `Accept: text/markdown`，Cloudflare 在边缘把 HTML 转成 Markdown，返回带 `x-markdown-tokens` 的响应；按 zone 开启；beta，Pro / Business / Enterprise 免费；源站响应上限 2MB。来源：https://developers.cloudflare.com/fundamentals/reference/markdown-for-agents ，仅搜索摘录。
- **Agent Readiness Score / isitagentready.com**：见第 6 节。

### 3.5 WebMCP
- 规范仓库 https://github.com/webmachinelearning/webmcp ：created 2025-08-05，5,100★，pushed 2026-12-03，许可 NOASSERTION（W3C CG）。
- Chrome：blink-dev「Intent to Experiment: WebMCP」于 2026-05-18 获批，**M149 到 M156 做 origin trial**；计划 DevTrial M146，**计划 M157 正式发布**；API 为 `navigator.modelContext`；TAG review 尚未完成；Gecko 和 WebKit 没有公开表态（https://groups.google.com/a/chromium.org/g/blink-dev/c/gmYffo5WOE8 ，仅搜索摘录）。当前实际是否已发布：**未核实**（应查 chromestatus）。
- Mintlify 已把 WebMCP 作为 Pro 功能（仅搜索摘录）。

---

## 4. 商务 / 交易协议

| 名称 | URL | 许可 / 状态 | 时间 | 核心 | 日本商家是否可用 |
|---|---|---|---|---|---|
| **OpenAI ACP + Instant Checkout** | https://openai.com/index/buy-it-in-chatgpt/ ；GitHub `agentic-commerce-protocol/agentic-commerce-protocol` | Apache-2.0，1,614★，created 2025-09-29，**pushed 2026-07-18** | 2025-09-29 发布，首批为 Etsy，Shopify 标为 coming | 与 Stripe 共建的 checkout 协议 | 起步只支持美国交易、单件商品。Checkout.com 2026-04-20 文章称 OpenAI 正从 Instant Checkout **转向「商户自控结账」**，即用 Apps SDK 加委托支付（二手来源，**OpenAI 一手声明未核实**）。日本：**未见** |
| **OpenAI Apps SDK** | https://openai.com/index/developers-can-now-submit-apps-to-chatgpt/ ；GitHub `openai/openai-apps-sdk-examples`（MIT，2,408★） | 基于 MCP（MCP Apps 扩展：`modelcontextprotocol/ext-apps`，created 2025-11-21，3,190★） | 2025-12 开放提交 app 目录 | 在 ChatGPT 内嵌 UI 的 app | 提交时可设「country availability」，日本是否在列：**未核实** |
| **Google AP2** | GitHub `google-agentic-commerce/AP2`（Apache-2.0，3,291★，created 2025-05-30，pushed 2026-06-17） | 据报道已移交 FIDO Alliance，v0.2（仅搜索摘录：https://blog.google/products-and-platforms/platforms/google-pay/agent-payments-protocol-fido-alliance/ ） | 2025-09-16 发布 | Intent / Cart Mandates（签名授权凭证），x402 扩展 | 协议层面不限地区；有日本落地的证据：**未见** |
| **UCP（Universal Commerce Protocol）** | https://www.shopify.com/jp/ucp ；https://developers.google.com/merchant/ucp?hl=ja ；GitHub `Universal-Commerce-Protocol/ucp`（Apache-2.0，3,541★，created 2025-12-31，pushed 2026-12-03） | Google 与 Shopify 共建，2026-01-11 发布，20+ 伙伴（Walmart、Target、Etsy、Stripe、Visa、Mastercard 等） | — | 覆盖发现 → 购物车 → 结账 → 售后；transport 可选 REST / GQL / JSON-RPC / A2A / MCP | Google 日文页是**候补名单（waitlist）**，没有给出日本上线日期（仅搜索摘录） |
| **Shopify** | https://shopify.com/agentic-storefronts ；https://shopify.dev/docs/apps/build/storefront-mcp ；https://shopify.dev/changelog/posts/storefront-catalog-mcp-now-implements-ucp | — | Winter '26 Edition 发布 Agentic Storefronts；2026-03-26 Shopify Japan 发布扩展 | Agentic Storefronts 把商品分发到 ChatGPT、Copilot、Google AI Mode、Gemini；**Storefront MCP 的 catalog / cart tools 已迁移到 UCP（`/api/ucp/mcp`）**，`search_shop_policies_and_faqs` 要在 2027-01-15 前迁到 `ask_business` | 默认可发现、可直接结账的条件写的是「**面向美国买家销售**」的商家；日本商家是否适用：**未核实**（Impress 2026-03-30 的报道也只提到面向美国买家） |
| **Stripe Agentic Commerce Suite** | https://stripe.com/en-jp/newsroom/news/agentic-commerce-suite ；https://docs.stripe.com/agentic-commerce/concepts/shared-payment-tokens | — | 未核实；Sessions 2026 有更新 | Shared Payment Tokens、ACP 对接，通过 Wix、WooCommerce、BigCommerce、Squarespace 等分发 | SPT 文档：**目前只支持美国、加拿大和部分欧洲国家**，日本不在列（仅搜索摘录） |
| **Mastercard Agent Pay** | https://www.mastercard.com/jp/ja/news-and-trends/stories-japan/2026/may/mastercard-completes-first-agentic-transaction-in-japan.html | — | **2026-05-20 宣布完成日本首笔正式环境 agentic 交易**（三菱 UFJ ニコス等发卡行，使用 Payment Passkeys） | 卡组织层的 agent token | 日本有试点；商家侧全面开放时间未核实 |
| **Visa Intelligent Commerce** | https://www.commercepick.com/?p=92068 | — | 「Visa Agentic Ready」计划已在包括日本在内的亚太 10 个市场启动（面向发卡行） | — | VIC 在日本商用的时间：**未核实** |

**本节小结**：交易协议由平台巨头（OpenAI/Stripe、Google/Shopify、卡组织）主导，标准正在向 UCP 收敛（Shopify 已把 Storefront MCP 并入 UCP）。**对日本商家，大部分仍是美国优先或候补名单状态**，这是一个时间窗口，但不是创业公司能主导的协议层。

---

## 5. CMS 插件 / 平台内建

| 平台 | MCP / Agent 状态 | 证据 |
|---|---|---|
| **WordPress** | **Abilities API 已进入 WP 6.9 核心**（自带 3 个默认 ability）；**MCP Adapter** 为官方 canonical 插件，`WordPress/mcp-adapter` GPL-2.0，1,954★，created 2025-07-10，pushed 2026-12-03，仍属 experimental，目标是 v1.0；`WordPress/abilities-api` 仓库已 archived（已并入核心）；**Automattic/wordpress-mcp 已于 2026-01-19 归档**，改用 mcp-adapter；`Automattic/mcp-wordpress-remote`（MIT）仍活跃 | https://make.wordpress.org/core/2025/11/10/ ；https://developer.wordpress.org/news/2026/02/from-abilities-to-ai-agents-introducing-the-wordpress-mcp-adapter/ ；GitHub API |
| **Wix** | 官方 Wix MCP（面向开发和管理）；Wix 官方说「**每个 Wix 站点自动就是一个 MCP server**」（Site MCP） | https://dev.wix.com/docs/api-reference/articles/wix-mcp/about-the-wix-mcp ；https://www.wix.com/blog/do-i-need-mcp-for-my-wix-site （仅搜索摘录） |
| **Shopify** | Storefront MCP → UCP MCP；Dev MCP；Agentic Storefronts | 见第 4 节 |
| **Webflow** | 官方 MCP server（2025-04-08 changelog，同时支持 llms.txt）；GitHub `webflow/mcp-server` MIT，**archived=true**（pushed 2026-11-18），可能已迁到远程托管版（未核实） | https://developers.webflow.com/data/changelog/04082025-mcp-server |
| **Squarespace** | 官方 MCP：**未核实 / 未见**；它是 Stripe ACS 的分发平台之一 | — |
| **HubSpot CMS** | **本地 Developer MCP（含 CMS 主题、模板、模块）2026-02-19 GA**；远程 HubSpot MCP（CRM）2026-04-13 GA | https://developers.hubspot.com/changelog/hubspot-developer-mcp-server-for-app-and-cms-development-now-in-ga |
| **カラーミーショップ（GMO ペパボ）** | **2026-03-09 推出远程 MCP「AI コネクター」，号称「国内 EC 购物车服务首家」**；2026-04-27 起 Premium 计划可用管理后台内的 AI Agent；`pepabo/colormeshop-mcp` 为 MIT，created 2026-04-21 | https://netshop.impress.co.jp/n/2026/03/09/15713 ；https://www.commercepick.com/archives/87361 |
| **BASE** | 官方 MCP：**未见**；有第三方 AnythingMCP 提供的 BASE API v2 MCP（14 个 tool，用个人访问令牌） | https://anythingmcp.com/ja/guides/base-jp-to-mcp |
| **STORES** | 官方 MCP：**未见** | — |
| **STUDIO（studio.design）** | 官方 MCP：**未见** | — |
| **ペライチ / a-blog cms / Movable Type** | **未核实**（合并搜索没有结果，也没来得及逐个查） | — |
| **MakeShop / futureshop** | 官方 MCP：**未见** | — |
| 其他日本 | ストアレコード（零售数据）推出 MCP server | https://netshop.impress.co.jp/r/prtimes/items/000000026.000139864 |

**日本 CMS 份额（W3Techs）**：以「内容语言为日语」统计，WordPress 占已知 CMS 站点的 **83.1%**，Shopify 2.7%，Adobe 2.4%（快照 2025-07-16，https://w3techs.com/technologies/segmentation/cl-ja-/content_management ，仅搜索摘录）。2022-09 为 82.4%。按 .jp 域名的切片**未找到**。Impress Web 担当者 Forum 2026-10 报道称 Shopify、Wix 增长，WordPress 略降（https://webtan.impress.co.jp/e/2026/10/15/53435 ）。STUDIO、ペライチ等在 W3Techs 上的份额：**未核实**。

**含义（推断）**：约 83% 的日语站点用 WordPress，而 WordPress 已有官方 Abilities API 加 MCP Adapter，所以「给 WP 站加 MCP」的技术门槛已被核心解决。剩下的是：哪些 ability（业务动作）要定义、权限怎么设、如何运维。日本本土 SaaS 型 CMS / EC（STUDIO、BASE、STORES、ペライチ）大多还没有官方 MCP，这是空白，但平台方随时可以自己补上（カラーミー已经做了）。

---

## 6. Agent 就绪检测、AI 可见度与 Agent 流量分析

### 6.1 Agent-ready 检测（已核实存在的产品）
1. **isitagentready.com（Cloudflare）**：https://isitagentready.com/ ，Agents Week 期间发布；18 项检查分 5 类（robots.txt、sitemap、Link headers、MCP、OAuth、Agent Skills、agentic commerce 等），等级 0（Not Ready）到 5（Agent-Native）；免费、免注册；提供扫描 API 和 MCP server（仅搜索摘录）。
2. **Chrome Lighthouse「Agentic Browsing」类别**（Lighthouse 13.3 / Chrome M150）：检查 llms.txt、WebMCP tools、agent accessibility、CLS；结果是通过比例而不是 0–100 分；可通过 Chrome DevTools MCP 的 `lighthouse_audit` 调用。https://developer.chrome.com/docs/lighthouse/agentic-browsing ；GitHub `GoogleChrome/lighthouse` Apache-2.0。
3. **websiterating.com「Is Your Website AI Agent Ready」**：https://www.websiterating.com/tools/is-your-website-ai-agent-ready/ （仅搜索摘录确认存在，功能未核实）。
4. **Frase Agent Readiness**：https://www.frase.io/tools/agent-readiness （仅搜索摘录确认存在）。
5. 开源：`agent-next/agent-ready`（MIT，created 2026-01-22，36★）、`itaides/agent-readiness`（MIT）、`ilang-ai/agent-ready-geo`（MIT）——都是小项目。

### 6.2 AI 可见度 / GEO（仅搜索摘录，价格变动频繁）
- **Profound**：2026-09 中旬取消自助式 Starter（$99）和 Growth（$399），现在只有 7 天试用和 Enterprise。
- **Peec AI**：2026-08-14 起改为欧元定价，Starter 约 €70/月（50 个 prompts）。
- **Scrunch**：Core 约 $250/月或企业定制；**据称已被 Sitecore 收购（未核实）**。
- **Otterly.AI**：Lite $29/月起。
- 来源：https://resources.rework.com/tools/aeo-ai-visibility/best-profound-alternatives ，https://www.eclincher.com/articles/profound-alternatives-8-ai-visibility-tools-after-profounds-pricing-change
- **日本本土**：**LLMOチェキ**（株式会社 Itera，2026-07-14 推出，覆盖 6 个 AI 引擎，月 39,800 日元起，https://www.itreview.jp/products/itera-llmo/profile ）；**User Insight「LLMO ダッシュボード」**（https://webtan.impress.co.jp/n/2026/08/05/53095 ）；**AIOGeoScan**（Bennu，https://boxil.jp/sc-aio-llmo-tool/ ）；ITreview 的 AEO/GEO/LLMO 类别收录 38 款产品（https://www.itreview.jp/labo/archives/19309 ）。

### 6.3 Agent 流量分析
- **Known Agents（原 Dark Visitors）**：已改名（https://knownagents.com/posts/dark-visitors-is-now-known-agents ）；旧定价页显示 Free（10 万事件）、$29/月（100 万事件），新定价未核实。
- **Cloudflare Radar AI Insights**：https://radar.cloudflare.com/ai-insights ；2025-07-01 推出 crawl-to-refer ratio，例如 Anthropic 约 50,000:1、OpenAI 887:1、Perplexity 118:1（某个时段的默认视图）（https://blog.cloudflare.com/ai-search-crawl-refer-ratio-on-radar ）。
- **Cloudflare AI Crawl Control**：按站点看 AI crawler 流量并做控制（见第 3.4 节）。

---

## 7. MCP Registry 与 .well-known 发现

- **官方 MCP Registry**：https://registry.modelcontextprotocol.io ；GitHub `modelcontextprotocol/registry`（created 2025-02-05，7,533★，pushed 2026-12-03）。2025-09-08 以 preview 上线（https://blog.modelcontextprotocol.io/posts/2025-09-08-mcp-registry-preview/ ）；2025-10-24 冻结 v0.1 API；pkg.go.dev 可见 v1.x 版本标签（v1.0.0、v1.3.5）。**2026 年是否宣布 GA：未核实**（搜索配额已用完）。定位是「元注册表」，供下游的子注册表 / 市场同步。
- **SEP-2127「MCP Server Cards」**：https://modelcontextprotocol.io/seps/2127-mcp-server-cards ，SEP 列表显示 **Final**。推荐位置是在 streamable HTTP URL 后加 `/server-card`；域级发现用 **`/.well-known/ai-catalog.json`**（AI Catalog），可链接或嵌入 cards；schema 在 experimental-ext-server-card 仓库（仅搜索摘录）。
- **竞争的 IETF 个人草案**：`draft-serra-mcp-discovery-uri-04`（2026-03，`/.well-known/mcp-server`，可选 DNS TXT）、`draft-soden-wellknown-mcp-commerce`（`/.well-known/mcp.json`）、`draft-morrison-mcp-dns-discovery-01`（`.well-known/mcp/server-card.json`）。**路径尚未统一**。Serra 草案特别指出：托管平台上的运营者往往无法在 `/.well-known` 下放任意文件（这正是 SaaS 型 CMS 用户的情况）。

---

## 8. 判断（以下均为推断）

### 已商品化（免费开源或平台内建即可完成）
1. **OpenAPI → MCP 机械转换**：FastMCP、openapi-mcp-generator、Tyk、Zuplo（免费层）、Cloudflare（Workers 免费层 + OAuth 库），以及 AWS、Azure、Apigee、Kong 网关内建。**单靠「转换」没有壁垒**；连 FastMCP 都说自动生成只适合起步。
2. **远程 MCP 托管 + OAuth**：Cloudflare workers-oauth-provider / McpAgent、各 API 网关。
3. **SaaS 连接器 + 代用户授权**：Composio、Pipedream、Zapier、Arcade、Merge，免费层普遍 1K 到 20K 次调用/月。
4. **文档站 MCP / llms.txt / Markdown 输出**：Mintlify 免费层自带；Cloudflare Markdown for Agents 在 Pro 以上计划免费；llms.txt 生成器随处可得（而且效用证据很弱）。
5. **WordPress MCP 化**：Abilities API 已进核心，MCP Adapter 是官方插件。
6. **Agent-ready 基础检测**：Cloudflare isitagentready 免费，Chrome Lighthouse 内建。
7. **AI 可见度监测**：海外有 $29/月起的产品，日本已有 3 家以上本土 LLMO 工具（月 4 万日元档）。
8. **大平台电商的 agent 化**：Shopify（UCP / Agentic Storefronts）、Wix（站点自动 MCP）、カラーミー（远程 MCP）由平台方自己做。

### 仍可能是真实差异化
1. **日本特有业务操作的人工定义（「ability 设计」）**：预约（美容院、诊所、餐厅）、到店取货、代金引换（货到付款）、のし（礼品包装纸）、配送时间段指定、ポイント（积分）、请求书 / インボイス（日本发票制度）等。OpenAPI 往往不存在（中小商家没有 API），需要从网站表单、后台或 LINE 流程**反向建模**成高质量的 tool 描述（含日语参数语义）。这一层是自动转换器明确做不好的。
2. **写操作的授权、审批与结果验证**：现有平台大多解决的是「拿到 token」。「agent 下单或预约之前由人确认」「幂等和重复下单防护」「执行后核对结果（是否真的预约成功）」「失败回滚和通知店主」做得浅；AP2 Mandates、UCP 在协议层定义了一部分，但在日本还没落地。
3. **日本 SaaS 型 CMS / EC 的覆盖**：STUDIO、BASE、STORES、ペライチ、MakeShop、futureshop 未见官方 MCP；而且这些平台用户**无法控制 `/.well-known`**（Serra 草案也指出这一点），需要一个第三方托管的发现和调用层。**风险**：平台方可以像カラーミー一样自己推出（推断：最可能的结局是成为它们的外包或合作伙伴，而不是对手）。
4. **日语语义质量评估**：tool 描述和参数在日语 agent 对话中被正确选中、正确填参的评测（尊敬语、和历、住所格式、全角半角等）。现有 GEO 工具测的是「是否被提及」，不是「能否被正确调用」。
5. **托管可靠性与合规**：个人信息保护法、特定商取引法的表示义务、预约和支付数据的审计日志、SLA；Smithery 托管状态存疑、Klavis 仓库归档、Stainless 关停，说明小型托管商的持续性是买方顾虑，稳定可靠本身可以成为卖点。
6. **时间窗口**：ACP、UCP、Stripe SPT、Shopify Agentic Storefronts 对日本大多是「美国优先 / 候补名单」，Mastercard 刚在日本完成首笔交易。日本商家在协议开放前的「准备度咨询 + 数据整备」有短期需求，但协议本身不应自建。

### 主要风险（推断）
- 平台方内建（Wix 已经「每站自动 MCP」，WordPress 核心有 Abilities，Shopify 有 UCP）会持续侵蚀「转换 / 托管」层。
- 发现标准（Registry GA、server card 路径）尚未定型，过早押注某一路径有返工风险。
- llms.txt 与 schema.org 对 AI 曝光的作用缺乏证据，不应当作核心卖点。
