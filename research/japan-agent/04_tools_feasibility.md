# 04 日本本地工具清单、技术可行性与合规（Agent D）

- 负责范围：BRIEF §8 全部内容，以及 §3「面向网站和服务商」方向的技术比较
- 研究日期：2026-12-04（下文「查询 2026-12-04」简写为 **Q**）
- 配套文件：
  - `04_tools.csv`：38 项候选工具的完整字段（用户任务、付费方、数据源、访问条件、许可、已有 MCP、实现方式、新鲜度、维护、成本、需求频率、差异化、风险、判断）
  - `04_poc/`：最小 MCP Server 原型与测试
  - `04_data/`：GitHub 搜索与 MCP Registry 的原始快照（可复查）；`04_data/notes/` 是四份分项调研笔记（公共 API、商业 API、合规、网站技术），逐条附 URL

## 0. 方法与可信度（先读）

**标注约定**

| 标签 | 含义 |
|---|---|
| 【事实·实测】 | 本研究在沙盒里直接执行得到的结果：GitHub REST 搜索、MCP Registry API、POC 测试 |
| 【事实·原文】 | 读过原始页面 |
| 【事实·摘录】 | **仅搜索摘录**。来源是官方或多源一致，但没打开原文 |
| 【二手】 | 第三方博客、报道或解说 |
| 【推断】 | 本文的推理 |
| 【假设】 | 需要实验或访谈验证 |
| 【未核实】 | 查过但没找到 |

**网络限制（事实·实测）**

- 沙盒出站代理拦截了日本政府和主要平台域名，curl 返回 `CONNECT 403`，包括 jma.go.jp、houjin-bangou.nta.go.jp、e-stat.go.jp、gbiz.go.jp、odpt.org、reinfolib.mlit.go.jp、edinet-fsa.go.jp、webservice.rakuten.co.jp、developer.yahoo.co.jp、webservice.recruit.co.jp。
- WebFetch 对这些域名报 `ENOTFOUND`。
- 能用的渠道：
  - GitHub REST 搜索（`gh api search/repositories`）
  - `raw.githubusercontent.com`
  - 官方 MCP Registry API（`registry.modelcontextprotocol.io/v0/servers`）
  - PyPI
  - WebSearch，但全会话共享 200 次上限，已用完
- 因此：
  - 规约原文里只读到了 e-Stat API 利用規約（https://www.e-stat.go.jp/api/agreement/ ）。
  - **其余规约、价格、日期都是「仅搜索摘录」，正式引用前必须打开原文复核。**
  - 「已有 MCP」这一栏是实测数据，可信度最高。

---

## 1. 执行摘要

1. **【事实·实测】「把日本公开 API 包成 MCP」已经严重供给过剩，并且商品化了。**
   - 官方 MCP Registry 用 japan / japanese / tokyo / osaka 检索，得到 **125 个去重条目**。
   - 其中约 **一半**来自 4 个批量发布者：
     - `atushi1841`：25 个，多为 Apify 抓取 + Gumroad
     - `easakura` 和 `fujimura-ui`：各 9 个，内容完全相同
     - `pipeworx-io`：8 个，描述里写着 "fleet #4908"
   - GitHub 上，e-Stat、法人番号、gBizINFO、EDINET、不動産情報ライブラリ、ODPT、気象庁、e-Gov 法令、jGrants、乐天、ホットペッパー、和暦/祝日计算等**每个数据源都有 3 到 10 个以上的 MCP**，绝大多数在 0 到 20 stars 之间。
   - デジタル庁自己发布了官方 MCP：`digital-go-jp/jgrants-mcp-server`（★51）、`digital-go-jp/administrative-procedures-mcp`（★80）。
   - 结论（推断）：**单个公开数据源的 MCP 不构成产品**。复制成本按小时算（本 POC 约 1 小时），而且供给方（政府、SaaS）在自己做。
2. **【事实·摘录 + 实测】高价值日本 SaaS 和平台大多已经有官方 MCP。**
   - 已有官方 MCP 的：freee（OSS ★528，另有远程 MCP，已上架 Claude 连接器目录）、マネーフォワード（2026-03-26）、kintone、LINE Bot（★809）、Chatwork、Sansan、駅すぱあと（2026-01-15）、Mercari（2026-01 发布 MCP，2026-06-23 上线 ChatGPT App）、カラーミーショップ（2026-03-09 远程 MCP）。
   - 「为某个 SaaS 做连接器」的空间基本关闭。
3. **【事实·摘录】真正缺供给的是「需要授权的写操作」，而且门槛不在技术。**
   - 预约（餐厅、美容、医院、住宿）几乎没有一般公开的预约 API，TableCheck、トレタ、EPARK 都是合作方个别对接。
   - じゃらん 2020-02 停止新注册；ぐるなび 免费 API 2021-06-30 停止；食べログ没有 API。
   - 不动产门户（SUUMO、HOME'S）没有 API。
   - 这些正是 Agent 用户最想要的「代办」，同时也是法律风险最高的区域：旅行業法、行政書士法、電代業、資金決済法。
4. **【推断】在小团队能做的范围里，相对值得验证的工具方向**（详见 §3.3）：
   - (a) **企业核验/KYB 组合（T37）**：把法人番号、インボイス、EDINET、gBizINFO、官報、行政处分做实体对齐，提供变更监测。付费方是 B2B SaaS 和经理/采购部门。真正的对手是帝国データバンク、東京商工リサーチ等信用调查公司，以及会计 SaaS 的内建功能，而不是其他 MCP。
   - (b) **日本业务计算与规范化组件**（住所规范化、和暦、営業日、税额）：需求频率高，但单价低、易复制。适合当开源引流组件，不适合单独收费。
   - (c) **面向日本 SaaS 型 CMS/EC 的「业务操作（ability）定义 + 写操作审批与结果验证」层**：属于网站方向，见 §6。
5. **【推断】红线与默认不做**：
   - 非授权抓取后再提供（食べログ、SUUMO、Yahoo!乗換案内 等）
   - 代用户保存银行凭证或读取账户（電代業）
   - 保存卡号代付（割賦販売法 / PCI DSS）
   - 收费的住宿/交通代订（旅行業法）
   - 收费的行政文书作成与提交（2026-01-01 施行的行政書士法修正，「いかなる名目によるかを問わず」，并有两罚规定）
   - 个别税务相谈，即使免费（税理士法 52 条无偿独占）
   - 对外提供自行生成的天气预报（気象業務法 17 条）
6. **【推断】网站方向的技术结论**：
   - 已经商品化、免费或平台内建的部分：OpenAPI→MCP 转换、远程托管 + OAuth、SaaS 连接器、llms.txt、WordPress MCP（WP 6.9 核心 Abilities API + 官方 MCP Adapter）、基础的 Agent-ready 检测（Cloudflare isitagentready、Chrome Lighthouse Agentic Browsing）。
   - 剩下可能的差异化只有四点：①没有 API 的中小商家业务操作的**人工建模**；②**写操作的审批、幂等和结果验证**；③STUDIO、BASE、STORES、ペライチ 等**改不了 `/.well-known` 的日本 SaaS 型 CMS** 的托管发现层；④**日语调用质量评测**。
   - 这四点里每一点都可能被平台方内建，カラーミー已经做了。
7. **POC**：
   - 无需 key 的 気象庁 + jGrants 只读 MCP 用约 200 行代码实现，5 个离线测试全部通过。
   - 沙盒拦截了上游，**真实的限流、延迟和数据质量没测到**。
   - 另一个发现：MCP Python SDK 已发布 2.x，`FastMCP` 改名为 `MCPServer`，v1 代码直接报错。协议层本身也有维护成本。

---

## 2. 供给侧现状：已有 MCP 与官方动作（事实·实测为主）

### 2.1 GitHub 搜索结果摘要（Q，完整结果见 `04_data/github_mcp_search_2026-12-04.tsv`）

| 数据源 | 代表仓库（★ / 许可 / created） | 数量感 |
|---|---|---|
| e-Stat | cygkichi/estat-mcp-server ★21 MIT 2025-04；ajtgjmdjp/estat-mcp ★10 Apache-2.0 2026-02；Izyuusya/japan-data-mcp ★14 | 搜索 "mcp e-stat" 共 36 个仓库（含噪声） |
| 法人番号 | SUGUKURU-CO-LTD/mcp-houjin-bangou；yamayued/houjin-bangou-api-mcp；TheCompanyAtlas | 6 个以上 |
| gBizINFO | koizumikento/gbizinfo-mcp；tomiyan/mcp-gbiz-info；pipeworx-io/mcp-gbizinfo | 10 个 |
| EDINET | ajtgjmdjp/edinet-mcp ★20；edinetdb；kabumetrics；radikabunavi | 32 个仓库，Registry 里 11 个 |
| 不動産情報ライブラリ | koizumikento/reinfolib-mcp；fukunaman；takurot | 5 个 |
| ODPT | loosephoto/tokyo-transit-mcp；pipeworx-io/mcp-odpt；koizumikento/odpt-mcp | 5 个 |
| 気象庁 | koizumikento/jma-data-mcp；pipeworx-io/mcp-jma；masauehr/jma-mcp | 8 个以上 |
| e-Gov 法令 | groundcobra009/hourei-mcp-server ★49；kentaroajisaka/tax-law-mcp ★98、labor-law-mcp ★67 | 10 个以上 |
| jGrants | **digital-go-jp/jgrants-mcp-server ★51 MIT（官方）** | 19 个 |
| 楽天 | mrslbt/rakuten-mcp ★6（Registry 收录）；malken21；rakuten-rms-mcp | 32 个 |
| ホットペッパー | miyamo2/hotpepper-gourmet-mcp-server | 3 个 |
| 食べログ（无 API，抓取） | narumiruna/gurume ★14；ingrid-wu/tabelog-mcp（**含两步预订**） | 9 个 |
| メルカリ（抓取） | moikdev/mercari-jp-mcp ★15；furima-mcp | 24 个 |
| 乘换（Yahoo! 抓取） | tysonwu/norikae-mcp ★31；shao1555/yj-transit-mcp | 3 个 |
| 和暦/祝日/インボイス计算 | Ryou-Koshimizu/japan-business-mcp；jp-invoice-tax-mcp 等 | 10 个以上 |
| SaaS 官方 | **freee/freee-mcp ★528 Apache-2.0 2025-01**；**line/line-bot-mcp-server ★809**；**kintone/mcp-server ★60**；**chatwork/chatwork-mcp-server ★53**；**ValLaboratory 駅すぱあと MCP 文档 ★11** | — |
| 行政 | **digital-go-jp/administrative-procedures-mcp ★80 MIT 2026-03（官方）** | — |

### 2.2 官方 MCP Registry 快照（Q，`04_data/mcp_registry_japan_2026-12-04.txt`）

- **【事实·实测】** 4 个检索词去重后 125 个条目。
  - 22 条描述里提到 Apify，6 条提到 x402/USDC 链上付费。
  - 能看到 BRIEF 里提到的线索：`io.github.akihidem/japan-hands`，已标注改名为 Migawari；`io.github.ihouse-corp/maru-japan-hands`，提供电话、预约、购物、到店确认等人工服务。
  - 同类的「人在日本执行」服务还有 `com.japanground/public-sandbox`（大阪实地调查）、`io.github.furoito/japan-physical-capability`、`com.senpinai/ask-japan`（数据 + 真人任务）。
  - 支付/物流类有 `app.wishpool/japan-payments-mcp`（经 KOMOJU 的コンビニ/PayPay 支付）和 `app.wishpool/japan-logistics-mcp`（ヤマト、佐川、日本郵便运单）。
- **【推断】** Registry 是收录渠道，不是流量渠道。大量同质条目说明「上架」几乎零成本；Agent 和开发者在选择时面对的是噪声，不是空白。分发问题见 02_distribution.md。

### 2.3 日本平台和 SaaS 的官方 MCP / AI 接入（仅搜索摘录，Q）

| 企业 | 动作 | 日期 | 来源 |
|---|---|---|---|
| LINEヤフー | LINE Bot MCP Server（OSS，preview） | 2025-04-14 | https://github.com/line/line-bot-mcp-server |
| LINEヤフー | Agent i Biz：通过 MCP 接入「順次整備予定」（计划阶段） | — | https://www.lycorp.co.jp/ja/news/release/020930/ |
| サイボウズ | kintone 官方 MCP（Apache-2.0） | 2025-08（二手） | https://cybozu.dev/ja/kintone/ai/kintone-mcp-server/ |
| Sansan | Sansan MCP サーバー | 2025-11-21 | https://webtan.impress.co.jp/n/2025/11/25/51730 |
| ヴァル研究所 | 駅すぱあと API MCP（之后加入ダイヤ探索、範囲探索） | 2026-01-15 | https://api-info.ekispert.com/mcp/ |
| メルカリ | Mercari MCP → ChatGPT 官方 App | 2026-01 / 2026-06-23 | https://prtimes.jp/main/html/rd/p/000000550.000026386.html |
| freee | freee-mcp OSS + 远程 MCP + Claude 连接器目录 | 2026-03-02 | https://gihyo.jp/article/2026/03/freee-mcp ；https://claude.com/connectors/freee |
| GMO ペパボ | カラーミーショップ 远程 MCP「AI コネクター」 | 2026-03-09 | https://netshop.impress.co.jp/n/2026/03/09/15713 |
| マネーフォワード | クラウド会計 API + MCP（另有 MCP 专门条款，规定自己责任） | 2026-03-26 | https://biz.moneyforward.com/support/account/news/new-feature/20260326.html ；https://biz.moneyforward.com/agreement/mcp |
| 楽天 | **没找到**官方 MCP。自有「Rakuten AI」（原楽天トラベル AI，2026-04-30 加入预约功能） | — | https://netshop.impress.co.jp/n/2026/05/07/16020 |
| 未发现官方 MCP | SmartHR、NAVITIME、ゼンリン、ジョルダン、食べログ、TableCheck、トレタ、BASE、STORES、STUDIO | — | — |

**【推断】**
- 平台策略分成两类：
  - 开放型：SaaS 厂商把 MCP 当作留存手段，让客户在 Claude/ChatGPT 里用自己的产品。
  - 自建型：乐天、LINEヤフー 这类拥有终端用户的平台，优先做自己的 Agent。
- 对我们来说，前者把连接器层拿走了，后者不会把交易入口让给第三方。

---

## 3. 候选工具清单（38 项，完整字段见 `04_tools.csv`）

### 3.1 一览（缩略版）

图例：
- 访问：开 = 无需 key；注 = 免费注册或 key；审 = 有审核或要求法人；合 = 商业合同或合作方限定；无 = 没有 API
- 已有 MCP：官 = 有官方；多 = 3 个以上第三方；少 = 1 到 2 个；无
- 风险（推断）：低 / 中 / 高 / 红 = 原则上不做

| ID | 工具 | 主要官方源 | 访问 | 已有 MCP | 需求频率（推断） | 差异化（推断） | 风险 | 判断 |
|---|---|---|---|---|---|---|---|---|
| T01 | e-Stat 统计 | e-Stat API | 注 | 多 | 中低 | 低 | 低 | 组件 |
| T02 | 法人番号核验 | 国税庁 Web-API / 全件DL | 注 / 开 | 多 | 高 | 中 | 低 | 组合底座 |
| T03 | インボイス登録番号核验 | 国税庁 公表 Web-API | 注 | 多 | 高 | 低–中 | 中（个人事业者） | 组件 |
| T04 | gBizINFO 企业画像 | gBizINFO API | 注 | 多 | 中 | 低 | 中（系统更改） | 组件 |
| T05 | EDINET 有报 | EDINET API v2 | 注 | 多（10+） | 中 | 低 | 中（金商法边界） | 红海 |
| T06 | TDnet 适时开示 | JPX / J-Quants | 合 | 少 | 中 | 低 | 中（抓取） | 不建议 |
| T07 | e-Gov 法令 | 法令 API v2 | 开 | 多（10+） | 中 | 低–中 | 中（72 条） | 商品化 |
| T08 | 补助金检索 | jGrants 公開 API | 开 | **官** + 多 | 中（季节性） | 极低 | 低 | 不单做 |
| T09 | 行政手续指南 | デジタル庁 棚卸データ / 自治体 | 开 | **官** | 中 | 中（自治体精度、多语言） | 中 | 信息服务可行 |
| T10 | e-Gov 电子申请 | 電子申請 API | 审 | 无 | 中 | 高门槛 | 高（士业） | 不适合小团队 |
| T11 | マイナポータル 连携 | マイナポータル API | 审 | 无 | 低 | 高门槛 | 高 | 长期选项 |
| T12 | 官报检索 | 官報発行サイト | 开 / 收费 | 少 | 低 | 低 | 高（隐私） | 不建议 |
| T13 | 乘换路线 | 駅すぱあと / NAVITIME / ジョルダン | 合 | **官** | 高 | 极低 | 中（抓取） | 直接用官方 |
| T14 | 实时运行 | ODPT | 审（约 2 营业日） | 多 | 高 | 低–中 | 中（按运营者许可） | 组件 |
| T15 | 地方公交 | GTFS-JP | 开 | 少 | 中 | 中 | 低 | B2G 销售重 |
| T16 | 住所规范化 / 地理编码 | ABR / 国土地理院 / ken_all | 开 | 多 | 高 | 中 | 中（非正式接口） | 组件（有价值） |
| T17 | 邮编 / デジタルアドレス | ken_all / DA API | 开 / 审 | 多 | 高 | 极低 | 低 | 商品化 |
| T18 | POI / 店铺 | Google Maps（含 Grounding Lite） | 合 | **官** | 高 | 极低 | 中 | 不自建 |
| T19 | 灾害风险 | ハザードマップ / J-SHIS / 国土数値情報 | 开 | 少 | 中 | 中 | 中 | 不动产垂直组件 |
| T20 | 成交价 / 地价 | 不動産情報ライブラリ API | 审 | 多 | 中 | 低–中 | 中 | 组件 |
| T21 | 租售物件检索 | SUUMO / HOME'S / at home | 无 | 少（抓取） | 中 | 高（若有授权） | **红**（抓取）/ 高（媒介） | 只做授权合作 |
| T22 | 乐天商品检索 | 楽天ウェブサービス（2026 新基盤） | 注 | 多 | 高 | 低 | 中（规约、改版频繁） | 联盟副业 |
| T23 | Yahoo!ショッピング 检索 | 商品検索 API v3 | 注 | 少 | 高 | 低 | 中 | 同上 |
| T24 | 二手行情 | Mercari MCP（官方） | 官 | **官** | 高 | 极低 | 红（非官方抓取） | 不自建 |
| T25 | Amazon.co.jp | Creators API（PA-API 5 已停用） | 审 | 少 | 高 | 低 | 中 | 不建议 |
| T26 | 餐厅检索 | ホットペッパーグルメ API | 注 | 少 | 高 | 低 | 低 | 组件 |
| T27 | ぐるなび / 食べログ | 付费询价 / 无 API | 合 / 无 | 少（抓取） | 高 | — | **红** | 不做 |
| T28 | 餐厅 / 美容 / 医院预约 | TableCheck / トレタ / RESERVA 等 | 合 | 无 | 高 | 高（若有供给） | 高 | 需 BD |
| T29 | 住宿检索与预订 | 楽天トラベル API（只能检索） | 注 | 少 | 中 | 低 | 高（代订 = 旅行業法） | 信息 + 跳转 |
| T30 | 运单 / 追踪 | ヤマト B2 / 佐川 / 日本郵便 | 合 | 少 | 高（商家） | 中 | 中 | 需合同 |
| T31 | 本地支付 | PayPay OPA / KOMOJU | 审 | 少 | 中 | 低 | 高（資金決済） | 不做核心 |
| T32 | 银行账户聚合 | 銀行 API（電代業） | 审 | 少（非官方） | 高 | — | **红** | 不做 |
| T33 | 会计 / HR / SaaS 操作 | freee / MF / kintone / LINE / Sansan 官方 MCP | 官 | **官** | 高 | 极低 | 低 | 只做跨 SaaS 工作流 |
| T34 | 日本业务计算 | 内閣府祝日 / 国税庁税率 / 年金料额 | 开 | 多（10+） | 高 | 低 | 中（计算责任） | 开源组件 |
| T35 | AI 电话代打 | 电话网（无 API） | — | 少（MARU、Migawari） | 中 | 中 | 高 | 只作兜底 |
| T36 | 网站 Agent 化 | 网站自身 / CMS | — | 多 | — | 见 §6 | 见 §6 | 见 §6 |
| T37 | **企业核验 / KYB 组合** | T02 + T03 + T04 + T05 + T12 + 行政处分 | 混合 | 少（组合型） | 高 | 中 | 中 | **值得验证** |
| T38 | 天气 / 警报 | 気象庁 bosai JSON / 防災情報XML | 开 | 多（8+） | 高 | 极低 | 中（気象業務法 17 条） | 商品化 |

### 3.2 关键数据源核查要点（仅搜索摘录，Q；e-Stat 规约为原文）

| 数据源 | 访问条件 | 许可与禁止 | 现状变化 | 来源 |
|---|---|---|---|---|
| e-Stat API | 注册后发放 appId；**不得转让或借给第三方**（第 3 条） | 必须 credit 表示（第 7 条）；禁止短时大量请求（第 8 条）；可不通知变更规格（第 5 条）；**没有 AI 条款**【原文】 | 运营中 | https://www.e-stat.go.jp/api/agreement/ |
| 法人番号 | Web-API 需アプリケーションID届出；全件/差分下载无需申请 | 下载数据为政府標準利用規約2.0（data.go.jp 标注） | Web-API 规约 2026-09-24 改正（细节未核实） | https://www.houjin-bangou.nta.go.jp/download/ |
| gBizINFO | 申请 token（免费） | 可「事前の通知無く」断开或限制；规约未核实 | 2026-01 系统更改 | https://info.gbiz.go.jp/common/docs/policy.pdf |
| EDINET API v2 | Subscription-Key | **禁止爬取，机器取得必须走 API** | 仕様書 2025-10 版 | https://disclosure2dl.edinet-fsa.go.jp/guide/static/disclosure/WZEK0030.html |
| 不動産情報ライブラリ | 申请 API key（个人可，2024-06 末个人申请者 1,229） | **按数据项决定能否商用** | 2024-04 开始；2025-03 累计 2,877 申请者 | https://www.mlit.go.jp/report/press/content/001884663.pdf |
| ODPT | 开发者注册，审核约 2 营业日以内 | 东京挑战赛的 token 和规约是另一套 | v4 系列（二手） | https://developer.odpt.org/ |
| 気象庁 bosai JSON | 无需 key | 政府標準利用規約2.0：须注明出处、注明加工，**不得让人误认为是国家制作**；**不是正式 API，无 SLA** | 正式渠道是防災情報XML | https://www.jma.go.jp/jma/kishou/info/coment.html ；https://www.data.jma.go.jp/developer/ryuui.pdf |
| 郵便番号 ken_all | 无需 | 「著作権を主張しません。自由に配布」 | 月次差分 | https://www.post.japanpost.jp/zipcode/dl/readme.html |
| 郵便番号・デジタルアドレス API | ゆうID + for Biz + **以法人或个人事业主身份登记组织** | 规约未核实 | 2025-05-26 开始；ver2.0 于 2026-03-19 开始 | https://www.post.japanpost.jp/question/772.html |
| e-Gov 法令 API v2 | 推断无需 key | 未核实 | 2025-03-19 发布 v2 | https://laws.e-gov.go.jp/api/2/swagger-ui/ |
| jGrants | 公开 API 无需 key（官方 MCP 源码印证） | API 规约未核实 | 官方 MCP 已发布 | https://developers.digital.go.jp/documents/jgrants/api/ |
| 日銀 時系列 API | 未核实 | 「APIサービスの利用に関するお知らせ」 | **2026-02-18 开始** | https://www.boj.or.jp/en/statistics/outline/notice_2026/not260218a.htm |
| RESAS API | — | — | **2025-03-24 全部终止** | https://opendata.resas-portal.go.jp/docs/api/v1/index.html |
| 楽天ウェブサービス | applicationId + accessKey + **Referer 必须** | 规约未核实 | 2026-02 新基盤；市场旧版约 2026-05-13 停止；トラベル旧版 2027-01-18 停止 | https://rakuten-webservice.tumblr.com/post/822725565965647872/ （二手为主） |
| ぐるなび | 法人付费（询价） | 免费期间也禁止商用（二手） | **免费 API 于 2021-06-30 结束**（BRIEF 里说的「2023 年」不对） | https://api.gnavi.co.jp/api/ |
| じゃらん Web サービス | — | — | 2020-02 起停止新注册 | https://teratail.com/questions/285317 （二手） |
| Amazon | Creators API（OAuth2） | — | PA-API 5 已停用（调用返回 403） | https://affiliate-program.amazon.com/creatorsapi/docs/en-us/paapiv5-deprecation |

**许可层面的横向结论（事实·摘录 + 推断）**

- 政府数据的许可正从「政府標準利用規約2.0」迁到「**公共データ利用規約 PDL1.0**」（2024-07-05，https://www.digital.go.jp/resources/open_data/public_data_license_v1.0 ）。
- 两者都允许商用和加工，要求注明出处、注明已加工，并**禁止让人误认为是国家提供**。
- 查到的规约里**没有一份含 AI/LLM 专门条款**。デジタル庁新闻稿正面提到期待用于 AI 模型开发。
- 【推断】Agent 输出里应该带 `source`、`fetched_at`、`license_note` 字段（POC 已实现），并避免「政府认证」类表述。
- 【推断】托管多租户服务时，用一个 appId 服务所有终端用户，可能与 e-Stat 第 3 条「不得转让或借给第三方」冲突。这一点需要向运营方确认，或者让用户自带 key（BYOK）。

### 3.3 筛选：哪些值得继续？（推断，评分 1–5）

评分维度：
- 需求：调用频率 × 是否在付费工作流里
- 可付费：是否已有预算
- 可复制性（越高越难被复制）
- 法律风险（越高越安全）
- 小团队匹配度

| 候选 | 需求 | 可付费 | 难复制 | 法律安全 | 小团队匹配 | 备注 |
|---|---|---|---|---|---|---|
| T37 企业核验/KYB 组合（实体对齐 + 变更监测 webhook） | 4 | 4 | 3 | 4 | 4 | 买方：会计/采购/B2B SaaS、金融 KYB。替代方案：TSR/TDB、freee/MF 内建的インボイス核验。【假设】已有预算，但需验证是否愿意为「公开数据整合」付费 |
| T16 住所规范化 + 地理编码 | 4 | 3 | 3 | 4 | 5 | 开源库已存在（如 Geolonia normalize-japanese-addresses，背景知识，未核实现状）；精度和 SLA 是付费理由 |
| T34 日本业务计算 | 4 | 2 | 1 | 4 | 5 | 开源引流用，不单独收费 |
| T09 行政手续指南（自治体级、多语言） | 3 | 2 | 3 | 3 | 3 | 维护量大（1,700+ 自治体）；外国居民需求真实，但付费方不清楚 |
| T19 + T20 不动产风险/价格组件 | 3 | 3 | 2 | 3 | 4 | 可作为不动产垂直方向的子模块 |
| T28 预约（经授权） | 5 | 4 | 4 | 2 | 1 | 需求最强，但要靠 BD 和履约，与团队能力不匹配 |
| T35 AI 电话兜底 | 3 | 3 | 3 | 2 | 2 | 已有 MARU、Migawari 等竞争者 |
| 单一公开数据源 MCP（T01/T07/T08/T38 等） | 2 | 1 | 1 | 4 | 5 | **已商品化** |

---

## 4. 实现方式比较：官方 API vs 授权合作 vs 浏览器自动化 vs AI 电话 vs 人工兜底

（这些是实现选项，不是产品方向。成本数字是【假设】量级，没有实测。）

| 方式 | 适用 | 合规要点 | 成本结构（假设） | 可靠性 | 结论（推断） |
|---|---|---|---|---|---|
| 官方开放 API | 公共数据、SaaS、部分 EC 检索 | 遵守规约（credit、禁止大量访问、key 不可转让、缓存与再配布条件）；政府数据需注明出处 | 几乎为 0，加托管费 | 高；但非正式接口（気象庁 bosai JSON、地理院ジオコーダ）无 SLA | **首选**，但差异化低 |
| 授权合作（合同 API、联盟） | 交通（駅すぱあと）、物流（ヤマト B2）、预约（TableCheck）、旅行 | 由合同决定；常限定使用目的（送客、联盟） | 合同费或分成；**BD 人力是主要成本** | 高 | 高价值操作唯一的正道，但与小团队的 PLG 冲突 |
| 用户授权（OAuth）代操作 | SaaS（freee、MF 等） | APPI（委託与越境移転）；令牌安全；MF 的 MCP 条款要求用户自行承担 AI 误操作风险 | 低 | 中–高 | SaaS 自己的官方 MCP 已覆盖 |
| 浏览器自动化（用户本人账户） | 没有 API 的网站 | ①**网站 ToS 常禁止 bot 或代理登录**，有违约和不法行为风险；②不正アクセス禁止法：经利用権者（用户）同意的登录，从条文构造看一般不落入定义（推断），但绕过 CAPTCHA 等技术防护要单独判断；③保管凭证有安全义务；④银行网站触及電代業；⑤高频访问有業務妨害风险（Librahack 事件：2010 年因约每秒 1 次访问被捕，后起诉猶予） | 每任务的浏览器时间 + LLM token + 失败重试；网站改版导致的维护成本高 | 低–中 | **只作兜底**，限于用户本人账户、ToS 不禁止的站点，并有显式同意 |
| 抓取公开页面再对外提供 | 食べログ、SUUMO 等 | 数据库著作物（著作権法 12 条の2）；30 条の4 不适用于替代性利用；翼システム型不法行為；登录墙后的数据属不競法「限定提供データ」；EDINET 等明文禁止爬取 | 低（短期） | 低 | **红线** |
| AI 电话代打 | 无线上渠道的店铺 | 不告知是 AI 可能被认定为欺罔（偽計業務妨害、民法 96 条，推断）；录音和转写属个人信息（APPI 利用目的）；自建线路转接可能需要電気通信事業届出；店铺可能拒绝；**没找到**禁止 AI 声音不告知的明文 | 每通电话的通话费 + 语音模型费 + 失败转人工 | 中 | 兜底；开场必须告知「AI が代理でお電話しています」 |
| 人工兜底（真人代办） | 现场确认、复杂预约 | 劳务、派遣、业务委托合同；涉及代订、代申请时适用业法 | 人工时间（最贵） | 高 | 竞争者已有（MARU Japan Hands、Migawari、japanground）；不符合不依赖人工履约的约束 |

---

## 5. 合规要点与红线

> 依据：`04_data/notes/a3_legal.md`（全部为仅搜索摘录，Q）。**这不是法律意见。** 风险等级是推断。

### 5.1 主轴：信息服务（A）与实际代办/交易（B）

- **A 类（检索、比较、提醒、草稿、指引）**
  - 主要约束：個人情報保護法、著作権法、電気通信事業法的外部送信規律、景表法和特商法的表示义务。
  - 多数情况下**不需要业法登录**。
  - 但对个别用户给出具体判断时，可能滑入士业独占：税理士法连免费也禁止。
- **B 类（订、交、付、签、发、打）**
  - 每一个动词几乎都对应一个登録、免许或士业独占。
  - 判断要素：是否「为他人」，是否「业として」，是否「有报酬」，是否属于代理、媒介或取次。
  - **趋势是不问名目**：
    - 旅行業法：即使不向旅行者收费，只要报酬与行为有相当关系就算（観光庁资料）。
    - 2026-01-01 施行的行政書士法修正：明文加入「他人の依頼を受けいかなる名目によるかを問わず報酬を得て」，并新增两罚规定（令和7年法律第65号，https://www.soumu.go.jp/main_sosiki/jichi_gyousei/gyouseishoshi/index.html ）。
    - **把收费改叫「系统费」规避不了。**

### 5.2 主要法规要点（仅搜索摘录）

1. **個人情報保護法**
   - 把用户数据交给海外 LLM 或 MCP 工具，是「委託」还是「提供」需要判断。对方在外国时，适用第 28 条（本人同意或相当措置体制），委託例外也不适用（https://www.ppc.go.jp/personalinfo/legal/guidelines_offshore ）。
   - PPC 2023-06-02 发布了生成 AI 注意喚起（https://www.ppc.go.jp/news/press/2023/230602kouhou/ ）。
   - **令和8年改正（法律第56号）**：2026-07-10 成立，07-17 公布。
     - 新设课徴金，本人数 1,000 人以下不课。
     - 新设统计作成和 AI 开发的同意例外。
     - 罚则强化部分 2027-01-17 施行；主体部分最迟 2028-07 施行（二手）。
   - 【推断】AI 开发例外针对的是统计和训练，**不覆盖**为特定用户执行任务的 Agent 处理；而且现在还没施行。
2. **著作権法**
   - 文化庁「AIと著作権に関する考え方について」（2024-03）：RAG 一类的利用只在「軽微利用」范围内可以考虑适用 47 条の5；检索后要约输出时，30 条の4 不适用（https://www.bunka.go.jp/seisaku/chosakuken/aiandcopyright.html ）。
   - 数据库著作物见 12 条の2；即使没有创作性，大规模流用也可能构成不法行为（翼システム事件）。
3. **不正アクセス禁止法 / 業務妨害**
   - 经识别符号「利用権者」承诺的情形不属于不正アクセス（条项号未核实）。
   - 但违反网站 ToS 会叠加民事风险；访问频率可参照 Librahack 事件的教训。
4. **電気通信事業法**
   - 外部送信規律（27 条の12，2023-06 施行）：埋了分析或广告 tag 就适用。
   - 「媒介他人通信」需要届出：服务方在用户与第三方之间中继消息或电话时可能该当；一旦该当，通信の秘密也随之适用（推断，需向総合通信局确认）。
5. **支付**
   - 资金在服务方停留，可能构成资金移动业。
   - 令和7年资金决济法改正（法律第66号）规制跨境收納代行（施行日未核实）。
   - 保存卡号适用割賦販売法：要求非保持化或 PCI DSS 准拠。
   - 【推断】不保存 PAN；用卡网 token（Mastercard Agent Pay 2026-05-20 完成日本首笔交易）或商户侧的支付协议。
6. **银行法 電子決済等代行業**
   - 读取账户属参照型，发起转账属更新型，原则上都需要登録并与银行签约（定义条项 2 条 17 項或 18 項，未核实）。
7. **受监管的代办**
   - 旅行業法：代订住宿和交通，即手配。
   - 宅建業法：媒介（本次没取得官方摘录）。
   - 行政書士法、税理士法、社労士法。
   - 弁護士法 72 条：法务省 2023-08 指针，以及 2026-08-21 发布的补充新指针（https://www.moj.go.jp/housei/shihouseido/housei10_00134.html ）。
   - 医師法 17 条：AI 诊断支援的最终判断属于医师（医政医発1219第1号）。
   - 職業安定法：爬取求人信息也属「募集情報等提供」，2022-10 施行，需要届出。
   - 薬機法：2026-05-01 施行的销售制度修正。
   - 金商法：针对个别用户的投资建议，即投資助言。
8. **AI 一般规范**
   - AI 推進法 2025-09-01 全面施行，没有罚则。
   - **AI 事業者ガイドライン 第1.2版（2026-03-31）新增了 AI エージェント相关内容。**
   - 経産省「AI利活用における民事責任…手引き」第1.0版（2026-04-09）的补论讨论了 Agent。
9. **Agent 下单的契约效力**
   - AI 不能是民法上的代理人；通说倾向把它看作用户的意思表示工具。
   - 越权下单时，错误、表見代理、電子消費者契約法 3 条的确认措置是否适用于 Agent，**没有判例或公开见解**。

### 5.3 红线（本研究建议默认不做，除非取得登录或资格，或由持牌方担任契约主体）

| # | 行为 | 主要依据 |
|---|---|---|
| R1 | 抓取明确禁止爬取、或在登录墙后的网站数据，再对外提供或 API 化 | 规约、著作権法 12 条の2、不競法限定提供データ、不法行為 |
| R2 | 代用户保存银行凭证或读取账户、发起转账 | 銀行法 電代業 |
| R3 | 保存卡号代付；资金在我方停留的代收代付；发行余额或积分 | 割賦販売法、資金決済法 |
| R4 | 收取报酬（任何名目）代订住宿或交通 | 旅行業法 |
| R5 | 收取报酬（任何名目）代作成或代提交官公署文书 | 行政書士法（2026 修正，两罚） |
| R6 | 对个别用户做具体税务相谈或作成申告书（即使免费） | 税理士法 52 条 |
| R7 | 对外提供自行生成的天气预报 | 気象業務法 17 条（摘录） |
| R8 | 不告知 AI 身份、冒用用户名义打电话 | 偽計業務妨害、诈欺（推断） |
| R9 | 把官报破产公告等做成可检索的个人数据库 | APPI、名誉与隐私（推断） |

**安全路线（推断）**
- A 类做深。
- B 类采用三种方式之一：
  - 用户最后一步确认，并在持牌方的流程中完成（handoff 或联盟）；
  - 与旅行社、行政书士法人、電代業者、资金移动业者合作，由对方作为契约主体；
  - 自己取得登録（成本高，不适合 MVP）。

---

## 6. 网站方向（§3 第三方向）的技术差异化分析

> 依据：`04_data/notes/a4_website_tech.md`（GitHub 数据为 API 实测，其余为仅搜索摘录，Q）。

### 6.1 逐项：已有什么、免费程度如何

| 能力 | 已有开源或平台（代表） | 免费程度 | 判断（推断） |
|---|---|---|---|
| **OpenAPI → MCP 自动转换** | FastMCP `from_openapi`（Apache-2.0，★28,872；官方文档自己说自动生成只适合起步）；openapi-mcp-generator（MIT ★651）；janwilmake/openapi-mcp-server（★906）；Postman MCP Generator；AWS Bedrock AgentCore Gateway；Azure APIM（preview）；Google Apigee MCP（preview）；Kong（Enterprise）；Zuplo（免费层可用）；Tyk api-to-mcp（MIT，已基本停更）；Speakeasy Gram（AGPL-3.0）。**Stainless 2026-05-18 宣布并入 Anthropic，托管产品关停** | 免费或网关内建 | **已商品化** |
| **远程托管 + OAuth** | Cloudflare `workers-oauth-provider`（MIT ★1,905）、`cloudflare/agents`（MIT）、MCP Server Portals、Code Mode | 免费层 | **已商品化** |
| **SaaS 连接器 + 代用户授权** | Composio（MIT ★31k）、Pipedream Connect、Zapier MCP、Arcade（Hobby 免费）、Merge Agent Handler；Klavis 主仓库已归档；Smithery 托管有关停传闻（未核实） | 每月 1K–20K 次免费 | **已商品化**（但日本本土 SaaS 覆盖未核实） |
| **内容结构化：schema.org / llms.txt / Markdown** | Google 官方：生成式 AI 搜索**不需要** llms.txt 或特殊 schema（https://developers.google.com/search/docs/fundamentals/ai-optimization-guide ）；Ahrefs 2026-05 调查：**97% 的 llms.txt 从未被请求**；Cloudflare Markdown for Agents（2026-02，Pro 以上免费）；Mintlify 免费层自带 `/mcp` 和 llms.txt。矛盾点：**Chrome Lighthouse 13.3「Agentic Browsing」检查 llms.txt 和 WebMCP** | 免费 | **商品化，且效用证据弱** |
| **NLWeb（Schema.org → MCP）** | microsoft→nlweb-ai/NLWeb（MIT ★6,265，**最近推送 2026-08-11**，近 4 个月没更新）；Cloudflare 一键部署（2025-08） | 免费 | 动能不足 |
| **WebMCP（浏览器内工具）** | W3C CG 草案；Chrome 计划 M149–156 origin trial、M157 正式发布（blink-dev，摘录） | 免费标准 | 值得跟踪，不能依赖 |
| **CMS 插件** | **WordPress**：WP 6.9 核心 Abilities API + 官方 MCP Adapter（GPL-2.0 ★1,954，experimental）；Automattic/wordpress-mcp 2026-01-19 归档。**Wix**：官方说「每个 Wix 站点自动是 MCP server」。**Shopify**：Storefront MCP 迁到 UCP。**HubSpot CMS**：Developer MCP 2026-02-19 GA。**Webflow**：官方 MCP。**カラーミー**：远程 MCP（2026-03-09，自称国内 EC 购物车首家）。**STUDIO、BASE、STORES、MakeShop、futureshop：没找到官方 MCP**；ペライチ、a-blog cms、Movable Type 未核实 | 平台内建 | 大平台已内建；**日本 SaaS 型 CMS/EC 还是空白** |
| **日本 CMS 份额** | W3Techs（内容语言为日语）：WordPress 83.1%、Shopify 2.7%、Adobe 2.4%（2025-07-16 快照，https://w3techs.com/technologies/segmentation/cl-ja-/content_management ） | — | 约 83% 的日语站点 MCP 化的技术问题已由 WP 核心解决 |
| **交易协议** | OpenAI ACP（Apache-2.0，最近推送 2026-07-18；据二手消息 OpenAI 正转向商户自控结账，未核实）；Google AP2（移交 FIDO）；**UCP**（Google + Shopify，2026-01-11 发布，Apache-2.0）；Stripe SPT **目前只支持美国、加拿大和部分欧洲**；Mastercard Agent Pay 2026-05-20 完成日本首笔交易；Google UCP 日本是候补名单 | 协议免费 | 由巨头主导，**日本处于美国优先 / 候补名单阶段** |
| **Agent-ready 检测** | Cloudflare **isitagentready.com**（免费，18 项检查，提供 API 和 MCP）；Chrome Lighthouse Agentic Browsing；Frase、websiterating 的检测；若干小型开源项目 | 免费 | **已商品化** |
| **AI 可见度 / GEO 分析** | Profound（自助档已取消）、Peec AI（约 €70 起）、Otterly（$29 起）；日本有 **LLMOチェキ**（2026-07-14，月 39,800 日元起）、User Insight、AIOGeoScan，ITreview 该类别收录 38 款 | 付费红海 | 已有日本本土竞争者 |
| **发现标准** | 官方 MCP Registry（2025-09 preview，v0.1 API 已冻结；是否 GA 未核实）；**SEP-2127 Server Cards 已 Final**（`/.well-known/ai-catalog.json`）；IETF 个人草案在路径上意见不一（`/.well-known/mcp-server`、`/.well-known/mcp.json` 等） | — | 尚未定型；**托管平台用户改不了 `/.well-known`**（Serra 草案也指出这点） |

### 6.2 真实差异化与已商品化的部分（推断）

**已商品化，不应作为卖点**
- 机械转换
- 托管 + OAuth
- SaaS 连接器
- llms.txt / schema 生成
- WordPress MCP 化
- 基础的就绪检测与 GEO 可见度

**仍可能是差异化**（按可防御性排序，全部为推断，需验证）

1. **没有 API 的中小商家「业务操作」的人工建模**
   - 例如预约、改约、到店取货、代金引换、のし、配送时间段、ポイント、インボイス发行。
   - 需要从网页表单、后台或 LINE 流程反向建模成 tool，写出日语参数语义（和暦、住所、全角半角、敬語）。
   - 自动转换器做不到这一层。
   - **但它本质是专业服务**，规模化难。可以考虑沉淀成可复用的「日本业态 ability 模板库」，按美容院、诊所、餐厅、EC 分类。
2. **写操作的审批、幂等和结果验证**
   - 内容：Agent 下单或预约前的用户确认；重复下单防护；执行后核对是否真的成功；失败通知店主。
   - 现有平台多数只解决「拿到 token」。
   - 这一层同时是 §5 合规需要的控制点：最后一步确认、审计日志、金额上限。【推断】合规需求与技术需求重合，所以这一项相对可防御。
3. **日本 SaaS 型 CMS/EC 的托管发现与调用层**
   - 对象：STUDIO、BASE、STORES、ペライチ、MakeShop 等，用户改不了 `/.well-known`。
   - 风险：平台方随时可能自己做（カラーミー 已经做了）。最可能的结局是成为平台的合作伙伴或外包，或者被平台内建替代。
4. **日语调用质量评测**
   - 现有 GEO 工具测的是「有没有被提及」，不测「能不能被正确选中、正确填参」。
   - 可以作为网站方向的检测或分析产品。但买方是谁、预算有多少，【未核实】。

### 6.3 网站为什么愿意接入？Agent 为什么愿意用？（推断与假设）

**网站侧**
- 只有当 Agent 能带来**可归因的转化**（预约、订单）时，才有付费理由。
- 现在的证据：
  - Cloudflare Radar 显示 AI 爬虫的抓取与回访比例极不平衡（例如 Anthropic 约 50,000:1，一时点数据，https://blog.cloudflare.com/ai-search-crawl-refer-ratio-on-radar ）；
  - 交易协议在日本尚未开放。
- 【假设】2027 年前，日本中小商家**为 MCP 本身付费的意愿很低**；为「LINE、电话预约的自动化」付费的意愿较高（已有 IVRy 等 AI 电话 SaaS，背景知识）。

**Agent 侧**
- 只有在默认配置、官方目录或用户安装里出现，才会被调用（见 02_distribution.md）。
- 中小商家各自的 MCP 很难被单独发现，**聚合是必要的**。但聚合者（Google Maps、食べログ、ホットペッパー）就是现有平台。

**结论（推断）**
- 「给每个网站生成 MCP」不应作为独立 SaaS。
- 如果要做网站方向，切入点应该是：**某个日本垂直业态的预约/订单写操作层**（ability 模板 + 审批 + 结果验证 + 审计），以「减少电话和 LINE 人工应对」的形式卖给商家或预约 SaaS，而不是卖「Agent-ready」。
- 这和 01、03 中关于付费方的结论需要交叉核对。

---

## 7. POC 结论（`04_poc/`）

**内容**
- 3 个只读工具：`jma_find_office`、`jma_forecast`、`jgrants_search`。
- 输出带 `source`、`fetched_at`、`license_note`。
- 错误分类统一（invalid_input / upstream_http / upstream_timeout / network / schema_changed，并标明能否重试）。
- 带缓存。
- 用 MockTransport 回放 fixture 做离线测试，另有一个 MCP 内存客户端的协议测试。

**【事实·实测】**
1. `pytest`：**5 passed**。
2. live 调用被沙盒代理拦截，返回 `ProxyError`，被正确归类为 `network`，retryable=true。因此**限流、延迟、数据质量都没测到**。
3. fixture 是合成样例。字段依据デジタル庁官方 `jgrants_mcp_server/core.py`（经 raw.githubusercontent.com 读取）：base URL 为 `https://api.jgrants-portal.go.jp/exp/v1/public`，`GET /subsidies`，keyword 长度 2–255，sort 只能取 created_date / acceptance_start_datetime / acceptance_end_datetime，acceptance 取 0 或 1，响应在 `result` 数组里。
4. 开发时间约 1 小时，代码约 200 行（含测试）。
5. PyPI 上 `mcp` 已到 2.3.0，`mcp.server.fastmcp` 被移除，改名为 `MCPServer`，v1 代码直接 ImportError。因此固定为 `mcp<2`（1.30.0）。

**【推断】**
- 协议层很便宜。成本在：
  - 上游非正式接口的变更监测；
  - 许可和出处的正确表示；
  - 跨源实体对齐；
  - 日语规范化；
  - SDK 的破坏性升级。
- 「无需 key 的公开 API」恰恰是所有人都能做的部分；有门槛的部分（key 申请、规约里禁止转让 key、按数据项决定能否商用）才可能形成**合规化的托管价值**，但前提是先向运营方确认托管模式是否被允许。

**跳过（需要 key）**

| API | 需要什么 |
|---|---|
| 法人番号 | アプリケーションID届出 |
| e-Stat | 注册取 appId |
| gBizINFO | token |
| EDINET | Subscription-Key |
| 不動産情報ライブラリ | API key，需审核 |
| ODPT | 开发者注册，约 2 营业日 |
| インボイス公表 | アプリケーションID |

---

## 8. 需要专业人士核实的问题（按优先级）

**律师 / 法规**
1. **托管多租户与 API key**：e-Stat 规约第 3 条禁止转让 key；法人番号、インボイス Web-API（2026-09 改正）、gBizINFO、不動産情報ライブラリ 的规约，是否允许「我方用自己的 key 给第三方 Agent 提供结果」？缓存和再提供的期限？（需要读原文，必要时向运营方确认。）
2. **APPI**：把用户请求（含个人数据）交给海外 LLM 和第三方 MCP 工具，属于委託还是提供，是否满足第 28 条的相当措置；令和8年改正后课徴金的影响；在 KYB 组合里保存个人事业者（インボイス）信息的利用目的与第三者提供。
3. **行政書士法（2026 修正）**：「用户自己填写的表单工具」与「AI 根据判断作成文书」的界线；订阅费是否属于「いかなる名目」的报酬；代理电子提交的可否。总务省对 SaaS 是否有见解。
4. **旅行業法**：只做信息比较 + 跳转、收联盟佣金时，佣金是否构成「报酬」；Agent 以用户名义在官网直接预订，是否属于代理、媒介或取次。
5. **電気通信事業法**：Agent 代发消息、AI 电话转接时，是否属于「媒介他人通信」，是否需要届出，向総合通信局确认。
6. **不正アクセス禁止法 / ToS**：用户同意下用其账户做浏览器自动化，在网站 ToS 禁止时的民刑风险；保管凭证的义务。
7. **電代業 / 資金決済法**：只经由已登録的電代業者 API 是否就可以不登録；令和7年改正中跨境收納代行的施行日和适用除外。
8. **気象業務法 17 条**：对气象厅预报做「摘要、改写、按地点插值」是否属于「予報」。
9. **著作権法 / 不競法**：对公开页面做 RAG 时「軽微利用」的量化；聚合多个网站的商家信息（营业时间、菜单）对外提供的风险。
10. **Agent 下单的契约效力**：越权下单的效果归属；電子消費者契約法 3 条的确认措置由 Agent 点过时是否成立；用户规约里免责条款的有效性（消費者契約法 8 条等）。

**技术 / 需要实测**
- 在能访问日本政府域名的环境里重跑 POC，测：限流（429 的阈值）、延迟、气象庁 JSON 的结构稳定性（建议每日监测 diff）、jGrants 返回数据的完整度。
- 各平台规约原文：楽天、Yahoo!、ホットペッパー 的缓存期限、credit 表示、AI 和第三者提供条款（见 04_data/notes/a2_commercial_apis.md，未能核实）。
- 价格：駅すぱあと、NAVITIME、ZENRIN、ぐるなび（付费版）。
- WebMCP 在 chromestatus 上的实际状态；MCP Registry 是否 GA；Smithery 托管是否关停。

---

## 9. 给总控的交叉核对提示

- **对 01（市场）**：MARU Japan Hands、Migawari（原 japan-hands）、japanground、senpinai/ask-japan 都在官方 Registry 里有条目。Registry 条目名称和描述见 `04_data/`。各条目的首次收录日期可以从 Registry API 的 `_meta`（published_at）取。本研究没有整理这些日期，01 如需要请复查。
- **对 02（分发）**：Registry 里批量发布者的同质条目占约一半，说明「上架」不等于「被发现」；freee 能进 Claude 连接器目录，是 SaaS 官方身份的结果。
- **对 03（商业）**：
  - 单一公开数据源 MCP 的价格基本为 0；
  - 可能的付费点是 KYB 组合的 SLA 和变更监测，以及写操作层的审批和审计；
  - 合规成本（律师意见、登録）应该放进单位经济模型。

## 10. 主要来源（全部为 Q；除注明外均为「仅搜索摘录」）

- e-Stat API 利用規約（原文）：https://www.e-stat.go.jp/api/agreement/
- 公共データ利用規約 PDL1.0：https://www.digital.go.jp/resources/open_data/public_data_license_v1.0
- 気象庁 利用規約：https://www.jma.go.jp/jma/kishou/info/coment.html ；留意事項：https://www.data.jma.go.jp/developer/ryuui.pdf
- 法人番号 下载：https://www.houjin-bangou.nta.go.jp/download/
- EDINET 利用規約：https://disclosure2dl.edinet-fsa.go.jp/guide/static/disclosure/WZEK0030.html
- 不動産情報ライブラリ（国交省报道资料）：https://www.mlit.go.jp/report/press/content/001884663.pdf
- ODPT：https://developer.odpt.org/
- 郵便番号データ readme：https://www.post.japanpost.jp/zipcode/dl/readme.html
- デジタルアドレス API：https://www.post.japanpost.jp/notification/pressrelease/2025/00_honsha/0526_02_01.pdf
- jGrants API：https://developers.digital.go.jp/documents/jgrants/api/ ；官方 MCP（经 raw.githubusercontent.com 读取源码）：https://github.com/digital-go-jp/jgrants-mcp-server
- RESAS 终止：https://opendata.resas-portal.go.jp/docs/api/v1/index.html
- 日銀 API：https://www.boj.or.jp/en/statistics/outline/notice_2026/not260218a.htm
- ぐるなび API：https://api.gnavi.co.jp/api/
- Amazon Creators API：https://affiliate-program.amazon.com/creatorsapi/docs/en-us/paapiv5-deprecation
- freee MCP：https://gihyo.jp/article/2026/03/freee-mcp ；マネーフォワード：https://biz.moneyforward.com/support/account/news/new-feature/20260326.html
- 駅すぱあと MCP：https://api-info.ekispert.com/mcp/ ；Mercari：https://prtimes.jp/main/html/rd/p/000000550.000026386.html
- カラーミー MCP：https://netshop.impress.co.jp/n/2026/03/09/15713
- PPC 越境移転指针：https://www.ppc.go.jp/personalinfo/legal/guidelines_offshore ；生成 AI 注意喚起：https://www.ppc.go.jp/news/press/2023/230602kouhou/
- 文化庁 AI と著作権：https://www.bunka.go.jp/seisaku/chosakuken/aiandcopyright.html
- 行政書士法 修正：https://www.soumu.go.jp/main_sosiki/jichi_gyousei/gyouseishoshi/index.html
- 旅行業法概要：https://www.mlit.go.jp/kankocho/seisaku_seido/ryokogyoho/ryokogyohogaiyo.html
- 電代業：https://www.fsa.go.jp/common/shinsei/dendai/index.html
- 法务省 72 条指针：https://www.moj.go.jp/housei/shihouseido/housei10_00134.html
- 経産省 AI 民事责任手引き：https://www.meti.go.jp/press/2026/04/20260409001/20260409001.html
- 税理士法 基本通達：https://www.nta.go.jp/law/tsutatsu/kihon/zeirishi/02.htm
- Google AI 优化指南：https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
- llms.txt 调查（Ahrefs）：https://ahrefs.com/blog/llmstxt-study/
- Chrome Lighthouse Agentic Browsing：https://developer.chrome.com/docs/lighthouse/agentic-browsing
- isitagentready：https://isitagentready.com/
- Stainless 并入 Anthropic：https://stainless.com/blog/stainless-is-joining-anthropic/
- WordPress MCP Adapter：https://developer.wordpress.org/news/2026/02/from-abilities-to-ai-agents-introducing-the-wordpress-mcp-adapter/
- W3Techs 日语 CMS：https://w3techs.com/technologies/segmentation/cl-ja-/content_management
- UCP：https://developers.google.com/merchant/ucp?hl=ja ；Stripe SPT：https://docs.stripe.com/agentic-commerce/concepts/shared-payment-tokens
- Mastercard 日本首笔 Agent 交易：https://www.mastercard.com/jp/ja/news-and-trends/stories-japan/2026/may/mastercard-completes-first-agentic-transaction-in-japan.html
- MCP Server Cards SEP-2127：https://modelcontextprotocol.io/seps/2127-mcp-server-cards
- Cloudflare crawl-to-refer：https://blog.cloudflare.com/ai-search-crawl-refer-ratio-on-radar
- 实测数据：GitHub REST search（`04_data/github_mcp_search_2026-12-04.tsv`）、MCP Registry API（`04_data/mcp_registry_japan_2026-12-04.txt`）

---

## 11. 对四个问题的输入（以联合创始人视角，直说）

> 依据本文件的证据。标注沿用 §0：事实 / 推断 / 假设。

### ① 我们到底应该做什么？

- **不要做「Japan MCP Gateway / 日本公开数据 MCP 合集」。**
  - 【事实·实测】Registry 里已有 125 个日本相关条目，同一数据源有 3 到 10 个以上的重复实现，デジタル庁和主要 SaaS 自己在出官方 MCP。
  - 【推断】这个方向的商业逻辑不成立：没有稀缺性，没有付费方，也没有护城河。
- **不要做「通用 Agent-ready 网站 SaaS」。**
  - 【事实·摘录】转换、托管、检测、llms.txt 已免费或由平台内建；WordPress（约 83% 的日语站点）在 6.9 核心里已有 Abilities API 和 MCP Adapter；Wix 称「每个站点自动是 MCP」。
- **不要以代办（订、付、申请）为起点。**
  - 【推断】旅行業法、行政書士法、電代業、資金決済法会让小团队在验证需求之前就背上牌照和律师成本。
- **相对值得做的，是「把难的部分做成别人能直接用的组件」。** 按优先级（推断，需要 §9 的实验验证）：
  1. **日本企业核验/KYB 数据层（T37）**
     - 内容：法人番号全件 + 日次差分、インボイス、EDINET、gBizINFO、官报、行政处分，做实体对齐，提供变更 webhook，同时提供 MCP、REST 和开源 SDK。
     - 难点在数据工程（实体对齐、日次同步、规约合规），不在协议层；付费方是现成的 B2B SaaS 和经理/采购部门。
  2. **日本「写操作安全层」**
     - 内容：面向某一个垂直业态（例如美容院或诊所的预约 SaaS）的 ability 模板，加上人工确认、幂等、结果验证和审计。
     - 卖给预约 SaaS 或商家，用途是「让 Agent 可以安全地改约、预约」。这一层与合规控制点重合，比纯连接器更难被替代。但需要至少一个合作方，不符合纯 PLG。
  3. **开源的日本规范化与计算组件**（住所、和暦、营业日、税额）
     - 只用于引流和建立开发者信任，不单独收费。

### ② 用户或 Agent 为什么会用我们的产品？

- 【推断】Agent 不会因为「有 MCP」而选我们；同类工具太多，选择取决于安装和默认配置（见 02）。能形成选择理由的只有：
  - **准确性可验证**：每条结果带出处、取得时间和许可说明（POC 已实现），以及实体对齐的置信度；
  - **覆盖与新鲜度承诺**：日次更新、变更通知，这是单个开源 MCP 作者不会承诺的；
  - **合规化托管**：替用户处理 key 申请、规约遵守、出处表示和 APPI 说明。前提是先确认规约允许托管（§8-1），否则这个理由不存在；
  - **写操作的安全性**：人工确认、幂等、结果核对，对商家和平台是「敢让 Agent 动」的前提。
- 【事实·摘录】反例：freee 进 Claude 连接器目录，靠的是 SaaS 官方身份和既有客户，不是工具质量。我们没有这种身份，只能靠数据质量或安全层取胜。

### ③ 缺少推广资源时，如何获得规模化使用？

- 【推断】从供给侧证据看，Registry 和 GitHub 上架几乎零成本，同质条目很多，**上架本身不带来使用**。
- 可行的自然增长路径（假设，待验证）：
  1. **嵌入别人的产品，而不是争 Agent 的注意力**：做成会计、经费、采购 SaaS 能直接调用的 KYB API 和 webhook，这类开发者会主动搜「法人番号 API」「インボイス 一括チェック」；分发就是集成。
  2. **开源组件当入口**：住所规范化和日本业务计算这类每个日本开发者都要重写的库，比 MCP 更容易被依赖和引用；需要托管、SLA 或批量处理的用户自然转成 API 用户。
  3. **跟随官方生态**：在デジタル庁、SaaS 官方 MCP 不覆盖的「跨源组合」上补位，而不是和官方单源 MCP 正面竞争。
- 指标要区分：GitHub stars 和 Registry 条目（几乎没有信号）、托管 API 的活跃 key 数、有效调用数、付费集成数。只有后三者能证明使用。

### ④ 获得用户和调用量之后，能捕获什么商业价值？

- 【推断】单源公开数据调用的价格趋近于 0，不应指望按调用收费。可捕获的价值：
  - **数据层的 SLA 与变更监测订阅**（KYB）：按监控企业数或按 API 档位收费，对标信用调查公司的低端替代。但要先验证，B2B 是否愿意为「公开数据整合」付费，而不是直接买 TSR/TDB 的数据（【假设】）。
  - **写操作层的按成功事务或按商家订阅收费**：前提是有合作方和明确的责任分界。交易佣金受旅行業法等业法约束（§5），**不应把佣金当作基准情景**。
  - **合规成本本身就是壁垒，也是成本**：律师意见、规约确认、APPI 体制需要计入单位经济；如果这些做不到，「合规化托管」就不是价值。
- 【推断】如果 MCP 成为免费标准、模型厂商内建工具检索，我们还剩下：日次维护的对齐数据、变更事件流、写操作的审计与验证，以及与合作方的合同。协议层本身不剩任何东西。
