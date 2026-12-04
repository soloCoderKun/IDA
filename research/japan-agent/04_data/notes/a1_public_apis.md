# 日本公共/政府数据源与 API 核查（A1）

查询日：2026-12-04　｜　核查人：研究子代理（只用公开资料，未注册、未申请、未联系任何人）

## 0. 方法与重要限制（请先读）

- **沙盒网络限制**：本次会话里 WebFetch 打不开几乎所有日本官方域名（*.go.jp、boj.or.jp、post.japanpost.jp、odpt.org、gtfs-data.jp 均报 `ENOTFOUND`，即不在会话允许的网络域名内）。**唯一直接打开原文的是 e-Stat API 利用規約页**（https://www.e-stat.go.jp/api/agreement/ ）。
- 因此除 e-Stat 規約外，**下面所有内容都是「仅搜索摘录」**：来自 WebSearch 返回的官方页面摘录，和搜索引擎对这些摘录的转述，没有逐条读原文。我已尽量引用官方 URL，但条文措辞、数值、日期**正式使用前都必须打开原文复核**。
- 标注约定：
  - 【事实·原文】= 读过原文
  - 【事实·摘录】= 仅搜索摘录（官方来源）
  - 【二手】= 第三方博客或报道
  - 【推断】= 我的推断
  - 【未核实】= 没查到
- 要放行抓取，需要在会话网络设置里允许 *.go.jp 等域名（这是上级需要知道的阻塞项）。

---

## 1. 总览表

| # | 数据源 / API | 提供机构 | 需 key/申请? | 个人可否 | 许可/規約 | 限流 | 费用 | 现状/变化 |
|---|---|---|---|---|---|---|---|---|
| 1 | e-Stat API | 総務省統計局 | 需 e-Stat 用户注册，再按应用发 appId | 可（注册制）【推断】 | API 規約，另有 e-Stat 利用規約；必须显示 credit | 未公布数值；可按负载限制，禁止短时间大量请求 | 免费【推断，未见收费条款】 | 运营中 |
| 2 | 法人番号 Web-API / 全件DL | 国税庁 | Web-API 需アプリケーションID届出；下载无需 | 規約写「法人名・氏名」，即个人也可【推断】 | 下载数据：政府標準利用規約2.0（data.go.jp 标注） | 未核实 | 免费 | Web-API 規約 2026-09-24 有新旧对照（改正） |
| 3 | gBizINFO API | 経産省/デジタル庁 | 需申请 API token（免费） | 未核实 | 未核实 | 可不事先通知就限制或断开访问 | 免费【二手】 | 2026-01 系统更改 |
| 4 | EDINET API v2 | 金融庁 | 需 Subscription-Key（账号注册后发放） | 未核实 | EDINET 利用規約：禁止爬取，机器获取必须走 API | 未核实 | 免费【推断】 | 仕様書 v2，2025-10 版 |
| 5 | 国土数値情報 | 国交省 | 下载无需 | 可 | 按数据集：CC BY 4.0 / 非商用等 | — | 免费 | 2025-12-19 部分数据从非商用改为 CC BY 4.0 |
| 6 | 不動産情報ライブラリ API | 国交省 | 需 API key（申请） | 可（2024-06 末个人申请者 1,229） | 按数据项决定能否商用 | 未核实 | 免费 | 2024-04 开始；2025-03 申请者 2,877 |
| 7 | ODPT 公共交通オープンデータセンター | 公共交通オープンデータ協議会 | 需开发者用户注册与审核（约 2 个工作日内） | 可【二手+摘录】 | 未核实（含按运营者分别设定的条件【未核实】） | 未核实 | 免费【推断】 | API v4 系列【二手】 |
| 8 | GTFS-JP | 国交省（规格） | — | — | 规格本身；数据许可由各运营者决定 | — | — | 规格 v4 已发布 |
| 9 | 気象庁 bosai JSON | 気象庁 | 无 | 可 | 不是正式 API；网站規約按政府標準利用規約2.0 | 防災情報XML：每日超过 10GB 封 IP【二手】 | 免费 | 没有 SLA |
| 10 | 気象業務支援センター | (一財)気象業務支援センター | 签约 | 未核实 | — | — | 按实费收费 | — |
| 11 | 郵便番号データ ken_all | 日本郵便 | 无 | 可 | 不主张著作权，可自由分发 | — | 免费 | 月度差分；有 UTF-8 版 |
| 12 | 郵便番号・デジタルアドレス API | 日本郵便 | ゆうID + for Biz 账号 + 组织注册 | 需以法人或个人事业主身份注册组织；纯个人能否用未核实 | 未核实 | IP 最多登记 10 个【二手】 | 免费 | 2025-05-26 开始；ver2.0 于 2026-03-19 开始 |
| 13 | アドレス・ベース・レジストリ | デジタル庁 | 下载无需 | 可 | 专用利用規約（地番相关要同时同意法務省規約） | — | 免费 | 2025-06 公开经自治体确认的町字数据 |
| 14 | e-Gov 法令 API v2 | デジタル庁 | 未核实（推断不需要） | — | 未核实 | 未核实 | 免费 | v2 于 2025-03-19 发布；v1 暂时并存 |
| 15 | e-Gov 電子申請 API | デジタル庁 | 面向软件开发者；有规约；检证环境需要 Basic 认证 | 未核实 | 電子申請 API 利用規約 | — | — | — |
| 16 | 国立国会図書館サーチ API | NDL | 有申请表（是否所有人都要填未核实） | 未核实 | 书志数据营利与非营利都可免费用；第三方数据另依提供方条件（如 CC BY-NC） | 未核实 | 免费 | 2024-01-05 改版；书影 API 预告终止 |
| 17 | 特許庁 特許情報取得 API（试行） | 特許庁 | 需利用者注册（邮件提交申请书） | 法人或个人 | API 利用規約 | 每日上限，例如经过信息 400 次 | 免费【推断】 | 手引 v2.0（2025-05-01） |
| 18 | 特許情報標準データ | 特許庁/INPIT | 需注册下载服务 | 未核实 | 下载服务利用指南 v1.0 | — | 未核实 | 每日更新 |
| 19 | 日銀 時系列統計 API | 日本銀行 | 未核实（推断不需要） | — | 见「APIサービスの利用に関するお知らせ」 | 每次查询超过 1,250 个系列报错【二手】 | 免费【推断】 | 2026-02-18 开始 |
| 20 | RESAS API | 内閣府 | — | — | — | — | — | **2025-03-24 全部终止** |
| 21 | 国土地理院 タイル/標高API/ジオコーダ | 国土地理院 | 无（瓦片注明出处即可） | 可 | 地理院コンテンツ利用規約（PDL1.0） | 未核实 | 免费 | ジオコーダ的正式地位未核实 |
| 22 | 官報（電子版） | 内閣府 | 无 | 可 | 未核实 | — | 近 90 天免费；检索服务收费 | 2025-04-01 起电子数据是正本 |
| 23 | data.go.jp（CKAN） | デジタル庁 | 无 | 可 | 各数据集不同；PDL1.0 推荐 | 未核实 | 免费 | — |
| 24 | マイナポータル API | デジタル庁 | 利用申请 → 接续确认 → 审核 → 正式环境 | 实际面向民间事业者【推断】 | 未核实 | — | 未核实 | 2026-03 时 267 个事业 |
| 25 | J-SHIS Web API | 防災科研 NIED | 未核实 | — | 未核实 | 未核实 | 免费【推断】 | 2012 年起 |
| 26 | ハザードマップポータル | 国交省/国土地理院 | 未核实 | — | 未核实 | — | — | 有开放数据瓦片 |
| 补1 | jGrants 補助金 API | デジタル庁 | 公开 API 不需要 key【二手】 | 可 | 有 API 利用規約（内容未核实） | 未核实 | 免费 | — |
| 补2 | 適格請求書発行事業者公表 Web-API | 国税庁 | 需アプリケーションID | 未核实 | 規約 2026-09-21 改正 | 未核实 | 免费 | — |
| 补3 | 国会会議録検索システム API | NDL | 未核实（推断不需要） | — | 再分发可能需要许可【推断】 | 未核实 | 免费 | — |
| 补4 | 気象庁 防災情報XML | 気象庁 | 无 | 可 | 同气象厅規約 | 每日 10GB【二手】 | 免费 | 有正式规格，是比 bosai JSON 更正规的渠道 |

---

## 2. 逐项要点

### 1. e-Stat API（政府統計の総合窓口 API 機能）

- **提供机构与入口**：総務省統計局。入口 https://www.e-stat.go.jp/api/ （查询 2026-12-04）
- **访问条件**
  - 只有注册用户能用：「本機能は、利用登録をした利用者のみ利用することができます」（第2条）。【事实·原文】https://www.e-stat.go.jp/api/agreement/ 查询 2026-12-04
  - 注册后由运营方发放アプリケーションID，不得转让或借给第三方（第3条）。【事实·原文】同上
  - 获取方式：登录 My Page，在「API機能（アプリケーションID発行）」里按应用分别获取。【事实·摘录】https://www.e-stat.go.jp/api/api-info/api-guide/ 查询 2026-12-04
- **規約要点**【事实·原文】https://www.e-stat.go.jp/api/agreement/ 查询 2026-12-04
  - 内容的利用条件依另行规定的 e-Stat 利用規約（第6条）。本页没有直接写商用是否允许。
  - 使用 API 的服务必须按 credit 页面规定的方式显示数据来源（第7条）。
  - 禁止妨碍运营，禁止短时间大量请求（第8条）。
  - 运营方可按服务器负载限制访问，可不事先通知就停止服务或变更规格（第5条）。
  - 违反规约可不经通知取消使用资格（第9条）。
  - 没有关于 AI/LLM 的明文。
- **商用**【推断】：e-Stat 网站内容一般适用政府標準利用規約或 PDL 系，所以大概率允许商用。但 e-Stat 利用規約本身未核实。
- **限流**：没看到具体数值，只有负载限制和禁止大量请求的定性条款。
- **未核实**：费用条款（推断免费）、v3.0 的细节、credit 的具体文字。

### 2. 法人番号システム Web-API ／ 全件ダウンロード（国税庁）

- **Web-API**
  - 需要提交「アプリケーションID発行届出」。每个 ID 要指定一个没用于其他 ID 的邮箱；名称、邮箱、电话变更时须申报变更。【事实·摘录】
    - https://www.houjin-bangou.nta.go.jp/documents/k-web-api-tetuduki.pdf
    - https://www.houjin-bangou.nta.go.jp/pc/oshirase/r08/images/20260924_shinkyu_k_API.pdf
    - 查询 2026-12-04
  - 规约里写的是「法人名・氏名」。【推断】个人也可以申请。
  - 审核时长：【未核实】。
- **2026 年的变化**
  - 2026-09-24 公布了 Web-API 機能利用規約的新旧对照表（有改正，具体条款和施行日未核实）。【事实·摘录】同上 PDF
  - 2026-05-20 有一则检证环境设定变更的通知。【事实·摘录】
- **全件・差分下载**
  - 内容是基本3情报（名称、所在地、法人番号），提供 CSV/XML（Unicode）。
  - data.go.jp 上标注的许可是「政府標準利用規約（第2.0版）」。【事实·摘录】https://data.e-gov.go.jp/data/ja/dataset/mof_20151130_0135/resource/c1163eba-f202-4f2a-88a0-5fa85b97810a 查询 2026-12-04
  - 差分数据按日（营业日傍晚）更新。【事实·摘录，可能是旧版规格】https://www.houjin-bangou.nta.go.jp/setsumei/pamphlet/images/k-specifications.pdf
  - 下载入口：https://www.houjin-bangou.nta.go.jp/download/
- **限流**：【未核实】。

### 3. gBizINFO API（経産省／デジタル庁）

- **REST**
  - 提供方式：GET + JSON，可按法人番号查询。规格公开在 https://info.gbiz.go.jp/hojin/swagger-ui.html 。【事实·摘录】API ポリシー ver1.01：https://info.gbiz.go.jp/common/docs/policy.pdf 查询 2026-12-04
  - 政策文件写明可「事前の通知無くアクセスの遮断や利用制限を実施する場合があります」，并声明免责。【事实·摘录】同上
- **Token**：通过 Web API 利用申请获取 token，免费，token 放在请求头里。【二手】https://www.issoh.co.jp/tech/details/20055/
- **系统更改**：「2026年1月にGビズインフォを更改」。【事实·摘录】https://www.meti.go.jp/policy/digital_transformation/gbizinfo/ 查询 2026-12-04
  - 有 v2 端点的说法（据称基于 2026-11 时点的 REST API 2.0）。【二手，未核实】
- **SPARQL**：【未核实】（更改后是否保留，未查到）。
- **利用規約**（商用、出处）：【未核实】。

### 4. EDINET API v2（金融庁）

- **入口与认证**
  - 端点：https://api.edinet-fsa.go.jp/ 。在请求参数里带 `Subscription-Key`，key 在「APIキー発行画面」创建账号后发放。【事实·摘录】
    - https://api.edinet-fsa.go.jp/WEEE0090.aspx
    - 仕様書 v2（2025-10 版）：https://disclosure2dl.edinet-fsa.go.jp/guide/static/disclosure/download/ESE140206.pdf
    - 查询 2026-12-04
  - 多因素认证的要求：【未核实】。
- **利用規約**【事实·摘录】https://disclosure2dl.edinet-fsa.go.jp/guide/static/disclosure/WZEK0030.html 查询 2026-12-04
  - 检索、阅览、下载、API 都需同意规约。
  - 金融庁可不事先通知就变更规约。
  - **禁止用爬取等技术机械获取网站内容**，机器获取应使用 API 功能。
- **其他**：可以取得由 XBRL 转换的 CSV。【事实·摘录】
- **商用与二次利用**：金融庁规约有无明文，【未核实】。原始披露文件的著作权属于提交公司还是其他主体，也【未核实】。
- **限流**：【未核实】。

### 5. 国土数値情報（国交省）

- **入口**：https://nlftp.mlit.go.jp/ksj/ 。下载无需申请。
- **许可**：各数据集分别规定（CC BY 4.0 / 非商用 等）。
  - 2025-12-19：「三大都市圏計画区域」从非商用改为 CC BY 4.0。【事实·摘录】https://www.mlit.go.jp/tochi_fudousan_kensetsugyo/chirikukannjoho/content/001991354.pdf 查询 2026-12-04
- **计划**：2026-09 公开都道府県地価調査 R8 版，2026-11 公开洪水浸水想定区域 R8 版。【事实·摘录】同上
- **API 提供**：【未核实】（推断只有文件下载）。

### 6. 不動産情報ライブラリ API（国交省，2024-04 开始）

- **访问条件**
  - 需要 API key，在库内申请页提交，免费。【事实·摘录】https://www.mlit.go.jp/report/press/content/001753284.pdf
  - 刚上线时曾提示「APIキーが5営業日以内に発行できない場合はある」。【二手·报道】https://www.bcnretail.com/market/detail/20240409_415502.html 查询 2026-12-04
- **申请者构成**
  - 2024-06 末：法人 661 社、个人 1,229 者，所以个人可以申请。【事实·摘录】国交省资料（同系列 press PDF）
  - 2025-03：申请者累计 2,877 者。【事实·摘录】https://www.mlit.go.jp/report/press/content/001884663.pdf
- **商用**：按数据项决定。2024-07 起「駅別乗降客数」全部可商用；小学校区、中学校区、福祉施设的可商用数据增加。【事实·摘录】https://www.mlit.go.jp/report/press/content/001753282.pdf 等
- **未核实**：审核标准、规约中的出处与再分发条文、限流。

### 7. ODPT 公共交通オープンデータセンター

- **开发者注册**
  - 必须在开发者站注册用户才能用 API。
  - 申请内容没问题的话，**最多约 2 个工作日**会收到批准邮件；资料不全可能注册失败。【事实·摘录】https://developer-test.odpt.org/ja/info （正式站为 https://developer.odpt.org/ ）查询 2026-12-04
  - 实际批准往往在 10 分钟到 1 小时左右。【二手】
- **与「東京公共交通オープンデータチャレンジ」的区别**
  - 挑战赛有单独的开发者站 https://developer-tokyochallenge.odpt.org/ ，并使用挑战赛专用 token 和规约。【事实·摘录】
  - 历届挑战赛允许营利使用，但须遵守挑战赛规约。【二手·募集页】https://compe.japandesign.ne.jp/tokyochallenge-traffic-opendata-2020/
  - 【推断】挑战赛数据中有一部分只在比赛期间、按比赛规约提供，不能等同于 ODPT 常设中心的数据。
- **另一个注册体系**：ODPT 会员（入会申请）是 https://members-portal.odpt.org/admission ，和开发者注册是两回事。【事实·摘录】
- **未核实**：规约正文、是否有需要单独同意的事业者数据（例如部分铁路公司）、限流。
- **API 版本**：v4.x。【二手】

### 8. GTFS-JP / 標準的なバス情報フォーマット

- **规格**：国交省「公共交通運行情報標準データ仕様（GTFS-JP）v4」已发布。前身是 2017 年的「標準的なバス情報フォーマット」，第3版发布于 2021-07。由静态 GTFS-JP 和 GTFS-RT 组成。【事实·摘录】https://www.mlit.go.jp/sogoseisaku/transport/sosei_transport_tk_000067.html 查询 2026-12-04
- **数据许可**：由各运营者自行设定（多为 CC BY 4.0）。【推断】
- **聚合仓库 gtfs-data.jp**：【未核实】（无法访问）。

### 9. 気象庁 防災情報 JSON（bosai/forecast 等）与 防災情報XML

- **bosai JSON 的地位**
  - bosai 系列 JSON 是气象厅网站页面显示用的数据，**不是正式公开的 API**，没有公开定义书和版本管理。【二手】https://www.issoh.co.jp/tech/details/20071/ 查询 2026-12-04
  - 气象厅的注意事项写明内容可能不经通知变更、迁移、删除，服务可能停止。【事实·摘录】https://www.data.jma.go.jp/developer/ryuui.pdf
- **網站規約**
  - 准用于政府標準利用規約（第2.0版），与 CC BY 4.0 兼容。【事实·摘录】各地方气象台规约页，例如 https://www.data.jma.go.jp/kanazawa/shosai/copyright.html ；本厅：https://www.jma.go.jp/jma/kishou/info/coment.html
  - 要求注明出处，加工时须注明已加工。**禁止以让人误认为是国家制作的方式公开加工后的信息。**
  - 数值数据不受著作权保护。
  - 受气象业务法限制：第17条预报业务许可，第23条警报的限制。
  - 【推断】Agent 如果自己生成「预报」，可能触及第17条；只转述气象厅原文风险较低。
- **防災情報XML**：公开规格的 Atom 推送。每日超过 10GB 会按 IP 封锁。【二手】（官方原文未核实）
- **AI/LLM 明文**：未见。

### 10. 気象業務支援センター（有偿数据）

- 气象厅的即时与非即时数据通过指定的民间气象业务支援中心按**实费**提供；数据种类和费用见中心网站。【事实·摘录】https://www.data.jma.go.jp/suishin/catalogue/center.html 查询 2026-12-04
- 具体费用：【未核实】。

### 11. 日本郵便 郵便番号データ（ken_all）

- 「日本郵便株式会社は著作権を主張しません。自由に配布していただいて結構です。」【事实·摘录】https://www.post.japanpost.jp/zipcode/dl/readme.html 查询 2026-12-04
- 提供全国一括 `utf_ken_all.zip`（约 12 万件），以及每月的新增与废止差分（`utf_add_YYMM` / `utf_del_YYMM`）。【事实·摘录】
- 2023-06 起新增 UTF-8 新格式，Shift_JIS 旧格式仍提供。【事实·摘录】https://www.post.japanpost.jp/zipcode/dl/utf-readme.html
- 更新时间约在月末。【推断，来自页面上的「更新日」显示】

### 12. 郵便番号・デジタルアドレス API（日本郵便）

- **上线时间**：2025-05-26 开始提供，同时支持郵便番号和デジタルアドレス。【事实·摘录】https://www.post.japanpost.jp/notification/pressrelease/2025/00_honsha/0526_02_01.pdf 查询 2026-12-04
- **申请条件**
  - 需注册「ゆうID」→「郵便番号・デジタルアドレス for Biz」账号 → 以**法人或个人事业主身份登记组织信息**。【事实·摘录】https://www.post.japanpost.jp/question/772.html
  - FAQ 里有「個人でも利用できますか」一项，但回答正文未取得。不是个人事业主的纯个人能否使用：【未核实】。
- **ver2.0**：2026-03-19 起在新的 for Biz 上提供，可返回法人和个人事业主的业务信息（地址、电话、法人番号等）。【事实·摘录】https://www.post.japanpost.jp/question/813.html
- **费用**：免费。【事实·摘录+二手】
- **技术细节**：OAuth2 client_credentials，来源 IP 最多登记 10 个。【二手】https://www.issoh.co.jp/tech/details/8063/
- **规约中的二次利用与缓存条款**：【未核实】。

### 13. デジタル庁 アドレス・ベース・レジストリ

- **规约**：有专用利用規約，加工时有表示示例。【事实·摘录】https://www.digital.go.jp/policies/base_registry_address_tos 查询 2026-12-04
  - 地番マスター和地番マスター位置参照的来源是法務省「登記所備付地図データ」，使用时视为同时同意该数据的利用規約。
- **数据公开**：2025-06 公开经自治体确认的町字数据，之后陆续更新。【事实·摘录】https://www.digital.go.jp/policies/base_registry_address
- **相关系统**：住所・所在地情報管理システム共通化计划，2026-04 开始试点开发。【事实·摘录】

### 14. e-Gov 法令 API（v2）

- **发布**：2025-03-19 发布 v2，v1 暂时继续可用。【事实·摘录】https://laws.e-gov.go.jp/file/法令APIバージョン2リリースのお知らせ.pdf 查询 2026-12-04
- **功能**：可检索特定时点的条文，提供 XML（法令標準XML），JSON 为试行暂定规格。规格见 https://laws.e-gov.go.jp/api/2/swagger-ui/ 。【事实·摘录】
- **未核实**：认证（推断不需要）、规约、限流。
- **相关数据集**：デジタル庁以 PDL1.0 试行公开了「日本の法令に関する多肢選択式QAデータセット」。【事实·摘录】https://www.digital.go.jp/news/9d06cea7-4b62-4d27-b036-d39cf65dad73

### 15. e-Gov 電子申請 API

- **性质**：RESTful（XML）。API 利用ソフトウェア直接连接 e-Gov 电子申请系统。利用者 ID 登记时要做 XML 签名验证。【事实·摘录】https://developer.e-gov.go.jp/sites/default/files/filebrowser/e-gov/doc/specification/specification/API-gaiyo.pdf 查询 2026-12-04
- **规约主体**：規約把「API 利用者」定义为设计、开发、提供使用该 API 的软件的人。【事实·摘录】https://developer.e-gov.go.jp/sites/default/files/filebrowser/e-gov/doc/terms-of-API.pdf
- **检证环境**：不需要另外申请，但需要 Basic 认证。【事实·摘录】FAQ PDF
- **未核实**：「软件开发者认证」或软件 ID 的审核流程。

### 16. 国立国会図書館サーチ API

- **接口**：SRU / OpenSearch / OpenURL / OAI-PMH。有利用申请表（营利与非营利二选一，一般企业即使做免费服务也要选「营利」）。【事实·摘录】
  - https://ndlsearch.ndl.go.jp/help/api
  - https://form2.ndl.go.jp/form/pub/ndl07/api
  - 查询 2026-12-04
  - 申请表是否所有人都要填：【未核实】。
- **数据条件**：NDL 书志数据营利与非营利都可免费使用；外部机构的数据依各提供方条件（有的是 CC BY-NC）。【事实·摘录】https://ndlsearch.ndl.go.jp/help/api/provider
- **改版与终止**：2024-01-05 改版（API 有变更）；有书影 API 终止预告（日期 2026-03-31 附近）。【事实·摘录】https://ndlsearch.ndl.go.jp/news/renkei_20240105

### 17. 特許庁 特許情報取得 API（试行提供）

- **注册**：需利用者注册，用电子邮件把申请书发给総務課 情報技術統括室。利用者可以是法人或个人（規約第2条）。【事实·摘录】
  - https://www.jpo.go.jp/system/laws/sesaku/data/api-provision.html
  - https://www.jpo.go.jp/system/laws/sesaku/data/document/api-provision/api_terms_of_use.pdf
  - 查询 2026-12-04
- **限流**：为稳定运行设有访问上限。例如特許経過情報每日 400 次，分割出願情報 30 次（表格对应的版本未确认）。【事实·摘录】手引 v2.0（2025-05-01）：https://www.jpo.go.jp/system/laws/sesaku/data/document/api-provision/api_handbook_v2.0.pdf
- **J-PlatPat**：规约禁止爬取（【推断】，按惯例，未核实）。

### 18. 特許情報標準データ（一括ダウンロード）

- 特許庁和 INPIT 通过下载服务提供，需要注册（填写地址）。专利等数据每日更新。利用指南 v1.0 发布于 2025-06-02。【事实·摘录】https://www.jpo.go.jp/system/laws/sesaku/data/download.html 查询 2026-12-04
- 是否免费：【未核实】。

### 19. 日本銀行 時系列統計データ API

- 2026-02-18 开始提供，可获取 JSON/CSV。用法见「API利用マニュアル」，适当使用的注意事项见「APIサービスの利用に関するお知らせ」（PDF）。【事实·摘录】https://www.boj.or.jp/en/statistics/outline/notice_2026/not260218a.htm 查询 2026-12-04
- 每次查询超过 1,250 个系列会报错。【二手·CRAN bojapi】
- **未核实**：认证、出处表示、限流的正式条款。

### 20. RESAS API

- 2024-10-31 停止新建账号；**2025-03-24 终止全部服务**，账号自动删除。【事实·摘录】https://opendata.resas-portal.go.jp/docs/api/v1/index.html 查询 2026-12-04
- RESAS 网站本身仍在（2025 年仍有数据更新 PDF）。【事实·摘录】

### 21. 国土地理院 標高API／ジオコーダ／地理院タイル

- **规约**：网站内容除特别说明外适用 **PDL1.0**。须注明出处；加工时须注明已加工；**禁止伪装成国土地理院制作**。【事实·摘录】https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html 查询 2026-12-04
- **地理院タイル**：实时显示时只需注明出处（「国土地理院」或「地理院タイル」+ 指向列表页的链接），不需申请。【事实·摘录】
- **測量成果**：部分基本测量成果按测量法需要承认申请。【事实·摘录】https://www.gsi.go.jp/LAW/2930-index.html
- **未核实**：标高 API 与ジオコーダ（msearch.gsi.go.jp）的正式地位和限流。【推断】ジオコーダ是地理院地图内部使用的接口，没有正式 SLA。

### 22. 官報（2025 年电子化）

- 《官報の発行に関する法律》2025-04-01 施行。官报以登载于内閣府「官報発行サイト」视为发行，**电子数据为正本**，附有电子签名和时间戳。【事实·摘录】https://www.cao.go.jp/others/soumu/kanpo/about/kanpo_about.html 查询 2026-12-04
- 发行后原则上 90 天内可免费阅览、下载全文；之后除需考虑隐私的部分文章外仍可利用。检索服务收费。【事实·摘录】
- 官报发行网站：https://www.kanpo.go.jp/
- **未核实**：利用規約条文、API 有无、检索服务费用。
- 【推断】破产、继承相关公告涉及个人信息，若做二次数据库，有隐私和法律风险。

### 23. 政府 CKAN data.go.jp

- 有 CKAN API，可获取组织、组、数据集、资源、标签的元数据。【事实·摘录】https://api-catalog.e-gov.go.jp/info/en/apicatalog/view/41 查询 2026-12-04
- デジタル庁 2024-07-05 推出「公共データ利用規約（第1.0版）PDL1.0」，作为政府標準利用規約2.0的后继，推荐新数据使用。允许商用、翻案，须注明出处。【事实·摘录】https://www.digital.go.jp/resources/open_data/public_data_license_v1.0
- **AI 相关**：デジタル庁在新闻中表示期待通过 PDL 推动「AIモデルの開発」等二次利用。PDL 本身没有关于 AI 学习的专门条款。【事实·摘录】https://www.digital.go.jp/news/9d06cea7-4b62-4d27-b036-d39cf65dad73

### 24. マイナポータル API／自己情報取得 API

- 2026-03：利用マイナポータル API 的民间服务有 267 个事业（2023-03 为 110）。【事实·摘录】https://www.digital.go.jp/assets/contents/node/basic_page/field_ref_resources/33a0798a-be04-4ec5-b50a-f2a784755a05/d1b8ed67/20251212_policies_mynumber_private-business_infomation_03.pdf 等 查询 2026-12-04
- 流程（以子育て支援レジストリ API 为例）：利用申请 → 接续确认环境试验申请 → 审核承认 → 正式环境接续申请。【事实·摘录】
- 【推断】实际以法人和民间事业者为对象，个人开发者门槛高。审核时长与条件：【未核实】。

### 25. J-SHIS Web API（防災科研）

- 提供 250m 网格地震动预测、地震活动模型、表层地基等，GET 请求，返回 GML/GeoJSON/XML/JSON。2012-04 公开。【事实·摘录】https://www.j-shis.bosai.go.jp/en/api-list 查询 2026-12-04
- 规约与商用条件：【未核实】。

### 26. ハザードマップポータル（重ねるハザードマップ）

- 由国交省运营，有开放数据瓦片，国土地理院统一过图例。【事实·摘录】https://www.gsi.go.jp/bousaichiri/bousaichiri41126.html 查询 2026-12-04
- 瓦片利用规约：【未核实】。

---

## 3. 补充：对 Agent 工具有用的政府 API

1. **jGrants 补助金 API**（デジタル庁）
   - 有补助金列表和详情 API 的官方文档。【事实·摘录】https://developers.digital.go.jp/documents/jgrants/api/ 查询 2026-12-04
   - 公开 API `https://api.jgrants-portal.go.jp/exp/v1/public` 不需要 key。【二手·第三方 MCP 实现】
   - API 规约存在（东京都资料提及），内容【未核实】。
   - 已有第三方 jGrants MCP 服务器（lobehub 收录）。【二手】说明这个领域已经有竞争。
2. **適格請求書発行事業者公表システム Web-API**（国税庁）：需要アプリケーションID，规约 2026-09-21 改正。【事实·摘录】https://www.invoice-kohyo.nta.go.jp/files/web-api-shinkyu_20260921.pdf
3. **国会会議録検索システム 検索用API**（NDL）
   - 有学术研究用例。官方页 https://kokkai.ndl.go.jp/api.html 未取得。
   - 有学术机构为再分发取得了 NDL 许可。【事实·摘录】https://repository.ninjal.ac.jp/record/3538/files/papers2211.pdf
   - 【推断】批量再分发需要许可。
4. **気象庁 防災情報XML**：比 bosai JSON 更正式的渠道，见第 9 项。
5. **e-Gov API カタログ**（https://api-catalog.e-gov.go.jp/ ）：政府 API 的集中目录，适合做 API 发现。【事实·摘录】

---

## 4. 横向结论（推断为主）

- **许可趋势**：政府网站正在从「政府標準利用規約2.0」迁到「PDL1.0」（2024-07），两者都允许商用和加工，要求注明出处、注明已加工，并**禁止让人误认为是国家制作**。做 Agent 输出时，要在 UI 或回答里同时附出处和「加工」声明。【事实·摘录+推断】
- **AI/LLM 明文**：在查到的规约里，**没有一份含 AI/LLM 专门条款**。只有デジタル庁新闻正面提到「AIモデルの開発」。【事实·摘录】
- **需要 key 的**：e-Stat、法人番号、gBizINFO、EDINET、不動産情報ライブラリ、ODPT、郵便番号・DA、特許庁 API、適格請求書。
  - 其中郵便番号・DA 需要以法人或个人事业主身份注册组织；マイナポータル API 需要正式审核，门槛最高。
- **高风险依赖**
  - bosai JSON：非正式，随时可能变。
  - 地理院ジオコーダ：地位不明。
  - RESAS：已终止。
  - EDINET：禁止爬取。
  - 气象业务法第17条：自己生成预报需要许可。

（全文查询日 2026-12-04；除 e-Stat 規約外均为「仅搜索摘录」，正式使用前请打开原文复核。）
