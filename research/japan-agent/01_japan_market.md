# 01 日本市场与竞争（Agent A）

> 负责：简报 §4（日本部分）+ §3 第三方向（面向网站/服务商）需求验证
> 研究日期：2026-12-04（下文「查询日期」未特别注明者均为 2026-12-04）
> 视角：联合创始人 / 市场研究员。不默认简报假设成立。

## 0. 证据等级与标注约定

| 标记 | 含义 |
|---|---|
| 【事实·一手】 | 本次直接从原始数据核到：GitHub 仓库 git 提交历史（`git clone --filter=blob:none` 后 `git log`），或官方 MCP Registry API（`registry.modelcontextprotocol.io/v0/servers`）返回值 |
| 【事实·摘录】 | 来自 WebSearch 返回的官方页/媒体摘录；本沙盒拦截了 WebFetch 对多数日本站点的访问（lycorp.co.jp、soumu.go.jp、digital.go.jp、impress、dev.to、vercel.app、senpinai.com 等均 DNS 失败），**仅搜索摘录、未核原文**，引用前应逐条打开原文复核 |
| 【推断】 | 基于事实的判断 |
| 【假设】 | 需要访谈或实验验证 |
| 未能查证 | 查不到可靠依据 |

方法局限：`gh api` 在本会话被限制在 `solocoderkun/ida`，GitHub star 数无法用 API 取；仓库首次提交日期用公开 git clone 取得（提交时间可被作者伪造，只能作「可验证的最早开发证据」而非绝对证明）。

---

## 1. 执行摘要

1. **日本「Agent 可调用的本地能力」供给端已经拥挤且商品化，而非空白。**【事实·一手】官方 MCP Registry 中名称含 `japan` 的服务器有 114 个（去重后），其中 69 个首次发布于 2026-10～11 月；大量是同一批开放数据（法人番号、e-Stat、祝日/和暦、e-Gov 法令、不動産情報ライブラリ）的重复包装，个人开发者批量上架（如 `atushi1841` 一人 20+ 个、`fujimura-ui`/`easakura` 同一套 10 个各上架一次）。【推断】「把日本开放数据包成 MCP」本身没有护城河，且官方（国交省、デジタル庁）已经下场。

2. **能做 API 的 B2B SaaS 正在快速官方 MCP 化，空档期以月计。**【事实】freee（2026-03 官方化 `freee-mcp`，Apache-2.0，最早 commit 2025-01-29，系员工个人项目被公司接手）、マネーフォワード（2026-03-26）、Sansan（2025-11-21）、kintone（官方仓库最早 commit 2025-07-09）、LINE Messaging API MCP（官方仓库最早 commit 2025-04-10，预览版）、駅すぱあと（2026-01-15）、Backlog、Chatwork 均已有官方 MCP。第三方调查「ARI Award 2026 Summer」称 194 个日本 SaaS 中 37 个（19%）有官方 MCP、88 个（45%）有公开 API【事实·摘录】。最典型的独立竞争者 `mcp-jp`（日本 SMB SaaS 非官方连接器集）在首次 commit 后约 4 个月即进入「保守模式」，自己在 README 里列出 17 个「已出官方 MCP、请改用官方」的服务【事实·一手】。

3. **消费生活服务（预约、购物、房产）没有 API 的那一半，正被国内巨头以封闭方式补齐。**【事实·摘录】LINEヤフー 2026-01-30 宣布收购 トレタ（预约台账 1.9 万店），2026-10-22 正式上线「LINE AI予約」（AI 代接餐厅电话并写入台账，月 1 万日元起）；2026-04 推出统一 Agent 品牌「Agent i」，目标是 100+ 服务内预约/购买/支付闭环；楽天 2026-08 发布跨 70+ 服务的「スーパーエージェント」，无官方 MCP；Recruit 握有 Airレジ / ホットペッパー 实时席位但未对外部 Agent 开放。【推断】小团队想成为「日本生活服务统一连接层」，会在供给侧（商家/台账）与入口侧（LINE、ChatGPT）同时被大平台挤压。

4. **「Agent 雇人在日本跑腿」赛道 2026-11 月出现集中涌入，全部处于自报阶段。**【事实·一手】Migawari（原 Japan Hands，Registry 首发 2026-11-17）、MARU Japan Hands（iHouse，2026-11-17）、Ningen（东京）、japanground（大阪）、furoito 等。均无可验证的订单量或收入；模式是人工履约，与简报「避免人工履约」约束直接冲突。

5. **面向网站的方向：付费需求真实存在，但它叫「LLMO / AI 搜索对策」，不叫 MCP。**【事实·摘录】LLMO 诊断 10–50 万日元、月度咨询 20–100 万日元、工具型 5–35 万日元/月；而 llms.txt 在日経225 中仅 9/180（5%）设置，Ahrefs 全球样本显示 97% 的 llms.txt 从未被 bot 读取。「网站 MCP 化」的实际买家是 B2B SaaS 与大企业（博報堂DY ONE 2026-04 推出 MCP 导入支援，侧重权限/日志/ID 联动），生活服务商家与中小网站几乎为零。

6. **结论（机会还是错觉）：日本的「分散性」是真的，但它对新连接层更像障碍而非机会。** 分散的部分恰恰是没有 API、需要电话/人工/授权的部分（履约成本高，且 LINEヤフー 正在用 AI 语音 + 收购台账吃掉）；有 API 的部分正在被官方 MCP 化（窗口短）。剩下的真实机会更窄：**(a) B2B 工作流中「官方源分散、需要规范化与可靠性」的数据/合规工具（法人/インボイス/許認可/補助金/法令/不動産の公的データ）卖给需要稳定性和合规的开发者和企业；(b) 帮中长尾日本 SaaS（有 API 无 MCP 的约 1/4）做 MCP 生成/托管/授权/监控的基础设施或代建**。两者都要以「可靠性 + 授权 + 可观测性」而非「我也有个 MCP」取胜。详见 §8。

---

## 2. 市场地图

```
                    ┌──────────── 入口 / Agent 平台 ────────────┐
 全球: ChatGPT(Apps in ChatGPT, ACP) / Claude / Gemini(AP2, UCP) / Copilot
 日本: LINEヤフー「Agent i」 / 楽天「Rakuten AI・スーパーエージェント」 / KDDI(客服)
                    └───────────────────┬───────────────────────┘
                                        │ MCP / Apps / 自家 API
 ┌────────────── 连接层 / 工具层（本研究关注） ──────────────────────┐
 │ A. B2B SaaS 官方 MCP：freee, MF, kintone, Sansan, Backlog, Chatwork, │
 │    LINE Messaging, 駅すぱあと, SORACOM, SalesNow, カラーミー …       │
 │ B. 非官方 SaaS 连接器：mcp-jp(保守模式), Composio/Zapier 通用聚合     │
 │ C. 政府开放数据 MCP：国交省 DPF MCP(官方)、地理空間MCP(α)、            │
 │    デジタル庁 jgrants(官方)；社区 100+（e-Stat/法人番号/gBizINFO…）  │
 │ D. 爬虫型数据 MCP：Apify actor 包装（SUUMO/goo-net/Uber Eats JP…）  │
 │ E. 人工履约型：Migawari, MARU Japan Hands, Ningen, japanground…     │
 │ F. 聚合 Hub：Ask Japan hub(senpinai)、kuchiyose(akihidem)、N-3 MCPカタログ │
 │ G. 支付/物流 for agents：wishpool(KOMOJU/配送)、JPYC 钱包、x402 付费 MCP │
 └──────────────────────────────────────────────────────────────────┘
                                        │
 ┌────────────── 供给端（服务/数据持有者） ──────────────────────────┐
 │ 有 API：会计/HR/CRM SaaS、駅すぱあと/NAVITIME(法人有偿)、楽天WS、     │
 │         HOT PEPPER グルメ API、e-Stat/法人番号/gBizINFO/不動産情報ライブラリ │
 │ 无 API：食べログ、SUUMO、多数餐厅/诊所/美容院（电话、LINE公式、台账SaaS）、 │
 │         不動産（FAX 高）、行政长尾手续（约 46% 未在线化）               │
 │ 台账层：トレタ(→LINEヤフー)、TableCheck、エビソル、Airレジ(Recruit)…   │
 └──────────────────────────────────────────────────────────────────┘
 网站侧服务商：LLMO/AIO 咨询与工具（LLMOA 等）、MCP 开发代行（ABC 等）、
              博報堂DY ONE（MCP 导入支援）、一創（官网 MCP 化案例）
```

---

## 3. 日本 Agent 基础设施与 MCP / API 生态

### 3.1 日本 SaaS / 平台：公开 API 与官方 MCP

| 名称 | 公开 API | 官方 MCP / Agent 集成 | 日期与证据 | 来源 |
|---|---|---|---|---|
| freee | Y | Y，`freee/freee-mcp`，Apache-2.0，约 270 API；另有远程版 | 【事实·一手】仓库最早 commit 2025-01-29（作者 him0，个人项目起点），1,196 commits，最后 commit 2026-12-04；【事实·摘录】2026-03-02 官方化公告 | https://github.com/freee/freee-mcp ; https://gihyo.jp/article/2026/03/freee-mcp |
| マネーフォワード クラウド | Y（クラウド会計API 2026-03-26） | Y，クラウド会計 MCP サーバー，无额外费用，需 App Portal 全権管理权限 | 【事实·摘录】2026-03-26 | https://biz.moneyforward.com/support/account/news/new-feature/20260326.html |
| kintone（Cybozu） | Y（REST API） | Y（本地），`kintone/mcp-server`，Apache-2.0，不在客服支持范围；暂无 OAuth | 【事实·一手】最早 commit 2025-07-09，534 commits；正式发布日期媒体说法不一（2025-08 / 2026-05 QSG），未能查证 | https://github.com/kintone/mcp-server ; https://cybozu.dev/ja/kintone/ai/kintone-mcp-server/ |
| SmartHR | Y | 未发现官方 MCP（有个人版与 mcp-jp 连接器） | 【事实·摘录】 | https://mcp.so/servers/smarthr_mcp_server |
| Sansan | Y（Open API） | Y，Sansan MCP サーバー（2025-11-21 发布）；Contract One MCP（2026-04-20） | 【事实·摘录】 | https://webtan.impress.co.jp/n/2025/11/25/51730 |
| Eight | 未能查证 | 未发现 | — | — |
| LINE（LINEヤフー） | Y（Messaging API） | Y（预览版），`line/line-bot-mcp-server`，Apache-2.0 | 【事实·一手】最早 commit 2025-04-10，586 commits | https://github.com/line/line-bot-mcp-server |
| Yahoo! JAPAN / Yahoo!ショッピング | 部分（Yahoo!デベロッパーネットワーク；YOLP 现状未能查证） | 无公开 MCP；Yahoo!ショッピング 接入 Apps in ChatGPT（2026-05-21，自称首个综合 EC 商城） | 【事实·摘录】 | https://www.lycorp.co.jp/ja/news/release/020386/ |
| 楽天 | Y（Rakuten Web Service；旧端点 2026-05 停用，新 openapi.rakuten.co.jp 需 applicationId+accessKey；RMS 店铺 API 不公开） | 无官方 MCP / 无官方 ChatGPT App；第三方：合同会社N-3「楽天リモートMCPサーバー」、`mrslbt/rakuten-mcp`、Registry 中 `atushi1841/rakuten-japan-mcp`（2026-10-12） | 【事实·摘录】+【事实·一手】Registry | https://www.commercepick.com/archives/86846 |
| じゃらん（Recruit） | 未能查证（Recruit WEB サービス站点被拦截） | 未发现 | — | — |
| 食べログ | 未发现公开开发者 API | 未发现 MCP；2023-05 曾做 ChatGPT 插件（插件机制已废止） | 【事实·摘录】 | https://aismiley.co.jp/ai_news/tabelog-chatgpt-plugin/ |
| ぐるなび | 未能查证（历史上有 Web サービス） | 未发现 | — | — |
| HOT PEPPER グルメ / Beauty | グルメサーチAPI：Y（免费注册 key）；Beauty 未能查证 | 无官方；社区 `miyamo2/hotpepper-gourmet-mcp-server` 等 | 【事实·摘录】 | https://mcp.so/servers/hotpepper-gourmet-mcp-server |
| SUUMO | N | N；只有 Apify 爬虫与 Registry 中 `atushi1841/japan-rent-market-mcp`（SUUMO/at home/LIFULL 爬取，条款风险） | 【事实·一手】Registry 2026-10-19 | https://apify.com/memo23/suumo-scraper.md |
| NAVITIME | Y（法人 API，询价） | 未发现官方 MCP | 【事实·摘录】 | https://api-sdk.navitime.co.jp/information |
| 駅すぱあと（ヴァル研究所） | Y（Ekispert API，需合同） | Y，2026-01-15 发布，2026-03、2026-09 两次功能追加 | 【事实·摘录】 | https://www.bcnretail.com/news/detail/20260116_590264.html |
| Backlog（ヌーラボ） | Y | Y，`nulab/backlog-mcp-server`，MIT | 【事实·一手】最早 commit 2025-04-16，622 commits | https://github.com/nulab/backlog-mcp-server |
| Chatwork | Y | Y，`chatwork/chatwork-mcp-server`，MIT | 【事实·一手】最早 commit 2025-03-18，275 commits | https://github.com/chatwork/chatwork-mcp-server |

其他已公开自有 MCP 的日本企业（【事实·摘录】，日期以报道为准）：SORACOM（Knowledge MCP 2026-07，2026-08-25 进入 ChatGPT/Claude/GitHub 官方目录）、メシウス SpreadJS（2026-09-14 预览）、ロジクラ「freee在庫管理」（2026-06-30）、XServer（2026-05-12，二手来源）、Jooto（2026-05-29）、SalesNow（企业数据 1,400 万+，日期未能查证）、カラーミーショップ（2026-03 GA，据 mcp-jp README）、zaico（2026-06 GA，同上）、MiiTel（2025-12 Beta，同上）、Jicoo（自称国内首个预约/日程调整 MCP，日期未能查证，https://ascii.jp/elem/000/004/402/4402357/ ）。

【推断】规律：**B2B 后台 SaaS、开发者工具、交通 API 厂商**主动推出 MCP（MCP 成为其销售清单上的「AI 对应」勾选项，且不额外收费）；**消费平台**（楽天、Recruit、食べログ、Yahoo）选择自家 App 内 Agent 或进入 ChatGPT Apps 这类「有流量的入口」，不公开通用 MCP。

### 3.2 政府开放数据

| 数据源 | API 与条件 | 官方 MCP | 社区 MCP（Registry 等） | 来源 |
|---|---|---|---|---|
| e-Stat | Y，注册取 appId（不得转让），e-Stat 利用规约（署名） | 无；报道称総務省为 e-Stat AI 化申请约 7 亿日元预算含 MCP（未来计划） | 多个：`n-3inc/e-stat`（Registry 2026-01-29）、`pipeworx-io/estat-japan`、`fujimura-ui/japan-official-statistics-mcp` 等 | https://www.e-stat.go.jp/api/agreement/index ; https://innovatopia.jp/ai/ai-news/118546/ |
| 法人番号 Web-API（国税庁） | Y，需申请应用 ID；2026-09 修订利用规约 | 无 | 多个：`pipeworx-io/japan-corporate-number`、`TheCompanyAtlas/japan-corporate-number`、`jp.co.sugu-kuru/mcp-houjin-bangou`（2026-11-30，含インボイス T 番号）、`JusticeUA/japan-company-check`、`vigilena/japan-companies` 等 | https://www.houjin-bangou.nta.go.jp/documents/k-web-api-tetuduki.pdf |
| gBizINFO | Y，需 token；2026-01 系统更新 | 无 | `pipeworx-io/gbizinfo`、`mk-career-planning/jp-gbizinfo`、`HOTAgithub/hailab-japan-company-data` 等 | https://www.meti.go.jp/policy/digital_transformation/gbizinfo/ |
| 国土数値情報 | 以下载为主；按数据集确认可否商用，二次分发需许可 | 无专用 | — | https://nlftp.mlit.go.jp/ksj/event/event_03.pdf |
| 不動産情報ライブラリ | Y，免费，申请 key（可能 5 个工作日以上）；令和6年度申请者 2,877 家 | Y（α），国交省「地理空間MCP Server」2026-02-26，不保证可用 | `Izyuusya/japan-data-mcp`（Registry 2026-02-26）、`fujimura-ui/japan-real-estate-mcp`、`atushi1841/japan-property-hazard-mcp` 等 | https://www.mlit.go.jp/report/press/content/001983875.pdf |
| 国土交通データプラットフォーム | Y | Y，MLIT DATA PLATFORM MCP Server，2025-11-04，免费 | — | https://www.mlit.go.jp/report/press/kanbo08_hh_001258.html |
| ODPT 公共交通オープンデータ | Y，开发者注册取 key（都营免 key）；商用条件未能查证 | 无 | `pipeworx-io/odpt`、`koizumikento/odpt-mcp`、`ymyzk/nagoya-bus-mcp` 等 | https://glama.ai/mcp/servers/ymyzk/nagoya-bus-mcp |
| 気象庁 | 无正式 API（官网 JSON），政府标准利用规约 2.0（可商用、兼容 CC BY 4.0） | 无 | `fujimura-ui/japan-weather-alerts-mcp`、`mk-career-planning/japan-agent-api` 等 | https://www.data.jma.go.jp/developer/ryuui.pdf |
| e-Gov 法令API | Y，无需认证，V2 2025-03 | 无 | `pipeworx-io/japan-law`、`cyanheads/japan-legislation-mcp-server`（2026-11-30）、`org.japanlaw/japanese-law`、`eu.ansvar/japan-law-mcp` 等 | https://pypi.org/project/egov-law-mcp/ |
| デジタル庁 jGrants | Y | Y，`digital-go-jp/jgrants-mcp-server`，MIT | 【事实·一手】最早 commit 2025-08-28，仅 13 commits，最后 commit 2026-04-06（【推断】示范性质，维护不活跃） | https://github.com/digital-go-jp/jgrants-mcp-server |

### 3.3 官方 MCP Registry 中的日本相关条目（一手统计）

【事实·一手】2026-12-04 以 `search=japan` 全量分页查询 Registry API，去重后 114 个服务器名；按首次发布月份：2026-02: 2、04: 2、05: 5、06: 2、07: 23、08: 2、09: 5、10: 38、11: 31、12（4 天）: 4。111 个 active，74 个提供远程端点。原始结果保存在本分支外的工作目录（可复现：`GET /v0/servers?search=japan&limit=100` + cursor 分页）。注意 `search` 仅匹配名称子串，名称不含 japan 的日本服务器（如 `freee`、`n-3inc/e-stat`、`mediiiiium/smarthr`）未计入，因此 **114 是下限**。

分类（【推断】，按描述人工归类，粗略）：
- 公共数据重复包装（法人/统计/法令/祝日/和暦/气象/地价）：约 45%
- 爬虫/Apify 型价格与商品数据（二手相机、TCG、二手车、租金、Uber Eats JP）：约 20%
- 旅行/语言学习/活动：约 15%
- 人工履约与实地验证（Migawari、MARU、japanground、furoito 等）：约 5%
- 支付/物流/商家自有站点 MCP：其余

可见的商业化信号：多个服务器描述中写明 x402 USDC 按次付费、Gumroad、Apify 付费 actor（如 `Rira365/japan-business-day`「Free tool + x402 USDC paid」、`hodoyoku/japan-data`「paid via x402」）。**这些都是标价，不是收入证据；未发现任何一个公开调用量或收入。**

---

## 4. 竞争矩阵（简报点名的线索）

日期类型区分：①公司成立 ②首次 commit ③首次公开/上线 ④第三方目录收录（含官方 Registry）。

| 项目 | ① 公司/主体 | ② 首次 commit（一手） | ③ 首次公开/上线 | ④ 目录收录 | 团队（公开信息） | 目标用户 | 核心能力 | 技术架构 | 许可证 | 价格 | 使用/商业化证据 | 分发渠道 | 优势 | 缺口 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Japan Hands → Migawari**（akihidem） | 运营主体名称未能查证（站内有 /tokushoho 特定商取引法页面，但 vercel.app 被拦截未能读取）| 2026-11-17 13:01 JST（`akihidem/migawari`，16 commits，全部同一作者）| Registry 首发 `io.github.akihidem/japan-hands` v1.1.0 于 2026-11-17 00:44Z（=09:44 JST，**早于 GitHub 首 commit**，说明公开仓库之前已有开发）；2026-11-23 更名 Migawari | 官方 Registry（migawari v1.4.0 起 2026-11-22，最新 v1.9.0 2026-11-28）；Glama 收录；Cline marketplace 提交 issue #4038（2026-11-23 开，至今 Open 未审）；被 Ask Japan hub 收录为 `migawari__*` 工具 | GitHub 用户 akihidem；作者在 Cline issue 自述「I operate this service」；其他未能查证 | 海外 AI Agent / 其用户（代购、门店库存确认、拍照、餐厅电话预约、排队、包裹转运） | 8 个 MCP 工具：报价、接受、状态、证据包（SHA-256）、取消等；`test_mode` 免费全流程模拟 | Node.js on Vercel serverless（`api/*.js`），Streamable HTTP + REST + OpenAPI，llms.txt / llms-full.txt / `.well-known/mcp/server-card.json`；Stripe + JPYC/USDC(Polygon) | 仓库无 LICENSE 文件，`package.json` 为 `"private": true`（【推断】源码可见但未授权开源） | 报价费 2,200 日元 + 手续费：电话预约 5,500 起、库存确认 8,800 起、代购 16,500 起、排队 9,900/小时 起 | 未能查证（无公开订单数）；所有说法为运营者自报 | 官方 Registry、Glama、dev.to 文章、Cline 提交、llms.txt/SEO 化 use-case 页 | Agent-first 设计完整（即时报价、证据包、测试模式、多支付）；对「Agent 如何发现/信任」做得细 | 人工履约、产能受单人运营限制；需求未验证；不可规模化；法律上自称仅代理人 |
| **MARU Japan Hands**（iHouse Co., Ltd.） | iHouse Co., Ltd.（大阪，据 README）；成立日期与代表人未能查证（hands.senpinai.com/legal 被拦截） | 2026-11-17 12:40 JST（`ihouse-corp/maru-japan-hands`，2 commits，作者 "Aki <developer@ihousejapan.com>"）；**该仓库只含配置与文档，不含服务端实现** | Registry `io.github.ihouse-corp/maru-japan-hands` v0.1.0 于 2026-11-17 03:46Z；同一运营方的 `com.senpinai/ask-japan` 与 `ask-japan-hub` 于 2026-11-13 上架 Registry | 官方 Registry；claudemarketplaces.com 等 | 未能查证 | 海外 AI Agent | 11 工具：服务目录、可用性、下单、状态、海外购物报价（手续费 10%，最低 2,000 日元 + EMS）、MARU Order 外卖菜单/下单、MARU 钱包（JPYC）连接与支付请求（Face ID 批准）；Ask Japan 另提供法人/インボイス/邮编数据 | 托管远程 MCP（`maru.senpinai.com/mcp`），实现闭源 | 文档 MIT；明确声明不授权托管实现 | 电话代打 1,500 日元、餐厅预约 3,000 日元、口译 5,000 日元/30 分；其他人工 2 小时内报价 | 未能查证；README 称「试用阶段每日上限」 | 官方 Registry、Ask Japan hub、Gemini CLI extension 配置 | 价格低于 Migawari；有自有 JPYC 钱包与外卖点餐系统（MARU Order），兼具数据工具（Ask Japan） | 同样人工履约；JPYC 钱包对海外 Agent 用户门槛高；履约规模未知 |
| **GoyoMCP** | 未能查证 | 未能查证 | 未能查证 | 官方 Registry、WebSearch 均未找到同名项目。名称最接近的是 `io.github.agteo/goyondo`（「Agent-native trip planner」，Registry 首发 2026-10-11，已 deprecated，迁至 goyondo.run），**并非日本专属，不能认定为同一项目** | 未能查证 | — | — | — | — | — | — | — | — | — |
| **ZUKKU** | 未能查证 | 未能查证 | 未能查证 | Registry 无结果；WebSearch 只找到一款同名「手掌大小的营销辅助 AI 机器人」（ai-market.jp 收录），与 Agent/MCP 无关 | — | — | — | — | — | — | — | — | — | — |
| **mcp-jp**（mediiiiium） | 个人（GitHub mediiiiium） | 2026-06-17 00:07 JST「initial commit: lstep MCP server」（LICENSE 写 Copyright 2025，与 commit 不一致；以 commit 为准）；151 commits（130 本人、2 Claude、17 bot） | 自述 2026-06 登记 mcp.so；**2026-10-27 起进入保守模式**，停止新增连接器 | mcp.so（2026-06）、awesome-mcp-servers → Glama、官方 Registry 4 个连接器（smarthr/kingtime/smaregi/cloudsign，2026-11-26 v0.1.0） | 个人开发者，公开信息仅 GitHub 账号 | 日本 SMB 的 Claude 等用户 | 24 个日本 SMB SaaS + 7 个海外 SaaS 的 MCP 连接器（各约 5 工具）；公式 MCP 一出即归档（archive 目录 37 个） | Python，每连接器独立 pip 包，本地 stdio，凭证由环境变量提供；CI + 安全扫描 | MIT | 免费 | 第三方目录显示 0 star（Enterprise DNA，摘录）；README 自述绝大多数连接器「未用真实账号验证」（仅 board 已核对实 API） | 目录站、awesome 列表、官方 Registry | 定位清晰（只做无官方的）；有「官方出现即退场」的自动检查 | 无使用证据；无变现；连接器被官方逐个取代；作者已降低投入。**它的战略备忘录（docs/strategy.md）本身就是对「OSS 连接器→获客」路径的一个反例样本** |
| 参考：Ningen（hireningen.com） | 未能查证 | 未能查证（无公开仓库） | Registry `com.hireningen/ningen`（东京跑腿，返回照片/清单/是否确认） | 官方 Registry、Glama | 未能查证 | 同上 | 同上 | 远程 MCP | — | 未能查证 | 未能查证 | — | — | — |
| 参考：japanground / furoito | 未能查证 | furoito 有 GitHub 仓库（未克隆） | Registry：japanground 2026-11-18（大阪零售/快闪店实地确认，免费沙盒，无预约）；furoito 2026-10-01（人工审核的日本实地执行） | 官方 Registry | 未能查证 | 同上 | 同上 | Cloudflare Workers / Supabase Functions | — | — | — | — | — | — |

数据来源（一手）：`git log` of https://github.com/akihidem/migawari 、https://github.com/ihouse-corp/maru-japan-hands 、https://github.com/mediiiiium/mcp-jp ；Registry API `https://registry.modelcontextprotocol.io/v0/servers?search={migawari|japan-hands|maru-japan-hands|mediiiiium|ask-japan|goyo|zukku|ningen|japanground}`；Cline issue https://github.com/cline/mcp-marketplace/issues/4038 （web-fetch 原文已读）。摘录：https://dev.to/akihidem/giving-ai-agents-hands-in-japan-an-mcp-server-for-physical-tasks-with-a-free-test-mode-328a 、https://enterprisedna.co/directories/mcp/mediiiiium-mcp-jp 、https://ai-market.jp/service/zukku/ 。

**观察**（【事实·一手】+【推断】）：
- Migawari 与 MARU 的 GitHub 首 commit 同日（2026-11-17），相隔约 20 分钟，提交者署名均含 "Aki"；但 Migawari 的 comparison.md 将「其他面向 Agent 的日本人工服务（仅固定价远程任务即时报价、仅稳定币支付、试用期每日上限）」作为竞品描述，符合 MARU 的特征，且 Migawari 被 Ask Japan hub（MARU 运营方）收录为第三方服务。**两者是否同一人或有关联，未能查证，不应据此下结论。**
- 赛道在 2 周内出现至少 5 家，**进入门槛极低（一个 Vercel 函数 + Registry 登记）**，差异化只能来自履约能力和信任，而这些恰恰是简报团队不具备、也不想建设的。
- 简报中「此前讨论过」的 5 条线索里，2 条（GoyoMCP、ZUKKU）无法找到任何对应实体，建议总控回溯原始出处，避免基于不存在的竞品做判断。

---

## 5. 日本平台策略分析

### 5.1 事实汇总（【事实·摘录】，均未核原文）

| 主体 | 动作 | 日期 | 来源 | 开放度 |
|---|---|---|---|---|
| LINEヤフー | 决算会宣布 100+ 服务分阶段 AI Agent 化，目标预约/购买/支付闭环 | 2025-05-07 | https://www.watch.impress.co.jp/docs/news/2012321.html | 自有生态 |
| LINEヤフー | 「Agent i」品牌（合并 LINE AI 与 Yahoo! AIアシスタント），复杂代办功能预计 2026-06 前后 | 2026-04-20/21 | https://www.lycorp.co.jp/ja/news/release/020366/ | 封闭 |
| LINEヤフー | 领域 Agent 从 7 个扩至 27 个；「Agent i in chat」计划 2026 年内 | 2026-08-28 决算资料 | https://www.lycorp.co.jp/ja/news/2026/20260828_appendix.pdf | 封闭 |
| LINEヤフー | 收购 トレタ（预约台账累计 1.9 万店以上） | 2026-01-30 | https://www.lycorp.co.jp/ja/news/release/020056/ | 供给侧整合 |
| LINEヤフー | 「LINE AI予約」正式上线：AI 代接餐厅电话、与トレタ台账联动、当场确认，月 1 万日元起 | 2026-10-22 | https://www.lycorp.co.jp/ja/news/release/020924/ | 封闭 SaaS |
| Yahoo!ショッピング | 接入 Apps in ChatGPT（商品推荐，后续加优惠券/积分） | 2026-05-21 | https://www.lycorp.co.jp/ja/news/release/020386/ | 对 ChatGPT 开放 |
| メルカリ / NEWT | 接入 Apps in ChatGPT | 2026-06-23 / 2026-03 | https://www.businessinsider.jp/article/2607-rakuten-ichiba-ai-concierge-shopping?page=2 | 对 ChatGPT 开放 |
| 楽天 | Rakuten AI（agentic）正式提供 | 2025-07-30 | https://global.rakuten.com/corp/news/press/2025/0730_01.html | 封闭 |
| 楽天 | 「スーパーエージェント」（70+ 服务，代办预约/支付）+ 每店「AI店長」 | 2026-08-05 | https://www.itmedia.co.jp/mobile/spv/2608/05/news099.html | 封闭（自前路线） |
| リクルート | ホットペッパーグルメ「席押さえ」，用 Airレジ 等实时席位数据；未见接入 ChatGPT/OpenAI | 2026-01 | https://gourmet.watch.impress.co.jp/docs/news/2080238.html | 封闭（握有库存） |
| OpenAI 餐厅预约 | 合作方仅 OpenTable、Resy、Yelp；无日本平台 | 2026-08-10（单一来源） | https://aismiley.co.jp/ai_news/chatgpt-restaurant-reservation/ | — |
| PayPay | 未发现 Agent 支付 / ACP / AP2 公告 | — | 未能查证 | — |
| JCB | 表态推动 Google AP2 | 2025-10-09 | https://www.excite.co.jp/news/article/Prtimes_2025-10-09-11361-1273/ | — |
| NTT | tsuzumi 2（30B，单 GPU 本地部署，金融/公共/医疗） | 2025-10-20 | https://group.ntt/jp/newsrelease/2025/10/20/pdf/251020aa.pdf | B2B 模型 |
| SoftBank / SB OAI Japan | Cristal intelligence 宣布 2025-02-03；合资公司成立 2025-11-05；2026-02-06 改以 OpenAI「Frontier」为底座，配 FDE 与约 1,000 人导入团队；外部客户名单未能查证 | 见左 | https://www.softbank.jp/corp/news/press/sbkk/2025/20250203_01 ; https://www.softbank.jp/corp/news/press/sbkk/2026/20260206_01/ | 封闭、大企业定制 |
| KDDI | au サポート引入自主型 AI Agent；与 Google Cloud 战略合作 | 2026-03 | https://www.watch.impress.co.jp/docs/news/2092042.html | 客服用途 |

### 5.2 开放动力、封闭风险、替代可能（【推断】）

| 平台 | 开放接口的动力 | 封闭的动力 | 对小团队的替代风险 |
|---|---|---|---|
| LINEヤフー | 在 ChatGPT 等外部入口截流购物需求（Yahoo!ショッピング 已做）；LINE Messaging API 是商家生态基础 | Agent i 是其「日本版超级 App 入口」核心；收购トレタ 显示要把预约供给握在手里；广告和 PayPay 的数据闭环 | **高**（餐饮预约、商家 LINE 连接、AI 电话这几个最直观的「连接层」场景已被直接覆盖）；它不会帮第三方中小商家接入 Claude/Gemini，但商家也未必为此付费 |
| 楽天 | 只在必要时（MoU 期的 OpenAI 合作） | 楽天经济圈（积分、会员）是核心资产，スーパーエージェント 明确自前 | 作为竞争者低；作为被连接对象，第三方包装受 Rakuten WS 条款约束，随时可被官方版或条款变更压缩 |
| Recruit | 握有实时库存，若与 OpenAI/Google 签约可一次覆盖整个品类 | 广告/送客费模式依赖自家入口 | 低到中；但「餐饮/住宿预约 for 外部 Agent」这个空白一旦被 Recruit × OpenAI 填补，第三方无立足之地 |
| PayPay | Agent 支付标准化后有动力支持 | LINEヤフー 集团闭环 | 低（目前无动作）；但「Agent 支付」在日本短期不会向小团队开放 |
| NTT / SoftBank / KDDI | 卖模型与大企业 AI 导入 | 大企业定制、FDE 模式 | 直接替代低；它们是潜在的大企业渠道/客户，不是小团队能撬动的 |

**关键判断**：日本大平台没有像中国那样把能力以 MCP 形式开给全行业（支付宝/高德 2025-04 已发布 MCP），也没有像美国那样形成开放的长尾 API 市场。它们的选择是「自建 Agent 入口 + 选择性进入 ChatGPT」。这意味着：
- 小团队**不可能**通过「连接大平台」获得持久价值（接口要么不开，要么官方自己接）。
- 小团队**可能**在「大平台不会做、但有付费方的 B2B 窄工作流」里存在，见 §8。

---

## 6. 消费者 AI 助手在日本的使用现状（【事实·摘录】）

| 调查 | 数值 | 样本/时间 | 来源 |
|---|---|---|---|
| 総務省 情報通信白書 令和7年版 | 生成 AI 使用（含曾用）：日本 26.7%（前年 9.1%）、美 68.8%、德 59.2%、中 81.2% | 2024 年度调查，20 岁以上；样本量未能查证 | https://www.soumu.go.jp/johotsusintokei/whitepaper/ja/r07/html/nd112210.html |
| 総務省 情報通信白書 令和8年版 | 日本 58.8%、美 75.6%、德 75.6%、中 93.6%（新增 15–19 岁，不可与前版直接比较） | 2025 年度调查 | https://www.soumu.go.jp/johotsusintokei/whitepaper/ja/r08/html/nd111120.html |
| NRI 国际比较 | 每月数次以上使用：日约 35%、中约 86%、美德近 6 成；付费版使用率：日 15%、中 65% | 2025-09 | https://www.nri.com/jp/knowledge/publication/chitekishisan_202602/05.html |
| MMD研究所 | 用过 AI 服务 35.7%；其中 AI 搜索功能 61.7% | 18–69 岁 1,000 人，2025-11 | https://www.watch.impress.co.jp/docs/news/2070053.html |
| サイバーエージェント | 用生成 AI 做搜索 52.3%（首次过半）：ChatGPT 30.6%、AI Mode 28.4%、Gemini 23.2% | 2026-08 | https://webtan.impress.co.jp/n/2026/09/11/53274 |
| LINEリサーチ（15–24 岁） | 生成 AI 使用率 83.1%（2025-12） | n=4,745（9 月） | https://webtan.impress.co.jp/n/2026/02/19/52172 |
| LINEヤフー 自述 | 日常使用生成 AI 的人只有 1–2 成 | 2026-04 发布会 | https://www.lycorp.co.jp/ja/story/20260421/aiagent.html |
| Adyen Index Japan Retail 2026 | 37% 消费者过去 12 个月购物时用过 AI 助手；**62% 对 AI Agent 代购有抵触** | 消费者 1,034、零售商 334，2026-03 | https://www.travelvoice.jp/20260807-160246 |
| みずほ銀行産業調査部 | 估算 2040 年日本 AI 代购销售额 6.6 万亿日元（预测，非现状） | 2026-03-31 | https://www.mizuhobank.co.jp/corporate/industry/sangyou/pdf/1080_22.pdf |
| 由 Agent 实际完成预约/交易的比例 | 未能查证（无公开全国数据） | — | — |

【推断】日本消费者对生成 AI 的「触达」已追上，但高频、付费、委托执行明显落后；**AI 搜索是主入口，委托交易是信任瓶颈**。面向消费者的 Personal Agent 在日本短期是「推荐 → 用户自己下单」，执行型 Agent 的终端需求不足以支撑一个依赖调用量的连接层。

---

## 7. 生活服务的「分散性」：数据与判断

### 7.1 可检验的数据（【事实·摘录】，均未核原文）

| 领域 | 数据点 | 来源 |
|---|---|---|
| 餐饮（店铺侧） | 最多的预约渠道仍是电话（n=375，2024-01；具体比例未能查证） | https://www.inshokuten.com/foodist/article/7376/ |
| 餐饮趋势 | 2024 vs 2023：电话预约 −7%、网上预约 +13%；「Googleで予約」同比 136%（约 1.5 万店系统数据，出处待核） | https://yamatogokoro.jp/inboundnews/pickup/56297/ |
| 美容院 | 女性网上预约 59.2%（其中 HPB 等 45.4%），电话 21.0%（二手转引） | https://www.crex-data.com/industry/education/beauty-salon/customer-acquisition |
| 诊所 | Web 问诊导入率 9%（2019 年新开业 99 家，样本窄）；全国 Web 预约导入率未能查证 | https://www.yano.co.jp/press-release/show/press_id/2328 |
| FAX | 在职者 40.1% 工作中使用 FAX（CIAJ 2024-01）；中小企业约 76% 用 FAX 收发订单（经产省委托 2019）；无法停用的首要原因是「交易对象仍在用」63.0% | https://www.businessinsider.jp/article/240325/ ; https://monoist.itmedia.co.jp/mn/spv/2409/10/news066.html |
| 不動産 | 电子合同使用经验 58.9%（租赁管理 63.5%、买卖中介 29.2%，n=1,406，2025-04）；不动产业 FAX 使用率「突出地高」（具体比例未能查证） | https://newscast.jp/news/3716699 ; https://www.itmedia.co.jp/news/article/2605/29/1260529059/ |
| 行政 | 76,275 种手续中可在线 40,932 种（53.7%，令和7年度调查，2026-08 公布）；在可在线的手续中按件数计在线利用率约 8 成；年 100 万件以上的 184 种手续占总件数 95.1% | https://www.digital.go.jp/policies/administrative_procedures_online |
| マイナンバーカード | 持有率 78.0%（2025-02 末） | https://www.soumu.go.jp/johotsusintokei/whitepaper/ja/r07/html/nd111300.html |
| LINE | 国内 MAU 突破 1 亿（2025-12 末） | https://www.lycorp.co.jp/ja/news/release/020058/ |
| LINE 公式アカウント | 口径不一（49.3 万 / 130 万账号，付费 31 万），待核 | https://www.watch.impress.co.jp/docs/news/2107294.html |
| AI 电话 | LINE AI予約（2026-10-22）、もしもしAI（2026-06）、docomo AI 电话；业内指出 AI 来电多数不支持套餐预约 | https://www.sakigake.jp/news/article/20260616PT0003/ |

### 7.2 判断：机会还是障碍（【推断】）

- **分散性是真的，但分布形状对新连接层不利。** 行政按件数 95% 集中在 184 种高频手续，且这些多已在线；分散的是「数量多、件数少」的长尾，单个长尾手续/商家的调用量撑不起连接器维护成本。餐饮/美容的线上化由 HPB、食べログ、Google 预约等推进，剩下的电话预约正在被 LINE AI予約 这类「商家侧 AI 接电话 + 台账」吸收。
- **障碍主要在三处：** ① API 缺失时只能靠电话/人工/爬虫，履约和条款风险高；② 授权：预约、行政、不动产需要用户身份与代理权，日本缺少欧盟 DMA 6(9) 那样的「授权第三方数据可携」制度；③ FAX 体系是「交易对象不变我就不能变」的网络锁定，新连接层无力改变。
- **机会在哪里**：不是「连接分散的商家」，而是「把分散的**官方数据源和 B2B SaaS** 变成对 Agent 可靠可用的接口」，因为这些源有 API、有授权路径、有付费的企业用户，且大平台不会做。

---

## 8. 面向网站和服务商方向的需求证据

### 8.1 证据

| 维度 | 事实（摘录） | 来源 |
|---|---|---|
| llms.txt 采用 | 日経225：9/180（5.0%）；大学 800 校：12（1.5%）；税理士网站 1000：4.3% | https://uravation.com/prtimes-238/ ; https://www.oricon.co.jp/pressrelease/3024881/ ; https://www.tv-tokyo.co.jp/plus/external-pr/entry/204993.html |
| llms.txt 实效 | Ahrefs 13.7 万域名：设置率 28%，但 97% 从未被 bot 读取 | https://ahrefs.com/ja/blog/llmstxt-study/ |
| LLMO 付费市场 | 诊断 10–50 万日元；月度咨询 20–100 万；约 8 成询价；LLMOA 工具 5 / 15 / 35 万日元/月 | https://tatap.jp/knowledge/llmo-measures-cost/ ; https://boxil.jp/service/51036/ |
| MCP 化服务商 | 博報堂DY ONE MCP 导入支援（2026-04，权限设计/操作日志/ID 联动）；ABC株式会社 MCP 开发代行；MCP 比较カオスマップ 收录 114 服务（国产 50） | https://webtan.impress.co.jp/n/2026/04/10/52471 ; https://www.tv-tokyo.co.jp/plus/external-pr/entry/191968.html |
| 官网 MCP 化案例 | 一創 2026-08 将企业官网做成 MCP；Registry 中出现 `jp.co.sanko-japan/madoguchi`（试作厂，2026-11-25）、`jp.co.grace2001/japan-shops`（2026-12-03）、`com.japandirecttrucks/shop` 等「网站自有 MCP」 | https://www.issoh.co.jp/news/details/38-1/ ；Registry 一手 |
| SaaS MCP 普及 | 194 个日本 SaaS：官方 MCP 37（19%）、公开 API 88（45%）、两者皆无 56（29%） | https://koubo.jp/press-release/prtimes/c187351_r1 |
| 企业态度 | 多数认为需要统一标准但对 MCP 有不安（クラウドエース 2025-08） | https://atmarkit.itmedia.co.jp/ait/articles/2508/19/news022.html |
| 生活服务官方 MCP | ぐるなび、食べログ、じゃらん、一休、ホットペッパー：未发现 | — |

### 8.2 判断（【推断】）

1. **「网站 Agent-ready」的真实预算目前在 LLMO（被 AI 搜索引用），不在 MCP（被 Agent 调用）。** 网站运营方的购买动机是「流量/品牌曝光从 Google 转向 AI 搜索」，这是 SEO 预算的延续，竞争者是现有 SEO/Web 代理商，属于销售和咨询驱动，不适合 PLG 小团队。llms.txt 单独交付几乎无价值。
2. **「MCP 化」的真实买家是 B2B SaaS 厂商**，原因是采购清单上的「AI 对应」与客户的 Copilot/Claude 集成需求。194 家中约 26%（88−37 粗算，假设官方 MCP 者均有 API）有 API 但无官方 MCP —— 这是「OpenAPI → MCP 生成、OAuth、托管、监控」的潜在客户池。但注意：freee/kintone 都是自己用开源 SDK 做的，且不收费；Cloudflare、Stainless、Speakeasy 等全球工具已能从 OpenAPI 生成 MCP（由 02/04 文件核实）。差异化只能在**日本 SaaS 特有的授权/合规/运维（例如日文错误语义、IP 制限、APPI 下的日志与同意管理、楽天类 Referer 认证）与代建服务**上。【假设】中长尾日本 SaaS 愿为「托管 + 监控 + 目录上架」付月费，需访谈验证。
3. **生活服务商家不会为「被 Agent 调用」付费**，至少现在不会：没有可观测的 Agent 流量，且商家侧的 AI 投入（LINE AI予約）是为了减少接电话的人力成本，买的是「省人」，不是「被发现」。
4. **对第三方向的总判断：不要做「通用网站 Agent-ready SaaS」；如果做，入口应是「日本 B2B SaaS 的 MCP 托管/认证/监控」，并以少量代建项目验证付费，而非面向所有网站。**

---

## 9. 与中国、美国、欧洲的对比：机会还是错觉

| | 中国 | 美国 | 欧盟 | 日本 |
|---|---|---|---|---|
| 入口结构 | 超级 App（微信小程序 9.49 亿月活） | 多入口、开放 Web | 多入口 + 监管 | LINE（MAU 1 亿）向超级入口演进；Yahoo!/楽天 自建 Agent |
| 平台对 Agent 开放 | 平台以 MCP 开放自家能力（支付宝支付 MCP 2025-04-15、高德 MCP 2025-03/04），连接层归平台 | 开放 API + 官方 Registry（2025-09-08 预览）+ Zapier（9,000+ App）等聚合器，连接层可独立存在 | DMA 6(7) 互操作、6(9) 授权第三方数据可携，制度上为连接层开口；GDPR 增加合规成本 | B2B SaaS 接近美国（19% 官方 MCP）；消费平台选择封闭或只进 ChatGPT；无强制互操作 |
| 小团队位置 | 平台内开发者 | 独立工具/聚合层 | 合规型连接层 | 窄 B2B 工作流工具、SaaS MCP 基础设施；消费侧连接层受挤压 |

来源：https://m.jiemian.com/article/12614334.html ; https://www.tmtpost.com/7531154.html ; https://blog.modelcontextprotocol.io/posts/2025-09-08-mcp-registry-preview/ ; https://community.zapier.com/product-updates/use-zapier-mcp-to-perform-30-000-actions-in-your-ai-tool-48659 ; https://digital-markets-act.ec.europa.eu/commission-provides-guidance-under-digital-markets-act-facilitate-development-innovative-products-2025-03-19_en （均为摘录）

**判断（【推断】）：「日本分散 → 新连接层机会」在消费生活服务上基本是错觉。** 理由：
1. 分散的部分没有 API，补齐它要靠电话/人工/爬虫，成本结构与 PLG 相反；
2. 有能力把分散供给整合起来的是握有商家关系和入口的 LINEヤフー/Recruit，它们已经在做且选择封闭；
3. 终端用户对执行型 Agent 的信任和频率都不足（62% 抵触代购，日常使用 1–2 成），调用量起不来；
4. 简报假设的「Agent 会调用我们的工具」缺少分发引擎：114+ 个日本 MCP 在 Registry 上，没有一个公开过使用量。

**部分真实的机会**：日本 B2B 的「官方源分散 + 规则复杂 + 有人付钱」——法人/インボイス/許認可/補助金/法令/公的不動産データ的统一、规范化、可审计接口（给 KYB、会计、不动产、合规场景的开发者和 SaaS），以及日本中长尾 SaaS 的 MCP 托管/授权基础设施。这两个机会的付费方是企业/开发者而非消费者，且官方源和 SaaS 都有合法授权路径。它们的风险是：开源 MCP 已大量重复（必须以可靠性、覆盖率、SLA、更新及时性和英语化取胜），以及官方（デジタル庁/国交省/総務省 e-Stat）继续下场。

---

## 10. 未解决问题

1. GoyoMCP、ZUKKU 的原始出处：此前讨论的来源是什么？（本次无法找到对应实体）
2. Migawari / MARU / Ningen 是否有真实订单？运营主体（特定商取引法表记）详情——需放行 vercel.app、senpinai.com 后读取。
3. Registry 之外的使用量：Registry 不提供下载/调用量；Smithery、Glama、npm/PyPI 下载数可作为替代指标，本次未取（建议 02 文件负责）。
4. 総務省白書样本量、LINE 公式アカウント 口径、飲食店ドットコム 电话预约比例原文——均需打开原文核对。
5. ARI Award 194 SaaS 调查的方法与名单：「有 API 无官方 MCP」的 SaaS 具体是哪些？这是 §8 机会的潜在客户名单。
6. 楽天 Web Service、HOT PEPPER API、e-Stat、法人番号、ODPT 的**商用与再分发条款**：是否允许第三方以付费 API/MCP 形式转售或加工后提供？（交给 04 合规部分，需专业法律核实）
7. Recruit 是否与 OpenAI / Google 洽谈预约集成？LINEヤフー 是否会开放 Agent i 给第三方工具（类似 ChatGPT Apps）？这两点决定消费侧是否完全关门。
8. 日本 SaaS 厂商对「MCP 托管/监控」的付费意愿——只能通过访谈验证。

---

## 11. 对四个问题的输入（来自日本市场与竞争证据）

**① 我们到底应该做什么？**
- 不建议：日本生活服务的统一连接层 / Personal Agent（被 LINEヤフー、楽天 封闭路线挤压，§5）；人工履约型「Agent 的日本之手」（2 周内 5 家涌入、全部自报、违背团队约束，§4）；纯开放数据 MCP 包装（114+ 重复供给、官方下场，§3.3）；通用网站 llms.txt / Agent-ready SaaS（真实预算在 LLMO 咨询，§8）。
- 值得验证（按优先级）：(1) **日本 B2B 公共数据/合规的「可信数据层」**——法人番号 + インボイス + gBizINFO + 許認可/行政処分 + 补助金 + 法令，做规范化、变更追踪、来源可审计、英语化，同时提供 API、MCP、SDK；买家是做 KYB/会计/不动产/合规的 SaaS 和海外 Agent 开发者。(2) **日本中长尾 SaaS 的 MCP 托管与运维**（OpenAPI→MCP、OAuth、监控、目录上架），以代建项目切入验证付费。
- 重新定义：与其说「日本 Agent 连接层」，不如说「日本 B2B 数据与 SaaS 的 Agent 可靠性层」。

**② 用户或 Agent 为什么会用我们？**
- Agent 不会因为存在而使用；同类日本数据 MCP 已有十几个，选择依据会是覆盖率、更新及时、错误语义清晰、稳定性和可审计来源（§3.3）。官方 MCP（如 jGrants 仅 13 commits、最后更新 2026-04）往往维护不活跃，这是可靠性差异化的空间。
- SaaS 厂商使用我们，是因为客户要求「AI 对应」而自己没有人力，且需要 OAuth/日志/权限等治理功能（博報堂DY ONE 的卖点即此，§8）。

**③ 缺少推广资源时，如何获得规模化使用？**
- 官方 Registry 登记、awesome 列表和目录站**不足以带来使用**：mcp-jp 走完了这条路（mcp.so、Glama、官方 Registry），4 个月后进入保守模式，第三方目录显示 0 star（§4）。
- 更可能有效的分发：嵌入已有工作流的开发者渠道（日文技术社区 Zenn/Qiita 的「如何用 X 做 KYB/インボイス確認」实用文章；成为 freee/MF/kintone 生态里的插件或连接器）；与采用 Composio/Zapier/Apify 等聚合平台合作上架（02 文件验证）；对 SaaS 厂商则需少量直接销售，PLG 只能做到「免费检测 + 自助托管」。

**④ 获得用户和调用量之后，能捕获什么商业价值？**
- 日本数据 MCP 的公开标价普遍是 x402 按次几美分、Gumroad、Apify actor，未见收入证据（§3.3）。按调用收费的数据转售还受官方数据再分发条款约束（未解决问题 6）。
- 可捕获价值更可能来自：企业级 SLA/审计日志/批量与监控（KYB 的「持续监测」比单次查询更值钱）、私有连接器与托管、SaaS 厂商的月费。若只有开源 MCP 而无托管/数据增值，价值会像 mcp-jp 一样无法捕获。
- 平台绕开风险：B2B 数据层被大平台替代的风险低于消费连接层，但デジタル庁/国交省的官方 MCP 与 freee 等官方 MCP 会持续压缩「薄包装」，所以护城河必须是数据整合与可靠性运营，而不是协议适配。
