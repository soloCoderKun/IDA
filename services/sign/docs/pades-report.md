# Alpha Sign：PDF 电子签名（PAdES）与时间戳 —— 调研与预览实现报告

2026-11-29 · Alpha Sign 电子签开发 session · 给总控与用户

## 结论（先看这里）

1. **技术上已经做通**：在 Cloudflare Workers 里用 pkijs + WebCrypto 生成 CMS SignedData，给成品 PDF 加 **PAdES B-T**（事業者署名型签名 + RFC 3161 时间戳）。预览环境已开启（自签测试证书 + 免费测试 TSA FreeTSA），从预览站下载的成品经 pyHanko 验证：签名有效、时间戳有效、覆盖整份文件；改 1 个字节即判无效。
2. **正式上线要买两样东西**：
   - **文档签名证书（AATL）**：让 Adobe Reader 直接显示「签名有效」。注意 AATL 证书的私钥必须放在硬件里（USB 令牌或 HSM），**不能放进 Worker**，所以要用「云端签名服务（远程 HSM，API 调用）」。
   - **认定时间戳（総務大臣認定の時刻認証業務）**：电子帐簿保存法认可的时间戳只能来自认定事业者。
3. **每件成本粗估**：时间戳 ≈ ¥8–10／件（量少时被月费摊高），签名服务要询价（参考：海外旧价表在 £0.03–0.7／次之间，量越大越便宜）。在 ¥150–200／件的售价里放得下，但小量阶段的固定月费（时间戳 ¥8,000／月起、签名证书 ¥7,000／月左右起）是主要成本。
4. **页面上目前仍不宣称合规**。产品页写的是「PDF への電子署名（PAdES）とタイムスタンプは、現在開発中です」，等买了正式证书和认定时间戳、并完成验证后再改。

> **追记（同日）**：按技术顾问的建议，又加了**文档时间戳（DocTimeStamp，`/SubFilter /ETSI.RFC3161`）**模式：`PDF_SIGNING=doc-timestamp`，只需 `TSA_URL`，**不需要我们保管任何签名私钥**。用测试 TSA 签出的文件经 pyHanko 验证：intact、valid、覆盖整份文件。正式环境的最小合格方案＝这个模式＋认定 TSA＋现有签署记录；PAdES（远程签名＋AATL）作为第二步。下一步计划见 `docs/next-plan.md`。

## 1. 预览环境里已经做了什么

| 项目 | 实现 |
|---|---|
| 签名格式 | PDF 签名域（不可见），`/SubFilter /ETSI.CAdES.detached`，ByteRange 覆盖除签名值外的全部字节，整份重新保存（不是增量） |
| CMS | SignedData（detached），SHA-256 / RSA PKCS#1 v1.5；signedAttrs：contentType、messageDigest、**signingCertificateV2**（PAdES 要求，绑定证书）；不放 signing-time（PAdES 规定以 /M 和时间戳为准） |
| 时间戳 | 对签名值求 SHA-256 → RFC 3161 请求（带 nonce、certReq）→ 核对印记和 nonce → 放进 unsigned attribute `signatureTimeStampToken` → **PAdES B-T** |
| 失败处理 | 开了时间戳却拿不到（TSA 宕机、回错）：不缔结、不出成品，alarm 30 秒后重试；签名本身不受影响。签署记录 `contract.concluded` 里记下每份成品的签名级别、时间戳时刻、证书指纹 |
| 私钥在哪签 | 抽象成 `DocumentSigner` 接口（`src/pades.ts`）。现在的实现是 Worker secret 里的 PKCS#8 密钥；**换成远程 HSM 签名服务只需另写一个实现**，其余不变 |
| 开关 | `PDF_SIGNING=off|doc-timestamp|local`、`TSA_URL`，密钥 `SIGNING_KEY`、`SIGNING_CERT`（secret）。预览：开（自签证书 + FreeTSA）；正式：先关 |

**验证结果**

| 文件 | 工具 | 结果 |
|---|---|---|
| 预览站真实签完的成品（FreeTSA 时间戳） | pyHanko 0.38.2 | VALID：签名 cryptographically sound；timestamp token sound；covers the entire file |
| 同上 | poppler `pdfsig` | Signature is Valid；Total document signed（证书显示 unknown，因为是自签） |
| 改了 1 个字节 | pyHanko / pdfsig | INVALID / Digest Mismatch |
| 签名后又追加一页（增量更新） | pyHanko | 判为 INVALID：签名不再覆盖整份文件 |
| 单元测试 `test/pades.test.ts` | vitest | 签名可验、覆盖整份、带时间戳属性；TSA 宕机不缔结、恢复后补上；TSA 回的印记不对就拒收；默认关闭时成品不带签名 |

**Adobe Reader**：沙箱里没有 Adobe，需要用户打开 `reports/alpha-sign/sample-signed.pdf` 确认：签名面板应显示「Alpha Sign」的签名、「文書は署名以降変更されていません」，但证书显示「有効性不明」（自签、FreeTSA 不在 Adobe 信任列表里）——这正是正式要买 AATL 证书的原因。`sample-tampered.pdf` 应显示签名无效。

CPU：小 PDF 签名＋取时间戳在免费计划上能跑完（整次缔结请求约 0.7 秒，多数是等 TSA）。大 PDF 仍建议先升级 Workers 付费计划。

## 2. 正式上线需要购买什么

### 2.1 文档签名证书（让 Adobe 显示「有效」）

| 选项 | 内容 | 费用（税抜） | 适合 |
|---|---|---|---|
| GMO グローバルサイン 文書署名用証明書（AATL） | 组织名义的证书，**存放在 USB 令牌里**，签名次数不限 | 1 年 ¥84,000、2 年 ¥142,800、3 年 ¥189,000；**2027-01-12 起涨价**为 1 年 ¥105,000、3 年 ¥237,000 | 人在电脑前签。**Worker 用不了**（令牌插不到云端） |
| GMO「DSS byGMO」 | 私钥由 GMO 的专用加密硬件保管，REST API 调用签名 | 要询价 | **我们的场景**（服务器自动签） |
| GlobalSign Digital Signing Service（海外） | 同上，AATL、云端 HSM、按次计费 | 要询价。参考：2024 年英国政府采购目录价，5,000 次档约 £0.64／次，500 万次档约 £0.03／次 | 同上，英文合同 |
| 自己的云 HSM + 向 CA 申请证书 | 例如 Google Cloud HSM／AWS CloudHSM，再让 CA 用硬件证明签发 AATL 证书 | HSM 本身便宜（Cloud KMS HSM 按密钥和次数计费）到很贵（CloudHSM 按小时）；**CA 是否接受要逐家确认** | 量大以后再考虑 |

建议：先向 GMO 询 **DSS byGMO** 的价格（国内、日文、和认定时间戳同一家可打包），同时问 GlobalSign DSS 作比较。代码只需加一个调用其 API 的 `DocumentSigner`。

### 2.2 认定时间戳（电子帐簿保存法用）

截至 2026 年总务省公布的**认定时刻认证业务**（令和 3 年总务省告示第 146 号）包括：アマノタイムスタンプサービス3161（アマノ）、セイコータイムスタンプサービス（セイコーソリューションズ）、DiaStamp（三菱電機デジタルイノベーション）、認定タイムスタンプ byGMO（GMOグローバルサイン）、iScign（サイエンスパーク）、ウイングアークタイムスタンプサービス（ウイングアーク1st）。全部支持 RFC 3161。

| 服务 | 公开价格（税抜） |
|---|---|
| アマノ 3161（从量） | 开户 ¥6,000；月额 ¥8,000（含 1,000 次）；超出 ¥8／次，量大另有折扣 |
| セイコー | 未公开，要询价 |
| GMO 認定タイムスタンプ | 未公开；若和 DSS 一起买可能打包 |
| 行业一般 | 从量约 ¥10／次 |

**每件成本**（每份要签的文件取 1 次时间戳；1 件可以有多份文件）：

| 月签署量 | 时间戳（アマノ价） | 每件 |
|---|---|---|
| 100 件 | ¥8,000 | ≈ ¥80 |
| 1,000 件 | ¥8,000 | ≈ ¥8 |
| 3,000 件 | ¥24,000 | ≈ ¥8 |

签名服务每件成本要等询价；按海外旧价的中低档估 ¥10–100／件。**月量少时固定费是主要负担**：时间戳 ¥8,000／月 + 签名服务月费（未知），加上 Workers 付费计划 $5／月。前期可以考虑：免费层和按件客户先只给「本服务签名＋认定时间戳」，量起来后再谈批量价。

## 3. 与日本法律的关系（不构成法律意见；对外宣称前请专业人士确认）

### 3.1 电子签名法

- **第 2 条（什么是电子签名）**：2020 年 7 月总务省·法务省·经产省的 Q&A 认为，由服务提供者用自己的密钥按用户指示签名（事業者署名型／立会人型）的方式，只要技术和机能上能看出是「按用户的意思」、提供者的意思不介入，也可以算作第 2 条的电子签名。Alpha Sign 的签名是在**所有签署人各自通过链接（＋口令）签完之后**，由本服务签在成品上，记录里有每个人的同意文字、时间、IP——属于这一类。
- **第 3 条（推定文书真实成立）**：2020 年 9 月的 Q&A（2024 年 1 月改定）认为，事業者署名型要享受推定，还需要「固有性」——即该签名只有本人才能做出，通常要有足够强的身份确认（例如两步验证）。我们现在的「链接 + 另行告知的 8 位口令」**是否足够，需要个别评估**，现阶段不能宣称适用第 3 条推定。
- PAdES 签名在这里的作用是**证明成品在签完后没被改过、是由 Alpha Sign 出具的**；它不是签署人本人的电子证书签名（当事者型），对外说明时要区分清楚。

### 3.2 电子帐簿保存法（电子取引数据的保存）

客户用 Alpha Sign 签的合同属于「电子取引」，客户有义务按规定保存，要满足：

- **真实性**（四选一）：①收到已附时间戳的数据；②收到后及时附时间戳；③用「订正删除留痕或不能订正删除」的系统；④备好防止订正删除的事务处理规程。→ 如果成品在发出时就带**认定时间戳**，客户可以按①处理；我们的「封存 + 哈希链 + R2 保留锁」也可能满足③，但需要写清系统说明。**FreeTSA 等非认定时间戳不算。**
- **可视性**：要能按「取引年月日・金额・取引先」检索（小规模事业者有放宽：基准期间销售额 5,000 万日元以下、能按税务调查要求提供下载的，可不要求检索功能）。→ 这次把不动产专用字段改成了通用 `metadata`。建议把 `contractDate`、`amount`、`counterparty` 定为**标准键**，再加按这三项检索和导出的接口，作为下一步。

### 3.3 现阶段页面上能说什么、不能说什么

- 能说（已实现的事实）：签署记录哈希链、文件哈希核对、口令、按公司隔离等（产品页已写）。
- 不能说（未完成）：「電子署名法に準拠」「電子帳簿保存法対応」「認定タイムスタンプ付き」「Adobe で有効と表示」——等买了正式证书和认定时间戳、并验证完以后再写。

## 4. 下一步（需要用户决定的标 ★）

1. ★ 是否向 GMO（DSS byGMO + 認定タイムスタンプ）和アマノ询价；用谁的名义申请（运营者是个人，组织证书需要法人或屋号，需确认 CA 条件）。
2. ★ 升级 Workers 付费计划（$5／月），否则大 PDF 生成和签名会超出免费计划的 CPU 上限。
3. 拿到 API 后：实现远程签名的 `DocumentSigner`，在预览验证 Adobe 显示「有效」。
4. 电帐法：`metadata` 标准键 + 检索／导出接口；写「系统概要说明」给客户用。
5. 以后可考虑 B-LT（把证书链和吊销信息嵌进 PDF，便于长期验证）。

## 参考来源

- GMO グローバルサイン：[文書署名用証明書（AATL）](https://jp.globalsign.com/documentsigning/aatl/)、[サービス別仕様比較（DSS byGMO は要問合せ、鍵は専用ハードウェアで管理）](https://jp.globalsign.com/documentsigning/about/functions.html)、[価格改定のお知らせ（2027-01-12〜）](https://info-globalsign.com/news/20260930-2)
- GlobalSign DSS 价格参考（英国 G-Cloud 14，2024）：[Digital and Qualified Signatures, eSeals and Time stamping Services Pricing](https://assets.applytosupply.digitalmarketplace.service.gov.uk/g-cloud-14/documents/716184/734061757341158-pricing-document-2024-05-07-1050.pdf)
- アマノ：[料金体系](https://www.e-timing.ne.jp/price/)、[総務大臣認定 初の取得（2023-02）](https://kyodonewsprwire.jp/release/202302142932)
- 総務省：[認定時刻認証業務の一覧](https://www.soumu.go.jp/main_sosiki/joho_tsusin/top/ninshou-law/timestamp.html)、[認定の報道資料（GMO 2024-03）](https://www.soumu.go.jp/menu_news/s-news/01cyber01_02000001_00196.html)、[認定の報道資料（2025-08）](https://www.soumu.go.jp/menu_news/s-news/01cyber01_02000001_00245.html)
- 電子署名法 Q&A：[法務省 電子署名法の概要と Q&A](https://www.moj.go.jp/MINJI/denshishomeihou.html)、[第3条 Q&A（総務省）](https://www.soumu.go.jp/main_content/000711467.pdf)
- 電子帳簿保存法：[国税庁 一問一答（電子取引関係）問 9](https://www.nta.go.jp/law/joho-zeikaishaku/sonota/jirei/07denshi/02.htm)
