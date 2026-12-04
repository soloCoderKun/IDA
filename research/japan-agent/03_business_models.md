# 03 开源 / 闭源、商业模式与单位经济（Agent C）

负责范围：BRIEF §6（开源还是闭源）、§7（商业逻辑、单位经济）。研究日期：2026-12-04。
模型：[`03_models/`](03_models/)（`params.json` + `unit_economics.py` + `results.md`）。

**标注约定**
- 【事实】有公开来源，附 URL 与查询日期。来源分两类：**API 直查**（GitHub Search API、Docker Hub API，2026-12-04 直接取数）和**搜索摘录**（WebSearch 返回的摘录，未逐页打开原文；沙盒内无 WebFetch，npm / PyPI 下载 API 被代理拦截）。搜索摘录里的第三方估算（Sacra、usagepricing 等）单独标「第三方估算」。
- 【推断】根据事实推出的判断。【假设】待测试，模型参数中标 `H`。【建议】我们的主张。
- 不出现没有来源的营收、用户数或日期。查不到的写「未查到」。

---

## 1. 执行摘要

1. **开源能带来分发，但条件很窄。** 有案例：Browser Use、Firecrawl、n8n、Supabase 都靠开源仓库拿到大规模开发者关注，然后融资或商业化。它们有三个共同点：面向**全球**开发者，产品是写进代码里的**通用基础件**（浏览器控制、网页抓取、工作流、数据库），而且有能传播的 demo。日本本地工具的受众小得多，也窄得多。开源对我们主要有三个作用：建立信任、提高在 MCP Registry 里被发现的概率、降低开发者的试用门槛。它本身不是增长引擎。【推断】
2. **Stars 不等于收入。** Composio 在 Series A 时有大量 Stars，但公开的 ARR 只是「超过 100 万美元」（今天 31k Stars）。MCP 官方 Registry 约有 6.8 万个条目，多数已经停止更新。官方 MCP 在挤出社区版：GitHub 官方 MCP 有 35k Stars，原来的参考实现已经废弃；Playwright 官方 MCP 有 40k Stars，社区版只有 5.7k。**谁拥有底层服务，谁就拥有 MCP 分发。**【事实＋推断】
3. **工具调用的单价在被压缩。** Zapier 在 2026-11-23 到 2027-01-05 期间免收 MCP 调用费用；Apify 下调了 compute unit 单价和 Starter 价格；Composio 改成多维计量，每 1k 次调用超额 $4。只做「把东西包成 MCP」的价值在归零。【事实】
4. **单位经济（模型，参数均为假设）：**
   - 按调用计费、基准单价 ¥800/1k 次：月收入 ¥100 万约需 **125 万次有效调用**，¥1,000 万约需 1,250 万次。如果每次调用都要实时开浏览器加 LLM 解析，单次成本约 ¥4，**按开发者工具的市场价无法盈利**。只有「预结构化 / 缓存」架构（单次成本约 ¥0.1）能做出 80% 以上的毛利。
   - 开发者订阅（ARPU ¥6,000）：¥100 万 MRR 约需 **170 个**付费客户，¥1,000 万约需 1,700 个。后者要 24 个月内每月新增约 120 个付费客户，对一个日本本地小众工具来说**不现实**。【推断】
   - 网站 SaaS（ARPU ¥3 万）：¥100 万约需 **33 个**站点，¥1,000 万约需 333 个，但获客需要 BD。
   - 企业合同（ACV ¥600 万）：¥100 万约需 **2 份**合同，¥1,000 万约需 20 份。
   - **低资源团队最现实的 ¥100 万路径是「少量高客单 B2B（2–5 家）加自助订阅长尾」**。只靠 PLG 自助订阅很难过 ¥100 万。¥1,000 万基本需要融资后的 BD 能力，或者一个有网络效应的渠道。
5. **初期推荐【建议】：开源 SDK / 适配器（Apache-2.0）加闭源的数据管线与托管端点（remote MCP + REST），提供免费托管层。** 不开放数据全集，不自创协议标准。收费点放在数据新鲜度与维护、SLA、授权与审计、日元请求书（適格請求書）与日本合规、商业数据许可、私有连接器，不阉割开源功能。并行跑 2–5 家付费试点，验证 B2B 预算。
6. **如果 MCP 成了免费标准，或者模型厂商内建了同等功能：** 协议适配层的价值归零，我们剩下的只有**持续维护、已获授权、经过验证的日本本地数据与执行能力，以及与日本 B2B 买方的合同关系**。商业价值可以独立于 MCP 存在：同一能力同时以 REST、SDK、MCP 交付。但它独立不了「真实工作流需求」。如果没有一个每周都要用的 B2B 工作流，就没有可持续收入。

---

## 2. 五种（加一种）模式比较

模式定义：
- **M1 完全开源**：代码 MIT / Apache，没有官方收费服务，靠赞助或咨询。
- **M2 Open Core / Managed Cloud**：核心开源可自托管，官方托管和企业功能收费（Supabase、PostHog、n8n、Activepieces）。
- **M3 开源 SDK 和适配器，闭源网关 / 数据后端**：客户端、MCP 薄封装开源，数据管线、授权、计费闭源（Composio、Apify 的 Crawlee/SDK 加平台、Firecrawl 的 MCP Server）。
- **M4 闭源 SaaS / API**：全部闭源，按调用或订阅收费。
- **M5 开放工具规范，收费做验证、托管和分发**：公开规范或 schema，收费卖认证、托管、目录、监控（MCP Registry 加 Smithery / Glama 一类）。
- **M6（许可证变体）Fair Source / Source-available**：源码可见，但禁止竞争性托管（n8n Sustainable Use License、Sentry FSL、HashiCorp BSL），可以叠加在 M2 或 M3 上。

| 维度 | M1 完全开源 | M2 Open Core / Cloud | M3 开源 SDK + 闭源网关 | M4 闭源 SaaS/API | M5 开放规范 + 收费验证/分发 |
|---|---|---|---|---|---|
| 获客成本 | 低（靠 GitHub / 社区）；但日本小众工具曝光有限【推断】 | 低—中；开源版本身就是获客渠道 | 低—中；SDK 进入开发者代码和 Registry | 高；没有开源曝光，需要内容、SEO、BD | 中—高；要先说服供需两侧采用规范 |
| 自然传播 | 最强（可 fork、可嵌入） | 强 | 中—强（SDK 可传播，后端不可） | 弱 | 取决于规范是否成为事实标准；MCP 已占据协议层，新规范很难 |
| 社区贡献 | 有可能，但真实贡献集中在少数核心者【推断】 | 中；连接器 / 插件类贡献较多（n8n、Activepieces 的节点、pieces） | 中；适配器可以接受贡献 | 无 | 低—中；规范讨论多，代码少 |
| 维护成本 | 高且无收入抵消；issue 和自托管支持负担重（PostHog 2023 年因此放弃 K8s 自托管） | 高；要同时维护自托管和云两套部署 | 中；开源面小，自托管支持少 | 中；只维护一套 | 高；认证和监控要人力 |
| 商业转化 | 极低；没有收费对象 | 中；靠托管便利、企业功能 | 中—高；调用必然经过付费后端 | 直接；但漏斗顶部小 | 不确定；买方是谁不清楚（见 §7） |
| 许可证 | MIT / Apache-2.0 | 核心 Apache / MIT，企业目录商业许可（Activepieces `ee/`），或 AGPL / SUL | SDK MIT / Apache；后端专有 | 专有 | 规范用 CC-BY / Apache；服务专有 |
| 被复制风险 | 最高（云厂商、竞品可直接托管） | 高；AGPL / SUL / FSL 可缓解 | 低—中；被复制的只是薄封装，数据管线不公开 | 低（但功能可被模仿） | 高；规范谁都能实现 |
| 数据与客户关系控制 | 无；用户本地运行，我们看不到 | 部分；只有云用户可见 | 强；所有调用经过我们的端点（用户知情） | 强 | 中；控制目录，不控制调用 |
| 平台依赖 | 低（代码在用户手里） | 中 | 中；依赖 MCP / 模型厂商的接入方式，但可以多协议交付 | 中—高；分发依赖平台目录或 SEO | 高；依赖 MCP 生态和官方 Registry 不吸收这一层 |
| 长期护城河 | 品牌和维护者地位 | 托管运营能力、品牌、企业功能 | **数据管线、授权关系、可靠性记录** | 数据、客户合同 | 网络效应（如果成为默认目录），但官方 Registry 已占位 |
| 对我们的适配度【推断】 | 低 | 中（适合以后有 on-prem 需求时） | **高** | 中（适合高价值 B2B 数据） | 低（见 §4.4 Smithery 案例） |

### 2.1 许可证选择（适用于我们的代码）

| 许可证 | 性质 | 适合放什么 | 风险 / 备注 |
|---|---|---|---|
| MIT | 宽松 | SDK、示例、MCP 薄封装 | 任何人都可以闭源再托管；对薄封装无所谓 |
| Apache-2.0 | 宽松，含专利授权 | SDK、适配器、schema（**推荐默认**） | 同上；企业法务更熟悉 |
| AGPL-3.0 | 强 copyleft，网络使用也要开源 | 如果以后开源服务端 | 很多企业禁用 AGPL 依赖（推断）。Firecrawl 主仓用 AGPL、MCP Server 用 MIT（API 直查），是「服务端 AGPL + 客户端 MIT」的组合 |
| BSL 1.1 | 源码可见，限制生产 / 竞争用途，到期转开源（默认 4 年） | 不推荐初期使用 | HashiCorp 2023 年改 BSL 后社区 fork 出 OpenTofu（Linux 基金会托管），信任受损 |
| FSL（Sentry） | 禁止竞争性使用，2 年后转 Apache / MIT | 以后开源服务端时的选项 | 不是 OSI 开源，会被部分社区排斥 |
| n8n Sustainable Use License | 允许内部商用，禁止作为服务转售 | 同上 | 不是 OSI 开源；n8n 用它仍做到大规模采用，说明对**终端使用者**影响有限，对**嵌入方**有约束 |

教训【事实＋推断】：HashiCorp（BSL）、Elastic（2024 年重新加入 AGPL 选项）、Redis（2025 年 Redis 8 改为 AGPL 可选，此前社区 fork 出 Valkey）说明**中途收紧许可证的代价很高，中途放宽也难找回信任**。所以一开始就要想清楚哪些代码开源、用什么许可证。对我们而言，最省事的做法是：只开源那些被复制也不伤害商业的部分（SDK、薄封装），开源部分用 Apache-2.0。

---

## 3. 案例证据

### 3.1 案例表

GitHub 数据：GitHub Search API 直查，2026-12-04。Docker 数据：Docker Hub API 直查，2026-12-04。资金和营收：搜索摘录，查询于 2026-12-04。

| 项目 | 许可证（GitHub 识别） | Stars / Forks | 其他使用信号 | 资金 / 营收（公开） | 对我们的启示 |
|---|---|---|---|---|---|
| Supabase | Apache-2.0 | 115.8k / 15.1k | Docker `supabase/postgres` 2,820 万次 pull；官方称累计创建 4,400 万+ 数据库（页面无日期）[1] | 2025-04 Series D $200M（$2B 估值）；2025-10 Series E $100M（$5B）；2026-06 Series F $500M（$10.5B post）[2]。ARR：第三方估算 2025-08 约 $70M，2025 年末约 $101M（Sacra）[3] | 开源加托管 Postgres，托管便利是付费理由；但它卖的是**通用基础件**，受众是全球开发者 |
| PostHog | NOASSERTION（MIT 加 `ee/` 商业目录） | 41.4k / 3.8k | Docker 3,680 万次 pull | 2025-06 Series D $70M（$920M，Stripe 领投）；2025-09 Series E $75M（约 $1.4B）[4]；公司只说「multiple $10s of millions ARR」；第三方估算 2026-02 约 $58M [5] | 2023-02 停止 K8s 自托管支持：只有约 3.5% 用户用 K8s，「自托管既服务不好免费用户也服务不好付费用户」[6]。**自托管支持是成本，不一定是收入** |
| n8n | NOASSERTION（Sustainable Use License） | 213k / 61.7k | Docker `n8nio/n8n` **2.95 亿次 pull** | 2025-03 Series B $60M；2025-10 Series C $180M（$2.5B 估值）[7]；Series C 时 ARR 超 $40M（同比约 10 倍）；第三方估算 2026-04 约 $100M [8]；2026-05 SAP 以 $5.2B 估值入股（摘录）[8] | Fair-code（禁止转售托管）仍做到大规模传播，说明许可证对终端用户的增长影响小；默认开启遥测，可用 `N8N_DIAGNOSTICS_ENABLED=false` 关闭 [9] |
| Activepieces | NOASSERTION（核心 MIT，`packages/ee` 商业许可）[10] | 25.9k / 4.6k | Docker 251 万次 pull | CB Insights 只列出 YC $0.5M [11]；ARR $1.7M 只见于聚合站，**未核实** | 少资金、MIT 核心加企业功能收费，可以存活，但规模远小于 n8n（同赛道，同为开源）。**开源不保证分发**；先发和品牌占了大头【推断】 |
| Firecrawl | AGPL-3.0（主仓）；MCP Server MIT | 216.5k / 11.6k；MCP Server 8.0k | — | 2025-08 Series A $14.5M（Nexus 领投）[12]；TechCrunch 报道 Series A 时已盈利（摘录）；2026-09 有约 $75M Series B 的报道，规模说法不一致 [13]；ARR 未公开 | **最接近我们形态的成功案例**：开源抓取引擎加托管 API 按 credit 计费（$83/月 10 万 credits 起）[14]。但它服务全球「网页→LLM」通用需求 |
| Browser Use | MIT | 122.7k / 13.7k | — | 2025-03 Seed $17M（Felicis 领投）；融资时 5 万+ Stars；起步是约 5 周做成的 demo，然后开源 [15]；营收未查到 | 支持「开源 demo → 爆发 → 融资」，但这是对标 OpenAI Operator 的全球热点题材 |
| Composio | MIT | 31.4k / 5.0k | — | 2025-07 Series A $25M（Lightspeed 领投），总额约 $29M；Series A 时 ARR「超过 $1M」；200+ 企业客户（含 Glean）[16] | **反例 / 警示**：Stars 和关注度高，收入相对小；定价从「$29 含 20 万次调用」改成「$29 含 5 万次 + 超额 $4/1k」[17]，说明调用量本身的单价在下降，同时厂商在寻找新的计量方式 |
| Apify（Crawlee、SDK、Store） | Crawlee Apache-2.0；`apify-mcp-server` MIT | Crawlee 26.7k；apify-mcp-server 19.2k | Store 上万个 Actor | 新闻稿称 ARR $27M、2.5 万+ 客户（日期不明）；2025-09 单月向社区开发者分成 $56.3 万 [18]；2026-10 报道开发者每月收入 $170 万+（二手）[18] | M3 加**市场分成**模式可行。对我们：**把日本工具上架到现成市场（Apify Store 等）是低成本的分发实验**，比自建市场现实 |
| LangChain | MIT | 150.4k / 25.2k | — | 2025-10 Series B $125M（$1.25B，IVP 领投）[19]；LangSmith ARR $12–16M 为 TechCrunch 匿名来源 [19] | 开源框架本身不收费，收入来自闭源的可观测性产品 LangSmith。**开源带来的是分发，变现靠旁边的闭源服务** |
| GitHub MCP（官方） | MIT | 35.0k / 5.5k | — | GitHub 官方，2025-04 公开预览；与 Anthropic 合作用 Go 重写参考实现；原 `@modelcontextprotocol/server-github` 已废弃 [20] | **官方一出，社区版和参考实现就被替代** |
| Playwright MCP | 官方 `microsoft/playwright-mcp` Apache-2.0；社区 `executeautomation/mcp-playwright` MIT | 官方 40.5k（2025-03 创建）；社区 5.7k（2024-12 创建，更早） | — | — | 社区版先发 3 个月，仍被官方大幅超过。**先发不构成护城河；品牌和底层所有权决定选择** |
| MCP 官方 Registry | — | `modelcontextprotocol/servers` 92.5k | 2026-11-19 约 67,576 个条目，30 天新增约 2 万；2026-10 有约 66% 提供 remote endpoint；分析指出多数服务器停止更新 [21] | — | **上架不等于分发**。remote endpoint 已成主流，托管是默认形态 |
| Smithery | — | — | 托管 MCP 曾有调用计数 | 资金未查到；Smithery 的 MCP Proxy 和 managed identity 于 10-31 关停，目录改由 Arcade.dev 提供（年份未从摘录确认）[22] | **M5 风险**：独立的「注册表 + 托管代理」中间层很难单独成立 |

### 3.2 小团队没有推广资源时，开源是否更容易获得分发？

**支持的证据【事实】**：Browser Use（demo → 开源 → 数月后 $17M seed）、Firecrawl（YC 小团队，开源后到 Series A 时已盈利）、n8n（2.95 亿次 Docker pull）都说明，开源仓库可以**代替广告**成为第一批开发者的获客渠道。

**反驳或限定的证据【事实＋推断】**：
1. **品类决定上限。** 上述成功案例都是全球通用基础件。日本本地工具（法人信息、交通、行政等）面向的是「需要日本数据的开发者」，这个池子小得多。合理预期是数百到数千 Stars，不是数万（推断，没有直接对照数据）。
2. **官方会进场。** GitHub、Microsoft 的官方 MCP 迅速替代社区版。日本也一样：一旦某数据源的所有方（例如交通、地图类公司或政府平台）推出官方 MCP，第三方薄封装就失去意义。所以要做的是**数据源所有方不会做、或者做不好**的东西：跨源整合、归一化、实体对齐、更新监控。
3. **关注度不等于付费。** Composio 的 Stars 和收入不成比例。开源 SaaS 免费到付费的转化率常被引用为 0.5–3%（getmonetizely 博客，方法未披露 [23]）；MongoDB 曾被引述转化率 <1%（同源，二手）。
4. **同赛道的第二名开源项目会被第一名压住。** Activepieces 对 n8n：同为开源，Stars、资金、pull 量相差一到两个数量级。
5. **自托管有反向成本。** PostHog 停止 K8s 支持。

**结论【推断】**：对我们来说，开源最有价值的场景是**开发者把我们的 SDK 或 MCP 写进他们的 Agent 代码**，这会带来持续调用，而调用经过我们的托管后端。开源整个服务端换来的增量分发有限，却会放弃数据与客户关系的控制。M3 是性价比最高的组合。

---

## 4. 本地自托管开源 MCP 的使用规模：怎么度量

### 4.1 各指标能证明什么

| 指标 | 能证明 | 不能证明 | 失真来源 | 合规获取方式 |
|---|---|---|---|---|
| GitHub Stars | 关注度、「收藏」意图；对融资和 Registry 排序有用 | 安装、使用、留存 | 营销活动、刷星、热榜效应；Stars 只增不减 | 公开 API |
| Forks / 外部 PR | 有人改代码，代表更深的投入 | 生产使用 | 教学 fork | 公开 API |
| npm / PyPI 下载 | 安装尝试的量级和趋势 | 活跃使用、去重用户 | CI 重复安装、镜像、依赖传递（一个热门包依赖我们就会虚高） | 公开统计（pypistats、npm downloads API；本沙盒被拦截，未取数） |
| Docker pulls | 部署尝试量级 | 运行中实例数 | 自动更新（Watchtower 等）反复拉取；n8n 的 2.95 亿次不能理解为 2.95 亿个实例 | Docker Hub API |
| Registry 条目、目录展示 | 被收录 | 被选择、被调用 | 目录之间互相抓取 | 公开 |
| 依赖方（GitHub dependents、代码搜索） | 有项目在代码里引用 | 是否在生产中运行 | 示例仓库 | 公开 |
| 可选遥测（opt-in） | 实际运行实例数、版本分布、工具级调用次数（无内容） | 未开启遥测的用户（通常是大多数企业） | 开启率偏差 | 首次运行时明确征询；公开字段清单；一个环境变量即可关闭 |
| 默认开启遥测（opt-out，如 n8n） | 覆盖面更大 | — | — | **不建议用于日本 B2B 场景**：企业安全审查会把它当减分项；涉及个人信息时还要确认 APPI 上的利用目的通知（需法律核实）【建议】 |
| 托管调用（remote MCP / REST） | **真实使用、留存、哪些工具有价值、可计费** | 自托管用户的使用 | 测试和脚本流量（需按 key 去重、排除健康检查） | 用户主动使用我们的服务，按服务条款记录元数据 |
| API key 签发 / 活跃 key | 开发者人数、激活 | 终端用户人数 | 一人多 key | 注册时取得 |
| 付费与续费 | 真实价值 | — | — | 账单 |

### 4.2 推荐的度量体系【建议】

把 BRIEF §5 要求区分的四个数字分开统计：
1. **开发者数**：签发 API key 并完成首次成功调用的开发者（托管侧可精确统计）。自托管侧只用「opt-in 遥测实例数」做下限估计，加上「下载量 ÷ 经验系数」做上限估计，**以区间报告，不报点值**。
2. **活跃安装**：过去 28 天有成功调用的 key 数，加上过去 28 天有心跳的 opt-in 实例数。
3. **终端用户数**：我们通常无法知道，也不应该追踪（终端用户在开发者的 Agent 里）。只有当开发者用我们的 OAuth / 用户授权流时，才能得到「授权用户数」这个指标。
4. **有效调用次数**：成功、非测试、去重重试后的调用。这是唯一和收入直接挂钩的使用指标。

**设计上让托管成为默认，同时保留自托管**：MCP Registry 中约 66% 的服务器提供 remote endpoint [21]。开源包的默认配置指向托管端点（免费层），同时文档里写清楚如何自托管、如何关闭遥测。这样无需强制转发，也能自然看到大部分使用。**不做的事**：未告知的 phone-home、收集查询内容、要求自托管版本强制经过我们的服务器、用许可证条款强迫上报。

---

## 5. 免费层与收费层设计；数据权利

### 5.1 分层原则

**开源和免费层要完整可用，付费买的是「我们持续运营所产生的东西」，不是被拿掉的功能。**【建议】

| 层 | 内容 | 为什么不算阉割 |
|---|---|---|
| 开源（Apache-2.0） | SDK（TS / Python）；MCP 薄封装；连接官方免费数据源（如法人番号、gBizINFO 等，具体许可以 04 报告为准）的本地版适配器；schema 定义；示例 | 用户自己跑，所有功能都在 |
| 免费托管层 | 每月少量有效调用（额度待测试）；社区支持；标准速率 | 降低试用门槛，也是唯一能看到真实使用的渠道 |
| 付费：开发者 / 团队 | 更高额度与速率；**数据新鲜度保证**（我们维护同步管线，自托管版需要用户自己同步）；跨源归一化和实体对齐结果；调用日志、监控与告警；Webhook / 变更通知 | 这些是持续的运营成本，自托管用户也要付出同等成本（服务器、维护时间） |
| 付费：企业 | SLA；凭证保管与 OAuth 授权管理；审计日志；日本区域数据驻留；**日元计价、適格請求書（发票制度）、银行转账**；安全问卷与合同（NDA、个人信息处理委托）；私有连接器 | 日本 B2B 采购的硬性要求【推断】，与开源功能无关 |
| 付费：数据许可 / 高价值执行 | 上游商业数据的转授权（按源单独定价）；需要人工兜底或电话确认的高价值任务（按成功任务计费） | 成本由第三方或人工产生，只能付费 |

### 5.2 哪些数据可以用，哪些不应收集【建议，涉及法律处需专业核实】

| 可以使用 | 条件 |
|---|---|
| 托管服务的运营元数据：调用次数、工具名、延迟、错误码、计费量 | 服务条款与隐私政策写明用途（服务提供、计费、改进可靠性） |
| opt-in 遥测（版本、实例匿名 ID、工具级计数） | 明确征询、字段公开、可关闭 |
| 客户明确授权、写进合同的数据（例如用于改进其私有连接器） | 合同限定用途 |
| 开放数据 | 遵守各源许可（署名、禁止事项），转售前逐源核实（交给 04 报告） |

| 不应收集或使用 | 理由 |
|---|---|
| 调用的参数和内容（查询文本、终端用户输入）用于训练、转售或分析画像 | 超出提供服务的必要范围；涉及个人信息时违反 APPI 的利用目的限制和第三方提供限制（需法律核实） |
| 终端用户的个人信息（除非流程本身需要，例如代办预约，且有明确同意） | 同上；数据最小化 |
| 凭证明文、可复用的 cookie / session | 安全风险；改用 OAuth 和凭证保管 |
| 违反网站条款抓取的数据作为可售数据 | 不能把技术上可行当成合法可商用（BRIEF §8） |
| 自托管用户的未同意遥测 | 信任和合规 |

**「出售用户数据」不应出现在任何商业模型里。** 可以卖的是：我们自己合法取得、加工、维护的数据集或数据服务，以及运营能力。

---

## 6. 商业逻辑：各方向

### 6.1 BRIEF §3 各方向

| 方向 | 购买者 | 为什么买 | 现有替代 | 有预算吗 | 使用频率 | 可验证的付费意愿 | 定价单位 | 毛利【推断】 | 获客 / 留存 | 可扩张性 | 被平台绕开的风险 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 面向人（日本生活 Personal Agent / 垂直 AI 应用） | 消费者；或雇主（外籍员工生活支持） | 省时、语言障碍 | ChatGPT / Gemini / Claude 本身；LINE 公式账号；人工代办 | 消费者对订阅付费意愿低（推断）；企业福利预算存在但需要销售 | 低频、事件驱动（搬家、签证、开户） | 未查到 | 月订阅 / 按次 | 中（LLM 与人工兜底成本高） | 获客贵（B2C 广告）；低频导致流失高 | 低（各地流程碎片化） | **最高**：通用助手内建搜索、浏览、电话能力后直接替代 |
| 面向 Agent / 开发者（日本本地工具 SDK、MCP、API、托管执行与授权） | 构建日本相关 Agent 的开发者、Agent 公司、企业 IT | 省去逐个接入、清洗、维护日本数据源；可靠性 | 自己写爬虫或接官方 API；Firecrawl / Apify 通用抓取；浏览器 Agent | 开发者工具有小额信用卡预算；企业需要请求书 | 嵌入工作流后为高频 | 全球参照（Firecrawl、Apify、Composio 有付费），日本本地数据**未验证** | 有效调用 / 月订阅 | 预结构化型 80% 以上；实时浏览器型可能为负（见 §7） | PLG 可行；留存取决于是否嵌入生产工作流 | 中（连接器越多，边际维护越重） | 中：通用浏览 / 搜索被厂商内建；但**跨源归一化的日本数据**厂商短期不太可能做 |
| 面向网站和服务商（Agent-ready、MCP 生成与托管、检测） | 网站运营方、SaaS、商家 | 「被 Agent 发现与调用」带来流量或交易？**目前缺乏可归因的收益证据** | 开源 OpenAPI→MCP 转换器；CMS 插件；Cloudflare 等平台的免费功能；什么都不做 | 营销预算可能有（类似 SEO），但需要证明 ROI | 设置一次后低频（检测类）；托管类持续 | 未查到 | 月订阅（站点 / 端点）；检测按次 | 高（软件） | 需要 BD 或代理商渠道；**一次性检测流失极高** | 中—高（如果走 CMS / 制作公司渠道） | 高：CMS、CDN、托管平台把它做成免费勾选项 |
| 双边平台（Tool Registry / Marketplace） | 开发者（找工具）、供应商（求分发） | 发现和信任 | 官方 MCP Registry（免费）、各家目录、Apify Store | 双方都缺少付费意愿；平台抽成要有交易 | — | Apify Store 有分成规模（2025-09 单月 $56.3 万）[18]，但那是成熟市场 | 抽成 / 上架费 / 认证费 | 高（如果起量） | 冷启动极难（鸡生蛋） | 网络效应强，但先发方已占位 | **极高**：官方 Registry 和厂商目录占据了这一层；Smithery 代理关停是警示 [22] |
| 垂直工具产品（房产、交通、企业信息、行政、物流、预约） | 具体工作流的使用方（不动产中介、HR / 外籍招聘、物流、B2B 销售、合规审查） | 直接节省工时或降低风险 | 行业 SaaS、人工、现有数据供应商（TDB、TSR 等，API 价格未公开 [24]） | **最有可能已有预算**（替换现有工具或人工） | 高（日常业务） | 现有数据供应商存在且收费，间接证明有预算；具体价格未公开 | 席位 / 月订阅 / 按记录 | 中—高（视上游数据成本） | 需要行业 BD；留存高 | 中（每个垂直重新获客） | 低—中：模型厂商不会做行业深度工作流 |

【推断】**付费意愿最可信的是「垂直工作流」和「面向开发者的日本数据 / 执行层」**。前者有现成预算，后者有全球参照。面向人和双边平台对小团队风险最高。面向网站的方向需要先证明网站侧能得到可归因收益，否则只是一个营销概念。

### 6.2 收费模式比较

| 模式 | 适用方向 | 已有参照（事实） | 对我们可行性【推断】 | 关键条件 |
|---|---|---|---|---|
| API 按调用计费 | 开发者 | Firecrawl credits（$83 / 10 万）；Composio 超额 $4 / 1k；Apify CU $0.13–0.2；Zapier MCP 每次成功调用 2 tasks、失败不计 [14][17][25][26] | **中**：单价被压缩；只有数据独特且成本低时才成立 | 预结构化架构；失败不计费以建立信任 |
| 开发者 / 团队订阅 | 开发者 | 同上，均为「订阅含额度 + 超额」 | **中—高**：收入可预测；但日本小众工具的客户池有限 | 至少 100–200 个付费团队才到 ¥100 万（§7） |
| 托管 MCP | 开发者、网站 | Smithery 代理关停 [22]；Zapier 免费推广期 | **低（单独卖）**：「托管 MCP」本身不是买点，买点是背后的数据和授权 | 作为交付形式，不作为产品 |
| 网站 Agent-ready SaaS | 网站 | 未查到日本同类定价 | **低—中**：需求未验证 | 先证明网站侧收益（询价、预约增量） |
| 认证与监控（Agent 可调用性检测、正常运行监控） | 网站、Registry | 未查到成规模的付费案例 | **低**：买方不清楚 | 只有平台方要求认证时才有市场 |
| 商业数据许可 | 垂直、开发者 | TDB / TSR 存在 API 服务但价格不公开 [24] | **中**：前提是我们拥有可许可的数据（自建加工数据，或拿到上游转授权） | 上游许可条款（交给 04 报告） |
| 交易或任务佣金 | 面向人、预约 | 未查到可归因的 Agent 交易佣金案例 | **低**：需要商户合同、交易归因、行业规则（旅行业法等，需法律核实） | 先有渠道和量 |
| 企业私有部署 | 企业 | 开源公司常见（n8n、PostHog 企业版） | **中**：客单高，能快速到 ¥100 万；但需要销售和交付，与 PLG 冲突 | 2–5 家试点客户 |
| 按成功任务计费（高价值执行） | 垂直、面向人 | — | **中**：每任务 ¥数百到数千才能覆盖人工 / 电话兜底（假设） | 任务价值高且可验证完成 |

---

## 7. 单位经济模型（摘要；完整输出见 `03_models/results.md`）

**全部数值来自 `params.json`，除汇率（约 157 JPY/USD）、Stripe 日本国内卡手续费 3.6% 外，均为待测试假设。** 用这些数字看量级和敏感点，不当作预测。

### 7.1 达到月收入 ¥100 万 / ¥1,000 万所需规模

| 模式（基准情景） | 关键参数（假设） | ¥100 万 / 月 | ¥1,000 万 / 月 |
|---|---|---|---|
| A 按调用计费 | ¥800 / 1k 次有效调用；付费开发者平均每月 2 万次 | **125 万次调用 ≈ 62 个付费开发者** | 1,250 万次 ≈ 625 个付费开发者 |
| A 保守 / 乐观 | ¥300 / 1k、每人 5 千次 ↔ ¥2,000 / 1k、每人 6 万次 | 333 万次 ≈ 667 人 ↔ 50 万次 ≈ 8 人 | 3,333 万次 ≈ 6,667 人 ↔ 500 万次 ≈ 83 人 |
| B 开发者订阅 | ARPU ¥6,000，月流失 5% | **167 个付费客户** | 1,667 个（24 个月内每月需新增约 118 个） |
| C 网站 SaaS | ARPU ¥3 万，月流失 3% | **33 个站点** | 333 个（每月需新增约 19 个） |
| D 企业 | ACV ¥600 万 | **2 份合同** | 20 份合同 |
| 按成功任务计费（手算） | 每任务 ¥300（假设） | 每月 3,333 个成功任务 | 每月 33,333 个 |

### 7.2 毛利与架构：最关键的发现

| 架构（基准单价 ¥800 / 1k） | 每次有效调用成本 | 毛利率 | 低资源团队盈亏平衡月调用 |
|---|---|---|---|
| 预结构化 / 缓存型（官方开放数据加定期同步） | 约 ¥0.1 | 约 87% | 约 230 万次 |
| 实时浏览器代理型（每次调用实时开网站加 LLM 解析） | 约 ¥4.4 | **负** | 不可达（要定价约 ¥1.3 万 / 1k 才有 3 倍毛利，远高于市场价） |
| 商业数据转售型（上游按条收费 ¥0.5） | 约 ¥0.7 | 约 11% | 约 1.1 亿次（基本不可行，除非提价） |

【推断】
- **按调用收费只适合「低边际成本、高独特性」的数据**：预先抓取、归一化、缓存，调用时只做查询。
- 浏览器自动化和电话等实时执行，只能按「高价值任务」计费（每次数百日元以上），不能按开发者 API 的价格卖。
- 转售上游商业数据，毛利由上游决定。除非拿到批发价或独家加工权，否则不值得做。
- 敏感性（基准、低资源）：单价 −50% 时盈亏平衡变得不可达；浏览器兜底占比 +50% 时盈亏平衡调用量从约 620 万升到约 1,090 万。**单价和兜底占比是最敏感的参数**，失败率和 LLM 成本次之。

### 7.3 两种团队情景的盈亏平衡（基准）

| | 低资源 1–2 人（月固定成本约 ¥143 万，假设） | 少量融资 4–6 人（约 ¥595 万，假设） |
|---|---|---|
| A 按调用（基准架构） | 约 620 万次 / 月（约 ¥500 万收入；基准毛利只有 38%，因为保留了 5% 浏览器兜底） | 约 2,600 万次 / 月 |
| A 预结构化架构 | 约 230 万次 / 月 | 约 960 万次 / 月 |
| B 订阅 | 约 335 个付费客户（MRR 约 ¥200 万） | 约 1,400 个（约 ¥840 万） |
| C 网站 SaaS | 约 76 个站点（约 ¥230 万） | 约 274 个（约 ¥820 万） |
| D 企业 | 约 3.5 份合同 | 约 17 份合同 |

**结论【推断】**：
- **低资源**：靠单一 PLG 模式在 12 个月内覆盖成本难度很高（订阅要约 335 个付费客户）。可行路径是 **2–4 份 B2B 合同（企业或垂直）打底，加开发者自助订阅长尾**。开源和免费层承担获客，托管与合同承担收入。
- **少量融资**：固定成本约 ¥600 万 / 月，需要接近 ¥1,000 万 MRR 的规模，意味着必须找到一个可重复的 B2B 渠道（垂直行业，或面向全球开发者的日本数据层）。只做日本国内开发者的自助订阅，不足以支撑融资团队。【推断】
- ¥1,000 万 / 月在所有模式下都要求「数百个 B2B 客户」或「上千个付费开发者」或「约 20 家企业」。**以现有证据，没有任何一个方向能证明这个规模可以达到**，需要实验数据。

---

## 8. 如果 MCP 成了免费标准，或者模型厂商内建了同等功能

**会消失的价值【推断】：**
- 把 API 包成 MCP 的代码（开源转换器已经免费，官方 Registry 免费收录）。
- 托管 MCP 作为独立产品（Smithery 代理关停；Zapier 推广期免收调用费）。
- 通用网页检索和浏览（模型厂商内建 web search / fetch、浏览器 Agent）。
- 目录和发现层（官方 Registry 加厂商目录）。

**仍然留下的价值（如果我们做到了）【推断】：**
1. **持续维护的日本本地数据与连接器**：上游改版、条款变更、字段变化、名寄せ（实体对齐）、新鲜度监控。这是持续的运营劳动，模型厂商没有动力为日本长尾数据源投入。
2. **授权与合同**：与日本数据供应方、服务方签订的转授权和合作（OAuth 应用审核、数据许可），这些是协议换了也带得走的资产。
3. **可靠性与验证记录**：成功率、延迟、错误语义、可审计日志。企业买的是「可以放进生产」。
4. **日本 B2B 的商务外壳**：日元请求书、发票制度、个人信息处理委托合同、日语支持、安全问卷。全球平台不会为长尾供应商做这些，买方又必须要。
5. **客户关系**：已经嵌入客户工作流的集成（切换成本）。

**能否独立于流量、模型厂商、MCP 存在？**
- **独立于 MCP**：可以。同一能力以 REST API、SDK、MCP、Apify Actor 等多种形式交付，MCP 只是其中一个渠道。【建议】
- **独立于模型厂商**：部分可以。如果买方是企业和开发者（B2B），而不是靠厂商目录导流，就不依赖厂商。如果靠「Claude / ChatGPT 自动推荐我们的工具」来获取流量，就完全依赖厂商（见 02 报告）。
- **独立于流量**：只有 B2B 合同和嵌入式集成可以。按调用计费的长尾开发者收入本质上依赖流量。
- **底线**：如果我们只拥有代码，没有数据维护能力、授权关系和 B2B 客户，那么当协议免费、厂商内建能力时，**我们什么都不剩**。所以第一年就要积累上面第 1、2、5 项。

---

## 9. 初期推荐策略与转向触发条件

### 9.1 四件事分开决策【建议】

| 维度 | 初期选择 | 理由 |
|---|---|---|
| **开源代码** | 开源：SDK、MCP 薄封装、官方开放数据源的本地适配器、schema、示例（Apache-2.0）。闭源：数据同步与归一化管线、实体对齐、监控、计费、授权 | 被复制也无损的部分开源，用来换取信任和分发；构成护城河的部分闭源 |
| **开放标准** | 不自创协议；全面遵循 MCP 和 OpenAPI；**公开我们的日本实体 schema**（例如法人、地址、交通站点的字段定义），允许他人实现 | 标准层已被 MCP 占据，自创协议是 M5 陷阱；公开 schema 成本低，有利于被引用 |
| **免费服务** | 托管免费层（额度小，失败不计费）；开源包默认指向托管端点，可以一键切换到自托管 | 唯一合规地看到真实使用的方式；也是转化入口 |
| **数据开放** | **不开放加工后的数据全集**；开放数据源保持其原始许可；可以按商业许可提供批量数据 | 加工数据是核心资产；全量开放等于免费送出护城河 |

**收入组合（低资源）**：自助订阅（含额度）作为长尾；同时做 **2–5 家付费试点**（垂直工作流或需要日本数据的 Agent 公司），合同制、日元请求书。试点是验证预算最快的方法，也最快到 ¥100 万（见 §7）。**低成本分发实验**：把同一能力上架到现成市场（MCP 官方 Registry、Apify Store 等）测量自然调用，不自建市场。【建议；具体上架需要注册账户，不在本研究阶段执行】

### 9.2 转向触发条件（阈值为假设，需在 09 实验计划中校准）

| 观察到的信号 | 转向 |
|---|---|
| ≥3 家潜在企业客户因安全要求明确要求 on-prem 或私有部署 | 转向 M2：开源服务端（AGPL 或 FSL），企业版收费 |
| 出现第三方直接托管我们的开源代码并与我们竞争 | 对**新的**服务端代码采用 AGPL 或 FSL；已发布的 Apache 代码不回收（避免 HashiCorp 式信任损失） |
| 托管免费层到付费的转化 90 天内 <1%，且付费开发者 <20 | 停止以开发者 API 为主线，转向垂直工作流或企业合同 |
| 某数据源所有方推出官方 MCP / API | 停止该源的薄封装，转向跨源整合和下游工作流 |
| 模型厂商内建同等日本数据能力 | 加大 B2B 合同和私有连接器比重，降低对开发者调用收入的依赖 |
| ≥3 家日本服务方主动希望以我们的 schema 或端点被 Agent 调用 | 启动面向网站的产品（M5 或 Agent-ready SaaS），这时才有真实供给侧需求 |
| 有上游愿意给我们转授权 | 启动商业数据许可模式 |
| 单个垂直的试点续约率 ≥80%，且能复制到第 3 家 | 收窄为垂直产品，融资扩张 BD |

---

## 10. 未解答的问题、需要访谈或测试

1. 日本 Agent 开发者愿意为哪些日本数据或执行能力付费？价位多少？（访谈 10–20 名；Landing Page 定价测试）
2. 付费开发者的月调用量分布（决定模式 A 的客户数）。无公开基准。
3. 日本企业对开源依赖的许可证政策（AGPL 是否被禁用；是否要求 on-prem）。
4. 网站侧是否能从「被 Agent 调用」得到可归因的收益。没有证据前不建议投入面向网站的 SaaS。
5. 上游商业数据（TDB、TSR、交通类等）的转授权条款与价格。价格不公开，需要询价，研究阶段不对外联系。
6. 遥测和日志在 APPI 下的合规边界、转售加工数据的合法性（需要专业法律核实，与 04 报告交叉）。
7. 本报告的案例营收多为第三方估算或公司模糊表述；没有找到 Firecrawl、Browser Use 的官方 ARR。

---

## 11. 来源（查询日期均为 2026-12-04；除注明「API 直查」外均为搜索摘录）

- GitHub 仓库数据（Stars、Forks、许可证、创建日期）：GitHub Search API `search/repositories`，API 直查。
- Docker pulls：`https://hub.docker.com/v2/repositories/{n8nio/n8n, supabase/postgres, posthog/posthog, activepieces/activepieces}/`，API 直查。
- npm / PyPI 下载量：`api.npmjs.org`、`pypistats.org` 被沙盒代理拦截（403），**未取得**。

1. Supabase 数据库数：https://supabase.com/solutions/hosted-postgres ；https://supabase.com/wrapped
2. Supabase 融资：https://techcrunch.com/2025/04/22/vibe-coding-helps-supabase-nab-200m-at-2b-valuation-just-seven-months-after-its-last-raise ；https://techcrunch.com/2025/10/03/supabase-nabs-5b-valuation-four-months-after-hitting-2b/ ；https://techcrunch.com/2026/06/05/supabase-doubles-valuation-to-10b-in-8-months/
3. Supabase ARR（第三方估算）：https://sacra.com/research/supabase-at-70m-arr-growing-250-yoy/ ；https://sacra.com/c/supabase/
4. PostHog 融资：https://posthog.com/blog/series-d ；https://builtin.com/articles/posthog-raises-70m-series-d-20250616 ；https://india.entrepreneur.com/news-and-trends/posthog-becomes-unicorn-with-usd-75-mn-funding-led-by-peak/497732
5. PostHog ARR（第三方估算）：https://sacra.com/research/58m-year-hedgehog-of-product-analytics/
6. PostHog 停止 K8s：https://posthog.com/blog/sunsetting-helm-support-posthog
7. n8n 融资：https://blog.n8n.io/series-c/ ；https://techcrunch.com/2025/03/24/fair-code-pioneer-n8n-raises-60m-for-ai-powered-workflow-automation
8. n8n ARR、估值：https://sacra.com/c/n8n/ ；https://sifted.eu/articles/n8n-hits-2-5bn-valuation
9. n8n 遥测：https://docs.n8n.io/deploy/host-n8n/configure-n8n/security/control-telemetry
10. Activepieces 许可：https://www.activepieces.com/docs/about/license
11. Activepieces 资金：https://www.cbinsights.com/company/activepieces/financials
12. Firecrawl Series A：https://www.firecrawl.dev/blog/firecrawl-v2-series-a-announcement ；https://techcrunch.com/2025/08/19/ai-crawler-firecrawl-raises-14-5m-is-still-looking-to-hire-agents-as-employees
13. Firecrawl 后续融资（说法不一）：https://siliconangle.com/2026/09/22/web-scraping-startup-firecrawl-closes-75m-investment/ ；https://runtimewire.com/article/scoop-firecrawl-raises-82m-after-its-14-5m-series-a-warm-up
14. Firecrawl 定价：https://www.firecrawl.dev/pricing ；https://docs.firecrawl.dev/billing
15. Browser Use seed：https://techcrunch.com/2025/03/23/browser-use-the-tool-making-it-easier-for-ai-agents-to-navigate-websites-raises-17m ；https://browser-use.com/posts/seed-round
16. Composio 融资与 ARR：https://siliconangle.com/?p=704588 ；https://lsvp.com/stories/investing-in-composio-building-the-backbone-of-ai-agent-intelligence/ ；https://www.cbinsights.com/company/composio/financials
17. Composio 定价变更（第三方追踪）：https://www.usagepricing.com/blueprint/activity/composio-2026-07-23-six-dimension-usage-pricing ；https://composio.dev/pricing
18. Apify：https://natlawreview.com/press-releases/apify-bets-1m-independent-developers-building-ais-missing-tools ；https://www.lupa.cz/aktuality/scrapuji-vsichni-na-svete-cesky-obchod-s-roboty-pro-stahovani-dat-loni-vyvojarum-vyplatil-24-milionu/ ；https://apify.com/partners/actor-developers
19. LangChain：https://blog.langchain.com/series-b ；https://techcrunch.com/2025/10/21/open-source-agentic-startup-langchain-hits-1-25b-valuation
20. GitHub MCP：https://github.blog/changelog/2025-04-04-github-mcp-server-public-preview/ ；https://packages.ecosyste.ms/registries/npmjs.org/packages/@modelcontextprotocol/server-github
21. MCP Registry 统计（第三方取数）：https://apitracker.io/mcp-statistics/2026-11-01 ；https://eseospace.com/blog/mcp-statistics/ ；https://www.oktopost.com/blog/mcp-registry-legacy-servers/
22. Smithery：https://smithery.ai/future
23. 开源转化率（方法未披露）：https://www.getmonetizely.com/articles/whats-the-optimal-conversion-rate-from-free-to-paid-in-open-source-saas ；开发者产品转化中位数：https://www.lennysnewsletter.com/p/what-is-a-good-free-to-paid-conversion
24. 日本企业信息 API（价格未公开）：https://www.tsr-net.co.jp/release/detail/1187759_1522.html ；https://salesnow.jp/media/116/
25. Apify 定价：https://apify.com/pricing ；https://pricingsaas.com/companies/apify/diffs/2026Q2
26. Zapier MCP 计费：https://docs.zapier.com/mcp/usage ；https://zapier.com/pricing/rates
27. 许可证事件：HashiCorp BSL https://www.hashicorp.com/blog/hashicorp-adopts-business-source-license ；OpenTofu https://opentofu.org/manifesto ；Elastic AGPL https://www.elastic.co/blog/elasticsearch-is-open-source-again ；Redis AGPL https://redis.io/blog/agplv3/ ；Sentry FSL https://blog.sentry.io/introducing-the-functional-source-license-freedom-without-free-riding
28. 成本参数：Stripe 日本 https://stripe.com/de-jp/pricing ；Claude API 价格 https://platform.claude.com/docs/en/about-claude/pricing ；汇率 https://fred.stlouisfed.org/series/EXJPUS ；Browser Use 价格（第三方追踪）https://www.usagepricing.com/blueprint/activity/browser-use-2026-11-16-browser-hour-price-tripled

---

## 12. 对四个问题的输入（以联合创始人视角，直说）

**先给结论：从商业模式角度看，简报里的「Japan MCP Gateway / Tool Marketplace / Personal Agent」三个设想，按现有证据都不成立为独立生意。** Gateway 和 Marketplace 位于正在免费化、被官方占位的层（§3、§8）；Personal Agent 面对的是通用助手的直接替代，也缺少消费者付费证据（§6.1）。能成立的，是更窄、更「脏」、需要持续维护的东西。

### ① 我们到底应该做什么？
- **做「日本本地数据 / 执行能力的维护者」，不做「协议层或目录层」。** 只做 MCP 封装会被官方版替代：GitHub 原参考实现已废弃，Playwright 社区版先发三个月仍被官方大幅超过。可以留下来的是跨源整合、归一化、实体对齐（名寄せ）和新鲜度维护，这些是数据源所有方不会做的（§3.2、§8）。
- **选「预结构化、低边际成本」的数据，不选「每次实时开浏览器」的执行。** 前者毛利约 87%，后者按开发者 API 价格是负毛利（§7.2）。实时执行只在按高价值任务计费时才成立。
- **用一个有预算的垂直工作流做锚点**（例如企业信息核查、外籍人才或不动产相关流程中的日本数据环节；具体选哪个交给 01/04 的需求证据），把「面向开发者的日本数据层」作为同一套管线的第二个出口。不要同时做面向人的 App。
- **面向网站的 Agent-ready SaaS 暂缓**：网站侧被 Agent 调用后能拿到什么收益，目前没有任何可归因的证据；检测类产品是一次性的，流失极高（§6.1、§9.2 触发条件）。

### ② 用户或 Agent 为什么会用我们？
- **开发者选工具看的是「拿来就能放进生产」**：结构化输出、失败不计费、稳定的错误语义、数据有多新可以验证。品牌和平台默认配置也有很大影响，所以在品牌上，我们打不过官方源，也打不过 Firecrawl、Apify 这样的通用工具（§3.1）。我们能赢的只有一点：**它们没有、或做得不好的日本特有数据整合**。
- **Agent 不会自动发现并选择我们**：Registry 约 6.8 万个条目，多数停止更新（§3.1）。真正的「使用理由」是开发者把我们的 SDK 写进代码，或者企业在合同里接入我们。
- 企业买方的使用理由是**日元请求书、发票制度、个人信息处理委托、SLA、日语支持**。全球工具不会为长尾供应商做这些（§5.1、§8）。

### ③ 缺少推广资源时，如何获得规模化使用？
- **开源 SDK / 薄封装（Apache-2.0）加默认指向托管免费层**：这是 Firecrawl、Apify、LangChain 共同的「开源获客、闭源变现」结构（§3.1）。对日本小众工具，要预期的是数百到数千 Stars，不是数万（§3.2 推断）。
- **借现成渠道，不自建市场**：MCP 官方 Registry、Apify Store（2025-09 单月向开发者分成 56.3 万美元，说明有真实买方在逛）、各 Agent 框架的集成目录。每个渠道单独测量有效调用（§9.1）。
- **把「全球开发者需要日本数据」当成扩张面**：日本国内开发者池太小，撑不起 ¥1,000 万级的自助订阅（§7.1：需要约 1,700 个付费客户）。
- **诚实地说**：仅靠 PLG，低资源团队 12 个月覆盖成本难度很高（订阅需要约 335 个付费客户）。必须**同时做 2–4 份 B2B 试点**；这部分无法完全靠产品自然增长，需要创始人亲自做少量销售（§7.3）。

### ④ 获得用户和调用量之后，能捕获什么商业价值？
- **可以捕获的**：托管调用与订阅（前提是预结构化架构）、企业合同（SLA、私有连接器、数据驻留）、加工数据的商业许可、高价值任务的按次费用（§5.1、§6.2）。
- **捕获不了或不应该捕获的**：协议、目录、托管代理本身（免费化）；用户查询数据的转售（不合法也不可信，§5.2）；在没有渠道合同和归因的情况下谈交易佣金（§6.2）。
- **规模预期**：月入 ¥100 万对应约 125 万次有效调用，或约 167 个订阅客户，或 2 份企业合同，有希望做到。¥1,000 万目前**没有证据支持任何单一方向能达到**，要看实验数据（§7.1）。
- **护城河只有四样，第一年就要积累**：持续维护的数据管线、上游授权合同、可靠性记录、嵌入客户工作流的集成。如果一年后我们只有代码和 Stars，没有这四样，就应该按 §9.2 的触发条件转向或停止。
