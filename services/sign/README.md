# Alpha Sign（电子签服务）

Attention Alpha 对外销售的电子签 SaaS。按件付费、接入客户已有的工具、签署页支持日本語／English／中文。
源自我们自己写的樱木签名（SignFlow），这里是独立产品；REAGENT 那份由 REAGENT 自己维护，两边互不影响。

| 环境 | Worker | 网址 |
|---|---|---|
| 预览 | `alpha-sign-preview` | https://preview-sign.attention-alpha.com （noindex，测试台开） |
| 正式 | `alpha-sign`（由总控部署，步骤见下方「正式部署」） | https://sign.attention-alpha.com （测试台关、PDF 签名关） |

网站部分：`/ja`、`/en`、`/zh` 产品页（`/` 按浏览器语言跳转），`/{lang}/privacy`、`/{lang}/terms`（日文为正本），
申请表单 `POST /api/apply`（存 D1 `applications`；隐藏栏＋签名时间戳＋按 IP 限流；人工审核后用 `/admin/tenants` 发密钥）。
页面文案在 `src/site/i18n.ts`、`src/site/legal.ts`；改了文案要 `npm run fonts` 重新生成字体子集。

## 管什么、不管什么

管：合同、多份 PDF 与附件、签署人、签名框、签署链接、签署页、邮件、签署记录、成品 PDF、事件。

不管（由调用方负责）：
- 谁能看、谁能操作（PERM-CONTRACT-01）。调用方判断完，再用租户密钥调接口，并用 `X-Actor-Id`、`X-Actor-Name` 告诉本服务是谁操作的。
- 写案件履历（CONTRACT-07）。本服务只发事件，不知道案件是什么，只原样带回 `externalRef`。
- 系统外签署登记（CONTRACT-09）。

自己的 Worker、D1、R2 桶、Durable Object、lockfile，和仓库里其他产品没有代码引用。状态、角色、语言枚举只在 `data/enums.json`。

## 本机试用

```sh
cd services/sign
npm ci --ignore-scripts
npm run dev     # 终端 1：http://localhost:8799
npm run demo    # 终端 2：开一个测试公司，打印测试台网址
```

不需要 Cloudflare 账号。测试台里：新建 → 上传 PDF（可多份、可加附件）→ 加参与人 → 放签名框 → 发起 → 打开签署页签名 → 下载成品。本机不会真的发邮件，测试台右下角显示会发出的内容。

```sh
npm run check   # 类型检查
npm test        # 测试（按规则编号分组）
npm run coverage  # 覆盖率；低于 vitest.config.ts 里的门槛会失败
BASE=http://localhost:8799 ADMIN_TOKEN=… npm run smoke  # 对跑起来的服务走真实流程
```

## 接口

调用方：`Authorization: Bearer sfk_…`（租户密钥，只放在后端）。写操作必须带 `X-Actor-Id` 和 `X-Actor-Name`（URL 编码）。

| 方法与路径 | 用途 |
|---|---|
| `POST /v1/contracts` | 建草稿：`title`、`metadata`（自定义键值对，例如 `amount`、`counterparty`、`contractDate`；最多 30 个键）、`externalRef`。旧的 `property` 等字段已迁移进 `metadata` |
| `GET /v1/contracts?status=&limit=&before=` | 列表 |
| `GET`／`PATCH`／`DELETE /v1/contracts/:id` | 查；改填写项；删（后两个仅草稿） |
| `POST …/documents?name=&kind=sign\|attachment` | 上传 PDF（请求体就是文件，`application/pdf`） |
| `DELETE …/documents/:doc` | 移除（仅草稿） |
| `PUT …/recipients` | 整体替换参与人：`role` 为 `signer`／`viewer`；`locale` 为 `ja`／`en`／`zh`（签署页和邮件的语言，空＝按浏览器；设了的链接带 `?lang=`） |
| `PUT …/fields` | 整体替换签名框：坐标是看到的页面上的 0..1 比例，左上为原点 |
| `POST …/send` | 发起：`{"delivery":"link"}`（默认，不发邮件）或 `"email"`；`"passcode":false` 关闭口令（默认开）。返回的 `passcodes` **只给这一次** |
| `GET …/links` | 取各人的链接 |
| `POST …/recipients/:rid/link` | 重新生成，旧链接立即失效；`delivery` 同上 |
| `POST …/recipients/:rid/passcode` | 重新给口令，旧口令和旧的通过状态作废；缔结后也能用 |
| `POST …/cancel` | 取消，必须带 `reason` |
| `GET …/documents/:doc/source.pdf`、`final.pdf` | 原文件、成品 |
| `GET …/audit`、`audit.html` | 签署记录（含哈希链校验结果）、可打印版 |
| `GET /v1/events?after=` | 补拉事件 |
| `GET /v1/usage?month=YYYY-MM` | 本租户的用量（每次发起记 1 件，含多份文件也是 1 件） |

错误统一是 `{"error":{"code","detail"}}`。没有权限和不存在都是 404 `not_found`。

管理（部署方用，`Authorization: Bearer <ADMIN_TOKEN>`）：`POST /admin/tenants`（返回一次性的 `apiKey` 和 `webhookSecret`）、`PATCH /admin/tenants/:id`（改名、停用、webhook 地址）、`POST …/keys`、`DELETE …/keys/:keyId`；`GET /admin/applications`、`PATCH /admin/applications/:id`（试用申请）；`GET /admin/usage?month=&tenant=`（按件计量，给以后 Stripe 按件收费用）。

**Webhook**：`POST` 到租户登记的 https 地址，只含编号和状态（无姓名、邮箱、IP）。头 `X-Alpha-Sign-Signature: t=<秒>,v1=<hex>`，其中 `v1 = HMAC-SHA256(webhookSecret, "<t>.<原始请求体>")`。至少投递一次，请按事件 `id` 去重；失败重试 10 次，之后仍可补拉。

## 隔离与安全

- 一个租户一个 Durable Object（自带 SQLite）。接口里没有「换租户」的参数，只由密钥决定。
- 链接的 token 在网址 `#` 后面，不会进服务器日志和 Referer。token 不入库，由 `MASTER_KEY` 和每条链接的随机数推出。
- 上传检查：大小上限（默认 10 MB，一份合同最多 10 份文件）、拒绝加密、含脚本或附件、已带电子签名的 PDF。
- 发起时封存原文件并记 SHA-256，给人看和签名前都核对。
- 状态、锁定、记录不可改由数据库触发器再兜底一层。
- 签署记录逐条带前一条的哈希。它能查出记录被单条改动，但**不能**防住能整体重算的人（没有外部时间戳）。
- 邮件是固定文案，没有自由正文。`accepted` 只表示发信服务受理，不表示送达。

- 口令（CONTRACT-11）：打开链接先输 8 位一次性口令，通过前接口不返回任何内容。口令由担当用邮箱以外的方式告知；用过即失效，未用 72 小时失效，错 5 次锁定，通过后同一浏览器 24 小时有效（HttpOnly cookie）。库里只存混入 `MASTER_KEY` 的哈希。调用方不要把 `passcodes` 记进日志或发进邮件。

还没做的：短信验证、链接有效期、独立备份；PDF 电子签名与时间戳正在做（见 `docs/pades-report.md`）。**正式给客户用之前要补**。

## 测试

| 在哪 | 测什么 |
|---|---|
| `test/signflow.test.ts` | 按 CONTRACT 编号逐条：正常流程与反例 |
| `test/failures.test.ts` | webhook 与发信的失败重试、并发、旋转页签名位置、数据库升级、限流、接口边界 |
| `test/pages.test.ts`、`test/dom/` | 签署页和测试台的真实脚本（只把 pdf.js 换成替身） |
| `test/smoke.mjs` | 对跑起来的服务走真实流程，含两家公司隔离和 9 MB 文件 |

没有自动测试的：真机、真实发信、Adobe 里的显示、长时间运行和多租户压力。

## 部署（Cloudflare）

环境变量（代理注入 token，值随便填）：`CLOUDFLARE_ACCOUNT_ID=… CLOUDFLARE_API_TOKEN=proxy-injected NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt`。

```sh
npm run deploy:preview                 # D1 迁移 + 部署预览
node scripts/static.mjs --upload preview  # 只在 pdf.js 版本变了时：把标准字体放进 R2 的 static/
```

- 静态文件**打包进 Worker**（`scripts/static.mjs` 生成 `src/static.gen.ts`），不用 Workers Assets：部署环境的代理会替换资产上传的令牌，一律 401。
- 账户现在是 **Workers 免费计划**：Worker 压缩后 ≤ 3 MB（所以 pdf.js 标准字体放 R2），不能设 `cpu_ms`，每次请求 CPU 约 10 ms。小 PDF 能签完，大 PDF 生成成品可能超时。**正式上线前要升级 Workers 付费计划**（$5／月），再加回 `"limits": { "cpu_ms": 30000 }`。
- 密钥用 `wrangler secret put … --env preview` 随机生成：`MASTER_KEY`、`ADMIN_TOKEN`（各 ≥ 32 字符）。`MASTER_KEY` 换掉会让所有链接、口令和 webhook 签名失效。不写进代码和聊天。
- 发邮件：`MAIL_MODE=cloudflare`、`MAIL_FROM=<已验证域名的地址>`；不设就是 `off`，指定发邮件会报错，不会假装发出。
- `GET /health/ready` 返回 200 才算就绪。测试台只在本地和预览打开。

## 正式部署（sign.attention-alpha.com）

`wrangler.jsonc` 的 `env.production` 已写好：Worker `alpha-sign`、自定义域名 `sign.attention-alpha.com`、`CONSOLE_ENABLED=false`、`PDF_SIGNING=off`（没有正式证书前不签名，产品页也不宣称合规）、`MAIL_MODE=off`（签署邀请暂不发邮件，只生成链接；试用申请的通知用 `NOTIFY` 绑定发到 kunjob1024@gmail.com）。在 `services/sign` 下执行：

```sh
export CLOUDFLARE_ACCOUNT_ID=49269bb120d4265b6c98d2de76246d55 CLOUDFLARE_API_TOKEN=proxy-injected NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt
npm ci --ignore-scripts && npm test            # 先确认全部通过

# 1) 资源（只需第一次）
npx wrangler d1 create alpha-sign-directory     # 把输出的 database_id 填进 wrangler.jsonc 的 env.production（替换全 0 的占位），提交
npx wrangler r2 bucket create alpha-sign-files
# Durable Object（TenantSigning，SQLite）随第一次 deploy 按 migrations 的 v1 自动创建，不用另建。

# 2) 数据库表 + 部署（Worker 不存在时 deploy 会先建好；pdf.js 静态文件由 build.command 自动生成）
npm run deploy:production                       # = d1 migrations apply --remote --env production && wrangler deploy --env production

# 3) 密钥：随机生成，直接管道进 wrangler，不打印、不进代码和聊天。另存一份到部署者自己的密码管理器
for k in MASTER_KEY ADMIN_TOKEN; do openssl rand -base64 36 | tr '+/' '-_' | tr -d '=\n' | npx wrangler secret put $k --env production; done
#   ADMIN_TOKEN 需要自己用时：先生成到只有自己可读的文件（umask 077），再 `npx wrangler secret put ADMIN_TOKEN --env production < 文件`。
#   MASTER_KEY 一旦换掉，所有签署链接、口令、webhook 签名都会失效——不要轮换（以后加密钥版本号再支持轮换）。

# 4) pdf.js 标准字体放进 R2（免费计划的体积限制；只需第一次，pdf.js 升级时再做）
node scripts/static.mjs --upload production

# 5) R2 保留锁：成品和封存的原件不可删改（CONTRACT-06）。保留年限由用户决定，建议 7 年（电子帐簿保存法的保存期）
npx wrangler r2 bucket lock add alpha-sign-files sealed-7y sealed/ --retention-days 2557
```

**验证项**（全部通过才算上线完成）：

| 检查 | 期望 |
|---|---|
| `curl -s https://sign.attention-alpha.com/health/ready` | `{"ready":true,…}`（directory、masterKey、adminToken、publicOrigin 都是 true） |
| `/` | 302 到 `/ja`（按浏览器语言）；`/ja`、`/en`、`/zh` 200，**响应头没有 noindex**，`/robots.txt` 是 Allow |
| `/ja/privacy`、`/ja/terms` 等 | 200 |
| `/console/` | **404**（正式环境测试台关闭） |
| `/sign/` | 200，带 `X-Robots-Tag: noindex` |
| `/vendor/pdfjs/standard_fonts/FoxitDingbats.pfb` | 200（第 4 步做过） |
| 在 `/ja#apply` 真实提交一次试用申请 | 跳到感谢页；kunjob1024@gmail.com 收到「[Alpha Sign] 試用申請: …」（正式没有 [preview] 前缀）；`GET /admin/applications` 里 `mailOk: 1`。之后把这条标成 `rejected` 备注「上线验证」 |
| 开一个测试租户走一遍（`POST /admin/tenants` → 建合同、上传小 PDF、发起、签署、下载 final.pdf） | 能缔结；`GET /admin/usage` 里记了 1 件。验证完用 `PATCH /admin/tenants/:id {"status":"suspended"}` 停用 |

上线后主页入口由主页 session 加（链接到 `https://sign.attention-alpha.com/{ja|en|zh}`）。

