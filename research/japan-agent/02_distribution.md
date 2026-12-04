# 02 全球平台与 Agent 分发：Agent 为什么会调用我们的工具？

负责：Agent B（全球平台与 Agent 分发）｜研究日期：2026-12-04｜对应 BRIEF §5（全部）与 §4（全球平台部分）

**标注约定**
- **[事实]**：有公开来源，附 URL，除非另注，查询日期均为 2026-12-04。
- **[事实·仅搜索摘录]**：沙盒网络拦截了原页面（developers.openai.com、help.openai.com、modelcontextprotocol.io、smithery.ai、glama.ai、mcp.so、pulsemcp.com、npm 下载 API 等），内容取自搜索引擎摘录，需要人工打开原页复核。
- **[实测]**：本 Agent 直接调用公开 API 得到的数据（方法见附录 A）。
- **[推断]**：基于事实的推理。**[假设]**：待验证。**[建议]**：行动建议。

---

## 0. 执行摘要

1. **MCP Server 发布了，不等于 Agent 会发现它，更不等于会调用它。** [实测] 截至 2026-12-04，官方 MCP Registry 的 latest 版本条目共 **81,951** 个，其中 2026 年 11 月一个月就新增 **31,491** 个。发布者 49,883 个，其中 45,230 个只发布了 1 个 Server。和日本相关的条目约 565 个，其中「法人/インボイス/企业信息」类就有 63 个。Registry 是给客户端和聚合目录用的元数据源，不是流量入口，在这里上架只是「可被索引」。
2. **模型不会到公开世界里「找工具」。** [事实] Anthropic 和 OpenAI 的 tool search 只在开发者或用户**已经配置好**的工具集合里检索（deferred tools）；Claude Code 默认开启 tool search，检索范围同样只是已安装的 Server。所以 Selection 只发生在 Installation 之后，Discovery 实际上要靠**人**来完成：开发者安装，用户在目录里启用，或管理员下发。
3. **真实可接入的渠道有六类**：① 开发者工具里的自助安装（Claude Code、Cursor、VS Code、Gemini CLI，配合 GitHub/官方 Registry/plugin marketplace）；② Claude Connectors Directory（开放提交，默认挂 Community 标签）；③ OpenAI 的统一 Plugin Directory（ChatGPT 与 Codex 共用，开放提交）；④ Apify Store（**唯一自带买家和分成结算的工具市场**，开发者拿 80%）；⑤ 企业侧目录（Copilot Studio 要走认证，Gemini Enterprise 要管理员导入）；⑥ 框架和平台集成（LangChain、CrewAI、Vercel AI SDK、Dify、n8n 等），这一类本质上还是开发者安装。消费者端的「生活服务」入口（Booking.com、Uber、Instacart 等）基本是**品牌方自己的 first-party connector**，第三方没有替代空间。
4. **对「日本生活服务 Gateway」方向最致命的约束**：[事实] Claude 目录审核明确要求「Server 必须调用你自己的 first-party API 或你合法代理的 API，MCP Server 域名应当与你的服务一致」。[推断] 把食べログ、じゃらん、SUUMO 等第三方服务包装成 MCP 再上架消费者目录，基本走不通，除非拿到服务方授权。这条结论把机会推向两头：(a) 帮日本服务方**自己**做 first-party connector（面向网站和服务商的方向）；(b) 只用**我们有权使用的数据**（政府开放数据、自有加工数据、获得许可的数据）做开发者工具。
5. **平台能不能收费、能不能导流**：Claude 目录禁止广告和推广型 Server，工具描述里不得诱导模型调用；OpenAI 的 Apps/Plugins 目前只允许**实物商品**交易，不允许在应用内卖数字商品或订阅 [仅搜索摘录]；Dify Marketplace 只收免费插件。**能在平台内直接按调用收钱的只有 Apify（PPE 按事件计费）和 x402 一类链上支付试验**。其余渠道的变现都要靠「用户在我们自己的站点开户付费，再回到 Agent 里用 OAuth 或 API key 连接」。
6. **平台替代风险很高，而且已经发生**：Claude in Chrome 已 GA（2026-08-26），Gemini in Chrome 的 auto browse 在付费层预览（2026-01-28 起），OpenAI 把 Atlas 的浏览器 Agent 能力并入 ChatGPT 和 Codex（2026-08-09 关停 Atlas）。[推断] 对**只读、低频、公开网页可达**的信息任务，「通用浏览器 Agent + Web 搜索」已经是够用的免费替代。小团队工具要在**结构化、准确、低延迟、低成本、可审计、需要授权或高频批量**这几点上明显胜出，才有存在理由。
7. **10/100/1000 路径（§7）的核心判断**：最初的 10 到 100 人只能靠**手工获客和内容**（日语技术文章、开源仓库、开发者工具的一键安装链接）。100 到 1000 人靠**寄生在已有市场**（Apify Store 的自然流量、Claude/OpenAI 目录、Dify/n8n 等日本开发者常用平台）和**进入一两个 B2B 产品的依赖链**。1000 个活跃用户以上，几乎都来自少数分销方，而不是逐个开发者累积。公开案例显示，单个长尾工具的真实规模通常是**几十个用户、每月几百美元**（Apify 个人开发者自报：3 个月 64 个累计用户、13 个月活、约 $200/月）。日本相关的 MCP 开源仓库 star 最高约 98，连数字厅官方仓库也只有约 80 star。

---

## 1. 分发渠道总表

真实性评级：**A** 已验证可自助接入，有明确流程；**B** 可接入，但需要审核、认证或企业管理员配合；**C** 主要靠合作或谈判，小团队基本不可达；**D** 理论可能，或已关停、在变化中。

| 渠道 | 接入方式 | 审核 | 能否在渠道内收费 / 导流 | 评级 | 来源 |
|---|---|---|---|---|---|
| 官方 MCP Registry | `server.json` + `mcp-publisher` CLI；通过 GitHub 登录（`io.github.<user>/…`）或 DNS/HTTP 验证命名空间 | 只校验 schema、命名空间和包所有权；未见人工内容审核 [仅搜索摘录]；仍是 preview；不支持私有 Server | 无收费机制；只是元数据，供客户端和聚合目录拉取 | A（上架）/ 流量≈0 | https://modelcontextprotocol.io/registry/about （仅搜索摘录）；https://learn.microsoft.com/en-us/dotnet/ai/quickstarts/publish-mcp-registry ；实测 https://registry.modelcontextprotocol.io/v0/servers |
| GitHub MCP Registry + VS Code 内置 MCP gallery | 发布到官方 Registry 后在 GitHub 展示；VS Code 支持一键安装（写入 `.vscode/mcp.json`）；企业可配内部 Registry 和 allowlist | 同上；企业 allowlist 可拦截 | 无 | A | https://github.blog/ai-and-ml/generative-ai/how-to-find-install-and-manage-mcp-servers-with-the-github-mcp-registry/ ；https://code.visualstudio.com/docs/copilot/customization/mcp-servers ；https://github.blog/changelog/2025-11-18-internal-mcp-registry-and-allowlist-controls-for-vs-code-stable-in-public-preview/ |
| Claude Code（`claude mcp add`、plugin marketplace） | 用户自行 `claude mcp add`；或打包成 plugin，进官方 `claude-plugins-official` 或社区 marketplace，也可以自建 marketplace（一个 GitHub 仓库即可） | 自建 marketplace 无需审核；官方 marketplace 需提交 | 无 | A | https://code.claude.com/docs/en/mcp ；https://code.claude.com/docs/en/discover-plugins ；https://code.claude.com/docs/en/plugin-marketplaces |
| Cursor | `cursor://…/mcp/install` 深链和 "Add to Cursor" 徽章；Cursor Marketplace（plugin 形式）；社区目录 cursor.directory | 深链无需审核；Marketplace 审核流程未查到细节 | 无 | A（深链）/ B（Marketplace） | https://cursor.com/docs/mcp/install-links ；https://cursor.com/help/customization/mcp.md |
| Gemini CLI extensions | 从 GitHub URL 安装；公开 gallery，第三方称会自动索引 GitHub，无需手动提交 | 待核实；另有页面称免费层将迁移到 Antigravity CLI | 无 | A/D（产品在变） | https://geminicli.com/docs/extensions/ ；https://geminicli.com/extensions/ |
| **Claude Connectors Directory** | 任何付费 Claude 账户在 claude.ai/directory/manage 提交远程 HTTPS MCP；本地 Server 只能打包进 plugin；需要 OAuth 2.0（访问用户账户时）、隐私政策、文档、每个工具带 `title` 和 readOnly/destructive 注解 | 自动扫描后默认挂 **Community** 标签；被判为高价值的会升级到 **Verified** 人工测试。拒收：catch-all 工具、提示注入式描述、推广产品；**必须调用 first-party 或合法代理的 API**；不收转账/加密货币、AI 生成图像/音视频、广告型软件 | 渠道内无收费；禁止广告和推广；服务本身可以是付费 SaaS（用户 OAuth 登录自己的账户）[推断] | A（Community）/ B（Verified） | https://claude.com/docs/connectors/building/submission ；https://claude.com/docs/connectors/building/review-criteria ；https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy |
| Claude 消费者生活类 connector（Booking.com、Uber、Instacart、Resy 等） | 品牌方自己的 connector，2026-04-23 公布一批 | 合作性质 | 交易回到品牌方站点完成（例如 Booking.com） | C | https://claude.com/blog/connectors-for-everyday-life ；https://developers.booking.com/mcp/booking-connector/about |
| **OpenAI Plugin Directory**（ChatGPT + Codex） | 2026-07-09 起 App Directory 并入 Plugin Directory；plugin = skills + 可选远程 MCP；在 Platform 门户提交；需要在 `/.well-known/openai-apps-challenge` 做域名验证 | 人工审核；拒收需要额外注册或 2FA 的登录流程；需隐私政策；「高满意度」的应用可获得目录推荐或**主动推荐（proactive suggestions）** [仅搜索摘录] | **只允许实物商品交易**（外部结账或测试中的内嵌结账）；不允许数字商品或订阅 [仅搜索摘录] | B | https://developers.openai.com/plugins/deploy/submission ；https://developers.openai.com/apps-sdk/app-submission-guidelines ；https://developers.openai.com/apps-sdk/build/monetization ；https://help.openai.com/en/articles/20001256-plugins-in-chatgpt-and-codex （均为仅搜索摘录） |
| ChatGPT Developer Mode（自定义 MCP） | 用户自己粘贴 MCP URL；写操作需要确认 | 无审核；各套餐资格说法不一（帮助中心称 Business/Enterprise/Edu，开发者文档称 Plus/Pro 也可以） | 无 | A（但只覆盖愿意手动配置的用户） | https://help.openai.com/en/articles/12584461-developer-mode-and-mcp-connectors ；https://developers.openai.com/api/docs/guides/developer-mode （仅搜索摘录） |
| GPT Store | 仍存在；2024 年宣布的美国 builder 收入计划没有看到后续扩展证据 | — | 无明确分成 | D | https://openai.com/index/introducing-the-gpt-store/ ；https://community.openai.com/t/guidance-for-gpt-store-builders-outside-the-us/1357911 |
| Gemini app（消费者）自定义 MCP | 用户粘贴 MCP URL；官方 Connected Apps 50 多个，属于合作 | 自定义 URL 不审核；官方应用是合作 | 无 | A（自定义）/ C（官方） | https://support.google.com/gemini/answer/17209137 ；https://9to5google.com/2026/10/28/gemini-google-connected-apps-platform |
| Gemini Enterprise / Agent Registry / A2A | 管理员把 MCP 或 A2A agent 登记进 Agent Registry 再导入；Agent Card 需 A2A 0.3.0；Google Cloud Marketplace 的合作伙伴 agent 可进 Agent Gallery | 企业管理员加 Marketplace 上架 | Marketplace 计费（企业采购） | B/C | https://docs.cloud.google.com/gemini-enterprise-agent-platform/govern/agent-registry ；https://docs.cloud.google.com/gemini/enterprise/docs/connectors/custom-mcp-server/import-govern-mcp-server-agent-registry |
| Microsoft Copilot Studio | 任何 maker 可在本租户内用向导接入 MCP；**进入 Copilot Studio 目录或跨租户使用必须做 connector 认证**（Partner Center，需完整 OpenAPI 定义） | 认证 | 通过 Microsoft Marketplace | B（单租户）/ C（目录） | https://learn.microsoft.com/microsoft-copilot-studio/mcp-server-certification ；https://learn.microsoft.com/microsoft-copilot-studio/mcp-microsoft-mcp-servers |
| Windows On-device Agent Registry (ODR) | 本地 MCP 包在隔离的 agent session 中运行；远程 Server 需手动注册；开发者页称仍是 private preview | 待核实 | 无 | D | https://learn.microsoft.com/en-us/windows/ai/mcp/overview ；https://developer.microsoft.com/pt-br/windows/agentic |
| **Apify Store** | 发布 Actor（可同时作为 MCP 工具被 Apify MCP Server 调用）；按 Pay-per-event 计费 | 上架审核较轻；按事件收费需要 KYC | **可以收费**：开发者拿收入的 80% 减去平台成本；免费用户不计收入；rental 模式 2026-10-01 退役 | **A（唯一带买家和结算的渠道）** | https://docs.apify.com/platform/actors/publishing/monetize/pay-per-event ；https://docs.apify.com/actors/paid-actors |
| Smithery | 原来是 Registry + 托管代理；**2026-08 被 Arcade 收购，托管代理、API、CLI 已于 2026-10-31 关停**，只保留非代理的公开目录 | — | 无 | D | https://smithery.ai/future （仅搜索摘录）；https://arcade.dev/blog/smithery-joins-arcade |
| mcp.so / Glama / PulseMCP | 社区目录，多数从 GitHub 和官方 Registry 抓取；mcp.so 超过 2.1 万条、Glama 超过 2.3 万条（二手统计） | 轻或无 | 无 | A（上架）/ 流量不明 | https://nordicapis.com/10-interesting-mcp-statistics/ （仅搜索摘录，原站均被沙盒拦截） |
| Composio / Arcade / Zapier 的工具目录 | 它们自己做集成；第三方能否以供应商身份入驻未见公开流程 | — | 它们向开发者收费，不向工具供应方分成（未见公开分成计划） | C | 见 §4 |
| 框架：LangChain（`langchain.mcp` / `langchain-mcp-adapters`）、CrewAI（`crewai-tools[mcp]`）、Vercel AI SDK（`@ai-sdk/mcp`）、LlamaIndex（`llama-index-tools-mcp`） | 都能直接接任意 MCP Server；所以「框架集成」等于写文档、发示例，并争取进官方 integrations 页面 | 进官方文档要 PR 审核 | 无 | A | https://docs.langchain.com/oss/python/langchain/mcp.md ；https://clickhouse.com/fr/blog/how-to-build-ai-agents-mcp-12-frameworks |
| Dify Marketplace | 向 `langgenius/dify-plugins` 提 PR；12 项自动检查加人工审核（约一周）；用户界面文字必须以英文为主 | 有 | **只收免费插件** | A（但不能收费） | https://docs.dify.ai/en/develop-plugin/publishing/marketplace-listing/submit-plugin-to-marketplace ；https://docs.dify.ai/en/develop-plugin/publishing/standards/contributor-covenant-code-of-conduct |

---

## 2. 六个环节怎么在现实中发生

### 2.1 Discovery：谁发现工具？

- [事实] 官方 Registry 自我定位为客户端和下游目录的上游元数据源，不支持私有 Server，仍是 preview，可能发生 breaking change（仅搜索摘录：https://modelcontextprotocol.io/registry/about ）。
- [实测] Registry 的规模和噪声（详见附录 A）：
  - latest 条目 81,951 个，其中 active 80,725、deprecated 1,226；
  - 有远程端点的 56,583 个，有包分发的 30,135 个；
  - 按月新增：2026-06 为 2,298，2026-09 为 9,322，2026-10 为 15,632，2026-11 为 31,491，呈指数式增长；
  - 前 10 名发布者占 17.2%（单个发布者 `io.github.mrfentmen` 就有 4,295 个），描述里提到 x402 链上付费的 2,829 个。
  - [推断] 大量条目是批量生成的 API 包装。在 Registry 里「被看见」的概率接近零，**Registry 只是入场券，不是分发渠道**。
- [事实] 和日本相关的条目 565 个（导出见 `02_registry_jp_snapshot.csv`），按月新增：2026-07 为 48，2026-09 为 75，2026-10 为 162，2026-11 为 176。其中「法人/インボイス/企业核验」类 63 个（如 `com.hojincheck/hojincheck`、`com.jpverify/jpverify`、`com.andque/agent-data`、`app.netlify.japan-data-mcp/japan-data-mcp`）。还出现了物流（Yamato/Sagawa/日本邮政面单）、支付（KOMOJU 的便利店/PayPay 支付）、灾害风险、医疗机构检索、真人跑腿等。[推断] **日本本地数据类 MCP 在供给端已经拥挤**，「第一个做 X 的 MCP」不再构成优势。竞争者核实交给 Agent A。
- [事实] 两家的 tool search 都只在**已声明的工具**里检索：
  - Anthropic：Claude 搜索的是「你的工具目录」（名称、描述、参数名、参数描述），每次默认返回 5 个；文档称工具超过 30–50 个后选择准确率会下降（https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool ）。
  - OpenAI Responses API：只在请求里声明为 deferred 的函数、namespace 或 MCP Server 里检索（https://developers.openai.com/api/docs/guides/tools-tool-search ，仅搜索摘录）。
  - Claude Code 默认开启 tool search（https://code.claude.com/docs/en/mcp ）。
- [推断] 现实中的 Discovery 链路按可达性排序：
  1. 开发者在 GitHub、技术文章、X 或同事推荐里看到，然后手动安装；
  2. 用户在 Claude/ChatGPT 目录里搜索或浏览，然后启用；
  3. 企业管理员统一下发（内部 Registry、allowlist）；
  4. 平台主动推荐（OpenAI 文档提到对高满意度 plugin 做 proactive suggestions，门槛不透明）。
  
  没有任何一条是「模型自己从公网找到你」。

### 2.2 Installation & Authorization：谁来操作？

| 场景 | 谁操作 | 授权方式 | 摩擦点 |
|---|---|---|---|
| 开发者本地（stdio） | 开发者 | 环境变量里的 API key | 需要 Node/Python 环境；我们**看不到使用量**，除非用户主动开启遥测 |
| 开发者远程（HTTP） | 开发者 | API key 或 OAuth | 摩擦最低；我们可以计量 |
| Claude/ChatGPT 消费者目录 | 终端用户点「连接」 | OAuth 2.0（Claude 要求 OAuth；OpenAI 拒收需要额外注册的流程） | **用户必须已经有我们的账户，或在 OAuth 流程中注册**；OpenAI 对「额外注册」很敏感 |
| 企业（Copilot Studio、Gemini Enterprise、VS Code 企业版） | IT 管理员 | 租户级连接、DLP | 需要认证或采购；周期长 |
| 托管 Agent 产品（嵌入 B2B 产品） | 该产品的工程团队 | 服务间密钥 | 一次集成可以带来该产品的全部用户 |

- [事实] Claude 的读写注解直接影响用户是否需要逐次确认：只读工具可以免确认，破坏性工具可以要求确认（https://claude.com/docs/connectors/building/review-criteria ）。ChatGPT 默认所有写操作都要确认，没有 readOnly hint 的工具会被当作写操作（https://developers.openai.com/api/docs/guides/developer-mode ，仅搜索摘录）。
- [推断] 只读、公开数据、免登录的工具，安装摩擦最低，最容易进入日常调用；涉及写操作或交易的工具，每一步都有人工确认，频次天然更低。

### 2.3 Selection：同一任务有多个工具时怎么选？

- **第一层是安装集合**：没装的工具不参与竞争（见 2.1）。[推断] 真正的竞争对手是：用户已经装的通用工具（Web 搜索、浏览器 Agent、Zapier/Composio 这类万能连接器），以及模型自带的知识。
- **第二层是模型在已装工具里匹配**：依据工具名称、描述、参数描述的语义匹配（BM25/regex 检索加模型判断）。[事实] Claude 目录禁止在描述里写「优先调用我」「不要调用其他工具」之类的话，也不得推广产品（review-criteria，以及 Software Directory Policy §2C–E）。[推断] 「SEO 式描述」不可行，只能把描述写得**精确且窄**。
- **第三层是平台的默认配置和品牌**：Claude/ChatGPT 的目录标签（Verified、官方合作）、企业 allowlist、IDE 推荐位。OpenAI 明确提到对高满意度应用做增强分发（仅搜索摘录）。
- **第四层是开发者的工程选择**：开发者自己写 Agent 时，工具是**由人选的**，依据的是覆盖率、准确率、延迟、价格、稳定性、文档和合规（数据许可）。[推断] 在 B2B 场景，这一层比模型选择更重要。
- [事实] 实务中多数用户只配置 2–7 个 MCP Server（调查型二手资料：https://dev.to/grahamduescn/mcp-in-2026-the-numbers-behind-the-ecosystem-explosion-3j72 ，可信度中低）。[推断] 用户的「工具位」很稀缺，要进入这 2–7 个，必须对应高频需求。

### 2.4 Execution：结构化、错误处理、审批与验证

已成为平台硬性要求或审核要点的 [事实]：
- 拆分读写工具，不允许 catch-all 的 `api_request`；
- 错误信息必须可操作，泛化的 500 会被拒；
- 返回体大小要和任务相称，token 节俭；
- 工具名不超过 64 字符；
- 必须带 readOnly/destructive 注解；
- 支持 Streamable HTTP；
- 不得收集多余的对话数据。

来源：https://claude.com/docs/connectors/building/review-criteria ；https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy

[建议] 在平台要求之上，我们自己可以做出差异化的点：
- 每条结果带**来源 URL、取数时间、数据版本**（Registry 里已有不少日本数据 Server 把「source-backed」写进描述，说明这是开发者在意的卖点）；
- 写操作支持幂等键，可以先「预演（dry-run）/报价」再执行；
- 提供面向开发者的调用日志和失败原因看板（可观测性是托管服务付费的主要理由之一，见 Composio/Arcade 的定位）；
- 结果可验证（例如法人番号、インボイス登録番号可回查官方 API）。

### 2.5 Retention：什么工作流会产生高频调用？

- [事实] 公开案例里，持续高调用的工具集中在**开发者日常工作流**：代码文档（Context7，约 6.6 万 star）、浏览器自动化（Playwright MCP 约 4 万 star，browser-use 约 12 万 star）、GitHub（约 3.5 万 star）、爬取（Apify MCP 约 1.9 万 star、Firecrawl 约 8 千 star）。数据来自 GitHub 搜索 API [实测]（附录 B）。一份基于 GitHub star 的研究称 72.6% 的 star 集中在少数头部 Server（https://www.oreilly.com/radar/mcp-in-practice/ ）。
- [事实] Zapier MCP 公开：超过 15 万人跑过 agent 驱动的动作，累计 2,500 万次 tool call，创建了 50 万以上 MCP Server（https://zapier.com/mcp ，仅搜索摘录，未注明时间范围）。[推断] 人均累计约 167 次，说明连接器类工具确实能进入重复使用，但这种体量依托的是 Zapier 已有的 9,000 多个应用和存量用户。
- [推断] 能产生高频调用的场景通常满足：① 嵌在批量或定时流程里（KYB 核验、价格监控、线索补全、合规检查）；② 结果直接进入下游系统（CRM、会计、ERP）；③ 有明确的单位价值（每条记录、每次核验）。一次性问答类（「帮我查东京明天的天气」「这家店评价如何」）大多会被通用搜索或浏览器 Agent 吸收。
- [建议] 证明「用户选我们，不选官方 API、搜索或浏览器 Agent」的方法：对同一批真实任务做 A/B 基准，比较成功率、延迟、单任务成本和可审计性，并公开基准脚本（类似 Arcade 的 ToolBench 思路，但要保持中立）。

### 2.6 Distribution：真实与理论

- 真实可自助：§1 中评级 A 的渠道。
- 需要审核：Claude Verified、OpenAI Plugin Directory、Copilot Studio 认证、Dify。
- 合作才能进：消费者生活服务类 connector，Gemini/Copilot 官方目录位。
- 理论或在变：GPT Store 收入分成、Windows ODR、Gemini CLI（向 Antigravity 迁移）、Smithery 托管（已关停）。
- [推断] **平台更替很快**：一年内发生了 Atlas 关停、App Directory 并入 Plugin Directory、Smithery 托管关停、Claude 目录不再接收 MCPB 本地扩展。分发策略不能押注单一平台的单一形态，应当**一份远程 MCP 核心，加多个薄适配层**（plugin、Actor、Dify 插件、Cursor 深链）。

---

## 3. 平台是否允许收费、导流？

| 平台 | 渠道内收款 | 导流到自有站点 | 广告或推广 | 来源 |
|---|---|---|---|---|
| Claude 目录 | 无 | 允许 `ui/open-link`，声明自有域名后可免确认 | **禁止**广告、赞助内容、以推广为主的软件 | https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy ；https://claude.com/docs/connectors/building/submission |
| OpenAI Plugins | 只允许实物商品（外部结账；内嵌结账对少数商户测试） | 允许外部结账；数字订阅不允许 | 未查到原文（仅搜索摘录） | https://developers.openai.com/apps-sdk/build/monetization （仅搜索摘录） |
| Apify | PPE，开发者拿 80% 减平台成本 | — | — | https://docs.apify.com/platform/actors/publishing/monetize/pay-per-event |
| Dify | 不允许（只收免费插件） | — | — | https://docs.dify.ai/en/develop-plugin/publishing/standards/contributor-covenant-code-of-conduct |
| 官方 Registry、GitHub、IDE | 无机制；可自带 API key 计费 | 自由 | 自由 | — |
| x402 等链上按次付费 | Registry 中 2,829 个条目自称支持；但 Claude 目录一般不收加密货币软件 | — | — | 实测；Software Directory Policy §4A |

[推断] 结论：**商业化必须发生在平台之外**，也就是我们自己的账户、计费、API key 或 OAuth；平台只负责分发和执行。这和 BRIEF §6 的判断一致：免费的是协议和适配层，付费的是托管、授权、可靠性和数据许可。

---

## 4. 全球参照：商业现状

| 公司 | 定位 | 定价（公开） | 公开使用 / 营收数据 | 分发方式 | 来源 |
|---|---|---|---|---|---|
| **Apify** | 爬虫和自动化 Actor 平台加开发者市场 | 平台订阅加用量；Actor 按 PPE 计费，平台抽 20% | [事实] ARR 2,700 万美元，客户超过 2.5 万，活跃开发者 4.6 万（2025-11-03 新闻稿）；累计向独立开发者支付超过 400 万美元，2025 年 9 月单月 56.3 万美元；Store 自称「57,000+ Actors」；第三方统计 2026-05 为 25,787 个 Actor、3,015 个活跃发布者、48 万 30 日活跃用户（未经核实） | 自有 Store 加 SEO 加 MCP Server（apify-mcp-server 约 1.9 万 star） | https://www.einnews.com/pr_news/863598206/apify-bets-1m-on-independent-developers-building-ai-s-missing-tools ；https://natlawreview.com/press-releases/apify-bets-1m-independent-developers-building-ais-missing-tools ；https://apify.com/store.md ；https://signalcensus.pages.dev/articles/apify-store-may-2026-25787-actors-480k-mau |
| **Composio** | 给 Agent 用的工具和授权集成层（1,000+ 工具包） | 免费层约 2 万次调用/月；2026-08-15 起 $29 档从 20 万次降到 5 万次/月，Business $599/月（第三方追踪，官方页面摘录互相矛盾） | [事实] 2025-07 完成 2,500 万美元 A 轮（Lightspeed 领投，累计约 2,900 万美元）；自称 10 万以上开发者、200 多家公司在用 | 开源 SDK（约 3.1 万 star）加托管；Claude Code plugin | https://yourstory.com/ai-story/composio-funding-round-raises-29m-led-by-lightspeed-venture-partners ；https://www.scalekit.com/blog/composio-pricing-change ；https://composio.dev/pricing.md |
| **Zapier（Zapier MCP）** | 把 9,000 多个应用、4 万多个动作暴露为 MCP | 每次成功调用消耗 2 个 task，失败不计；2026-11-23 至 2027-01-05 限时免费 | [事实] 超过 15 万人用过；创建 50 万以上 Server；2,500 万次调用（时间范围不明） | 存量用户加 Claude/ChatGPT/Meta Muse 等平台上的 connector | https://docs.zapier.com/mcp/usage ；https://zapier.com/mcp （仅搜索摘录）；https://zapier.com/blog/zapier-connector-in-muse/ |
| **Browserbase** | Agent 用的云浏览器 | 按用量和档位（官网被拦截，未核实具体价格） | [事实] 2025-06 完成 4,000 万美元 B 轮，估值 3 亿美元（Notable Capital 领投）；2025 年上半年 2 万开发者跑了 5,000 万以上会话，1,000 多家付费客户；2026-06 自报每月超过 3,500 万会话 | 开源 Stagehand（约 2.6 万 star）加 MCP（约 3.4 千 star）加托管 | https://siliconangle.com/2025/06/17/browserbase-reels-40m-browser-automation-tools ；https://builtin.com/articles/browserbase-announces-40m-series-b-funding-20250618 ；https://www.ai.engineer/orgs/browserbase |
| **Pipedream** | 3,000 多个连接器的集成平台，提供 Agent 用的 MCP | — | [事实] 2025-11-19 Workday 签署收购协议，价格未披露，预计在 Workday FY2026 Q4（截至 2026-01-31）完成；超过 5,000 家客户。**是否已完成交割未查到公告，待核实** | 开源组件（约 1.2 万 star）加托管 | https://investor.workday.com/news-and-events/press-releases/news-details/2025/Workday-Signs-Definitive-Agreement-to-Acquire-Pipedream-11-19-2025/default.aspx ；https://siliconangle.com/?p=722058 |
| **Arcade.dev** | Agent 授权和工具执行层（8,000 多个工具、MCP gateway） | 早期公开过：Pro 工具用 Arcade 凭证每次 $0.50，自带凭证每次 $0.01（旧博文，现价未核实） | [事实] 2026-06 完成 6,000 万美元 A 轮（SYN Ventures 领投，Morgan Stanley、Wipro 战略投资，累计约 7,200 万美元）；自称 6 个月内调用量增长 25 倍；**2026-08 收购 Smithery** | 企业销售加 LangSmith 集成加 Smithery 目录 | https://siliconangle.com/2026/06/15/ai-agent-authorization-startup-arcade-nabs-60m-investment/ ；https://arcade.dev/blog/pricing-updates ；https://arcade.dev/blog/smithery-joins-arcade |
| **Smithery** | MCP Registry 加托管代理 | 托管已关停 | [事实] 2026-10-31 关停代理、API、CLI 和 SDK，只保留公开目录（由 Arcade 运营）；2025 年其托管层曝出路径遍历漏洞 | — | https://smithery.ai/future （仅搜索摘录）；https://runtimewire.com/article/arcade-acquires-smithery-agent-tool-supply-chain |
| **Toolhouse** | 托管工具和 Agent 平台 | 用量计费，计算器单价约 $0.005/次（未核实） | [事实] 累计融资约 210 万美元（2024 年 pre-seed）；2026 年未见新融资 | — | https://www.caplight.com/company/toolhouse ；https://toolhouse.ai/pricing |

**从参照中能读出的模式** [推断]：
1. **能规模化收钱的是「横向基础设施」**：授权（Composio、Arcade）、执行环境（Browserbase、Apify）、连接器存量（Zapier、Pipedream）。单一垂直工具的规模化收费案例极少。
2. **整合与收购已经开始**：Workday 收购 Pipedream，Arcade 收购 Smithery，Smithery 的托管业务关停。独立的「MCP 目录或托管」作为业务难以独立存活，**目录本身不是好生意**。
3. **开发者数和付费客户数之间有一个数量级以上的落差**：Browserbase 2 万开发者对 1,000 多家付费客户（约 5%）；Composio 10 万开发者对 200 多家公司。[假设] 我们的漏斗可以先按「注册开发者到付费 1%–5%」规划。
4. **Apify 是对小团队最友好的参照**：自带买家流量和结算，但个体收入高度长尾。[推断] 2025 年 9 月 56.3 万美元除以约 3,000 名活跃发布者，平均约 $190/人/月，中位数应当更低。

---

## 5. 平台替代风险

| 能力 | 现状（事实） | 对小团队工具的影响（推断） |
|---|---|---|
| 浏览器 Agent | Claude in Chrome 2026-08-26 GA，覆盖所有付费套餐，可在用户已登录的 Chrome 会话里自主操作（https://claude.com/blog/claude-in-chrome-generally-available ）；Gemini in Chrome auto browse 2026-01-28 起对 AI Pro/Ultra 预览，可用于购物、订票、订餐（https://support.google.com/gemini/answer/16821166 ）；Project Mariner 2026-05-04 关停，能力并入 Gemini Agent（https://androidauthority.com/google-project-mariner-shutdown-3664323/ ）；OpenAI Atlas 2026-08-09 关停，浏览器 Agent 能力并入 ChatGPT 和 Codex（https://help.openai.com/en/articles/20001371-evolving-atlas-into-chatgpt-for-browser-based-agentic-work ，仅搜索摘录） | 「帮 Agent 操作网站」作为通用能力已经被平台内建，**浏览器自动化型 Gateway 几乎没有独立空间**。剩余空间在于：对抗反爬或登录墙之后的稳定性、批量和低成本、服务端执行（不占用用户浏览器）、合规授权 |
| 原生 connector | Claude 目录官方称「200+」（2026-04），第三方统计（2026-11）为 11,095 个 connector；ChatGPT 目录第三方统计约 1.5 万条 | 头部 SaaS 和生活服务都会提供 **first-party connector**，第三方包装层会被直接替代 |
| 平台自建 Registry 或 Gateway | Google Agent Registry/Gateway；VS Code 企业内部 Registry；Arcade + Smithery | 「Tool Discovery / Registry」方向被平台和资金充足的公司占据 |
| Web 搜索加长上下文 | 各家都内置 | 只读、公开、低频的信息查询会被吸收 |

[推断] **不太会被替代的部分**：
- (a) 需要**数据许可**或**数据清洗与归一**的日本特有数据集。例如跨多个政府源的法人、许认可、处分信息的实体解析，并附带来源证明。
- (b) 需要**对日本线下或非标准流程**的履约（电话、纸面、现场），模型厂商不会做。
- (c) **服务方侧**的 first-party connector 建设、托管和运维：平台要求 first-party，而日本中小服务方没有工程能力。这一点在 §6 详述。

[假设] 平台替代的时间尺度：只读查询类 0–12 个月；需要授权的 SaaS 连接器 6–24 个月（由 SaaS 方自建）；日本本地数据整合和线下履约 24 个月以上。

---

## 6. 对产品方向的含义（交给总控综合）

- [推断] **「日本 MCP Gateway / Marketplace」作为双边平台**：供给端已经拥挤（Registry 中 565 个日本相关条目，且在指数增长），需求端没有天然流量（模型不会自己发现工具），平台目录对第三方包装有 API 所有权限制，独立目录业务在全球范围内都在被整合。**不推荐作为起点。**
- [推断] **面向网站和服务方（让日本服务方拥有自己的 first-party connector）** 与平台规则同向：Claude 要求 first-party 或合法代理，OpenAI 要求域名验证。日本中小服务方缺乏工程能力，可能需要「MCP 生成、OAuth、托管、目录提交材料、监控」的代建和代运维。**需要验证的是：服务方是否愿意付费，以及 Agent 侧是否真的会带来订单或询价**（BRIEF §3 的核心问题）。这是本报告认为最值得做需求访谈的方向之一。
- [推断] **面向开发者的「日本数据 / 核验」工具**：分发路径最清楚（开发者工具一键安装、Apify Store），但供给拥挤。差异化只能来自数据质量、实体解析、来源证明、SLA 和批量价格。更适合作为获客和信任的入口，而不是唯一收入来源。

---

## 7. 获得最初 10 / 100 / 1000 名活跃用户的路径

### 7.1 先定义口径 [建议]

| 指标 | 定义 | 能证明什么 | 不能证明什么 |
|---|---|---|---|
| GitHub Stars / 目录收录 | 累计关注数 / 收录条目 | 曝光 | 安装和使用（日本 MCP 仓库普遍只有 0–100 star） |
| 下载数（npm/PyPI） | 包被拉取次数 | 安装尝试的上限 | 真人使用（含 CI、镜像和机器人拉取） |
| **注册开发者数** | 拿到 API key 或 OAuth client 的不同账户 | 有意向的开发者 | 是否在用 |
| **活跃安装数** | 过去 30 天内至少有 1 次成功调用的不同 key/连接（远程可计量；本地 stdio 只能靠用户同意的可选遥测） | 真实在用的部署 | 背后有多少终端用户 |
| **终端用户数** | 通过 OAuth 连接或经 B2B 客户转发标识（去标识化）的不同人 | 消费者侧覆盖 | — |
| **有效调用次数** | 成功、非重试、非测试、结果被下游使用（或至少成功返回）的调用 | 价值交付量，也是计费基础 | 调用的商业价值大小 |
| 付费账户 / MRR | — | 商业价值 | — |

[建议] **远程优先（Streamable HTTP 加 API key 或 OAuth）**。只有远程调用能在不侵犯隐私的前提下计量活跃安装和有效调用；本地开源版保留，用作信任和自托管入口，遥测必须明确告知、默认关闭（opt-in）。

### 7.2 0 → 10 名活跃开发者（第 1–4 周）

- 选一个**我们有权使用数据、且有批量需求**的工作流。示例：日本法人核验（法人番号 + インボイス + 行政处分 + EDINET），面向 KYB、营销线索清洗、会计 SaaS 开发者。注意 Registry 里已有 63 个同类条目，必须在准确率、实体解析、来源证明和批量价格上做出可测差异。
- 交付形态：
  - 一个远程 MCP；
  - 同一核心的 REST API；
  - 一键安装：Cursor 深链、VS Code（经官方 Registry 进入 GitHub MCP Registry）、Claude Code 自建 plugin marketplace 仓库。
- 获客：日语技术文章（Zenn/Qiita），附可复现的基准；在日本开发者活动上演示。[假设] 前 10 人主要来自**创始团队的直接人脉和文章读者**。研究阶段不对外联系，这一步留到验证阶段执行。
- 证据：Apify 个人开发者自报，首个 Actor 上线 3 个月得到 64 个累计用户、13 个月活、约 $200/月净收入，后降为 51 个累计、12 个月活（https://dev.to/boo_n/3-months-shipping-my-first-apify-actor-64-users-200mo-and-everything-i-got-wrong-52i7 ）。说明**即使在带流量的市场里，单工具起步也是「十位数」级别**。

### 7.3 10 → 100（第 1–3 个月）

- **寄生在已有市场上**：把同一能力发布为 Apify Actor（PPE 计费，自带搜索流量和结算）；提交 Claude 目录（默认 Community）和 OpenAI Plugin Directory；提交 Dify 插件（免费；可作为日本企业用户的入口，但 Dify 要求英文为主的界面文字）。
- **内容和 SEO**：为每个高意图查询写落地页和文档（如「インボイス番号 一括確認 API」「法人番号 MCP」）。目标是在目录和搜索里都能被搜到，不指望 Registry 带来流量。
- **框架示例**：给 LangChain、Vercel AI SDK、n8n 提供可复制的示例，争取进入官方 integrations 页面（PR）。
- 证据：Apify 新开发者普遍反映「Store 算法不透明，前两个月很慢」（https://dev.to/agenthustler/the-apify-actor-survival-guide-why-99-of-scrapers-get-zero-users-and-how-to-fix-it-5eoh ，个人自报）。Apify 用「每个月活用户 $2」奖励开发者（$1M Challenge，上限 $2,000/Actor 即 1,000 MAU），说明 **单个 Actor 达到 50–1,000 MAU 在 Apify 看来就算有意义的规模**（https://www.einnews.com/pr_news/863598206/apify-bets-1m-on-independent-developers-building-ai-s-missing-tools ）。

### 7.4 100 → 1000（第 3–12 个月）

- **进入 B2B 产品的依赖链**：一个会计、HR、营销 SaaS 或 Agent 产品集成我们，就能带来几十到几千个终端用户和稳定的有效调用。[推断] 这时「活跃安装」可能只有几十个，「终端用户」却到了上千，这正是 §7.1 要分开口径的原因。
- **争取 Verified 或推荐位**：Claude 的 Verified 由平台按「对用户高度有用」自动评估升级；OpenAI 对高满意度应用有增强分发。两者都依赖已有的使用数据，属于**结果而非手段**。
- **公开基准和可靠性数据**：公开成功率、延迟和数据新鲜度，作为开发者选型依据（§2.3 第四层）。
- 证据：Browserbase 2 万开发者对 1,000 多家付费客户；Composio 10 万开发者对 200 多家公司；Zapier MCP 的 15 万用户依托存量平台。[推断] 千级活跃用户靠**分销方**获得，而不是逐个开发者获得。

### 7.5 可证伪的阈值（假设，供 §9 实验设计）

| 阶段 | Go 信号 | Kill/Pivot 信号 |
|---|---|---|
| 30 天 | 30 个以上注册开发者、10 个以上活跃安装、至少 3 个周活跃调用方 | 文章和目录带来少于 10 个注册，或 10 个以上注册但 7 日留存为 0 |
| 90 天 | 100 个以上活跃安装或 1 个 B2B 集成；每月 1 万次以上有效调用；1 个付费试点 | 调用集中在一次性 demo，没有周期性调用方 |

依据：参照 Apify 长尾案例（3 个月约 13 MAU）和 Apify Challenge 的 50 MAU 门槛，阈值定在「略高于长尾中位数」。

---

## 8. 未解决问题

1. OpenAI Plugin Directory 的审核时长、拒收原因分布和「proactive suggestions」的触发条件（官网被沙盒拦截，需人工打开原页）。
2. Claude 目录从 Community 升级为 Verified 的实际比例和时间；Community connector 在目录里的默认可见度。
3. 「合法代理」API 的边界：拿到服务方书面授权后，第三方能否以自己的域名上架？需要向 Anthropic 和 OpenAI 的审核规则或法务核实（不对外联系，只能等公开 FAQ）。
4. Workday 对 Pipedream 的收购是否已完成交割，Pipedream 的 MCP 产品后续是否保留。
5. 日本开发者实际使用的 Agent 客户端份额（Claude Code、Cursor、VS Code、Dify、ChatGPT），目前没有可靠公开数据；需要通过访谈或问卷获取。
6. 日本服务方是否会因为「Agent 带来询价或订单」付费建 connector，目前**没有任何公开证据**，必须访谈。
7. 官方 Registry 的条目暴涨（2026-11 单月 3.1 万）中，机器批量生成的比例有多大，Registry 是否会引入质量过滤（可能改变「上架即可见」的前提）。
8. x402 等 Agent 自主付费的真实成交量（Registry 中有 2,829 个条目自称支持，未见独立成交数据）。

---

## 附录 A：官方 MCP Registry 实测方法

- API：`GET https://registry.modelcontextprotocol.io/v0/servers?limit=100&version=latest`，用 cursor 翻页至结束（2026-12-04 执行），共 81,951 条，名称无重复。
- 字段：`server.remotes`（远程端点）、`server.packages`（包分发）、`_meta["io.modelcontextprotocol.registry/official"].publishedAt/status`。
- 日本相关筛选：在名称、标题和描述上做不区分大小写的正则匹配：`japan|japanese|日本|tokyo|osaka|e-stat|estat|rakuten|edinet|houjin|[ぁ-ヿ]`（含平假名和片假名）。共 565 条，其中 460 条有远程端点，导出到 `02_registry_jp_snapshot.csv`。有误报和漏报（例如只写「JP」的条目），只能作为量级参考。
- 局限：Registry 只反映「发布」，不反映安装或调用；`publishedAt` 是 latest 版本的发布时间，旧 Server 发新版会被计入新月份，月度新增因此偏高。

## 附录 B：GitHub 公开数据（gh api search/repositories，2026-12-04）

| 仓库 | Stars | 创建 |
|---|---|---|
| browser-use/browser-use | 122,714 | 2024-10-31 |
| punkpeye/awesome-mcp-servers | 98,792 | 2024-11-30 |
| modelcontextprotocol/servers | 92,514 | 2024-11-19 |
| upstash/context7 | 65,854 | 2025-03-26 |
| microsoft/playwright-mcp | 40,496 | 2025-03-21 |
| github/github-mcp-server | 34,952 | 2025-03-04 |
| ComposioHQ/composio | 31,422 | 2024-02-23 |
| browserbase/stagehand | 26,246 | 2024-03-24 |
| apify/apify-mcp-server | 19,200 | 2025-01-02 |
| PipedreamHQ/pipedream | 11,810 | 2020-01-22 |
| modelcontextprotocol/registry | 7,533 | 2025-02-05 |
| langchain-ai/langchain-mcp-adapters | 3,636 | 2025-02-07 |
| browserbase/mcp-server-browserbase | 3,396 | 2024-12-05 |
| ArcadeAI/arcade-mcp | 1,115 | 2024-04-26 |
| **日本相关（`mcp japan` 按 star 排序前列）** | | |
| kentaroajisaka/tax-law-mcp | 98 | 2026-03-01 |
| digital-go-jp/administrative-procedures-mcp（数字厅） | 80 | 2026-03-20 |
| kentaroajisaka/labor-law-mcp | 67 | 2026-03-03 |
| tysonwu/norikae-mcp | 31 | 2026-01-20 |
| ajtgjmdjp/edinet-mcp | 20 | 2026-02-08 |
| moikdev/mercari-jp-mcp | 15 | 2025-05-06 |
| Izyuusya/japan-data-mcp | 14 | 2026-02-26 |

[推断] 日本相关 MCP 开源仓库的关注度比全球头部低两到三个数量级，连政府官方仓库也是如此。**「开源 + 日本本地数据」本身不会带来自然传播**，需要结合 §7 的分发动作。注：star 不等于使用，见 §7.1。

---

## 9. 对四个问题的输入（以联合创始人视角，Agent B 负责的分发领域）

### ① 我们到底应该做什么？
- **不要做「日本 MCP Gateway / Tool Marketplace / Registry」**。[事实] 供给端：官方 Registry 中日本相关条目约 565 个，且按月翻倍；全球 8.2 万条目。[事实] 目录和托管业务正在被整合：Smithery 托管已关停，并入 Arcade；Pipedream 被 Workday 签约收购。[事实] 平台自建 Registry（Google Agent Registry、VS Code 企业 Registry）。[推断] 小团队在这一层既没有供给优势，也没有需求入口，商业逻辑不成立。
- **不要做「通用浏览器代操作」型 Gateway**。[事实] 三大模型厂商都已把浏览器 Agent 内建进产品（Claude in Chrome GA，Gemini auto browse，ChatGPT/Codex）。
- **值得验证的重新定义**：从「我们做 Agent 的工具」改为「**我们让日本服务方和数据持有方成为 Agent 可用的 first-party 供给**」。依据是平台规则本身：Claude 要求 first-party 或合法代理的 API，OpenAI 要求域名验证。[推断] 平台把门槛定在「服务方自己」，而日本中小服务方没有工程能力，这个缺口不是模型厂商会去填的。产品形态是 connector 代建、托管、OAuth、目录上架材料、调用分析，按服务方收费。**最大的未知是服务方的付费意愿**，必须先访谈，不能先写代码。
- **备选或获客入口**：只用有权使用的数据（政府开放数据加清洗、实体解析、来源证明），做一个窄而准的开发者工具（例如日本法人核验）。它的作用是建立信任和获取开发者，不应指望单靠它撑起收入（Registry 中同类已有 63 个，Apify 长尾工具每月收入在百美元量级）。

### ② 用户或 Agent 为什么会用我们？
- **Agent 不会「因为我们存在」而使用我们**：tool search 只在已安装的工具里检索；Claude 目录禁止在描述里诱导模型调用。能让我们被选中的只有三件事：被安装（人的决定）、描述精确且匹配任务、结果比替代方案更好。
- **人选择我们的可验证理由**：数据准确率和覆盖率、来源可审计、延迟和单价低于浏览器 Agent（浏览器 Agent 慢、贵、不稳定）、批量能力、合规的数据许可。[建议] 公开基准脚本，用「同任务 vs 浏览器 Agent vs 通用搜索」的成功率和成本说话。
- **对服务方而言**：理由不是「拥抱 AI」，而是「Claude/ChatGPT 里有用户在问你的品类，而你不在目录里，竞争对手在」。[假设] 需要找到「Agent 带来询价或订单」的可测证据，否则这个理由站不住。

### ③ 缺少推广资源时，如何获得规模化使用？
- **寄生在已有流量上，而不是自建流量**：Apify Store（自带买家和结算）、Claude 和 OpenAI 目录、开发者工具的一键安装（Cursor 深链、VS Code 和 GitHub MCP Registry、Claude Code plugin）、Dify 和 n8n 等日本开发者常用平台。
- **规模来自分销方，不来自逐个开发者**：千级以上的终端用户靠进入一两个 B2B 产品或 Agent 产品的依赖链。[推断] 第一批销售或 BD 精力应当花在「被集成」上，而不是投放。
- **开源能带来信任，不能单独带来流量**：日本 MCP 开源仓库 star 最高约 98，连数字厅官方仓库也只有约 80。开源要配合日语内容、一键安装和可复现基准。
- **远程优先**：不远程就无法计量活跃安装和有效调用，也就无法证明规模；本地版只做信任入口，遥测必须 opt-in。

### ④ 获得用户和调用量之后，能捕获什么商业价值？
- **平台内基本无法直接收钱**（Claude 目录禁止广告，OpenAI 只允许实物交易，Dify 只收免费插件），价值必须在我们自己的账户和计费体系里捕获：API key 或 OAuth 背后的按量计费、托管 SLA、企业私有部署。
- **可捕获的价值按可信度排序**：
  1. 托管、可靠性、授权管理（Composio、Arcade、Browserbase 已证明开发者愿意为此付费，但这一层是红海）；
  2. 服务方 connector 的代建和代运维年费（待验证）；
  3. 数据许可和清洗后的数据集（取决于数据权利）；
  4. 交易佣金（取决于渠道合同和归因，平台交易回到服务方站点完成，我们几乎无法归因）。
- **漏斗现实**：注册开发者到付费 1–5%（Browserbase 约 5%，Composio 更低）。[推断] 要达到月收入 100 万日元（约 6,500 美元），按 ARPU $50–100 计需要约 65–130 个付费账户，对应约 1,300–13,000 名注册开发者。单靠长尾开发者工具很难做到，这进一步支持「服务方侧收费」或「B2B 集成」路线。
- **如果 MCP 免费、模型厂商内建同等能力，剩下什么**：日本本地数据的权利和清洗质量、服务方关系与运维合同、线下或非标准流程的履约能力。只做协议适配层什么也剩不下。
