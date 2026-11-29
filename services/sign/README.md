# 电子签服务（SignFlow）

独立部署的签署服务。规则见 `openspec/specs/contract-signing/spec.md`（CONTRACT-01–08、10、11），进度、缺口和安全清单见 Issue #59。

## 管什么、不管什么

管：合同、多份 PDF 与附件、签署人、签名框、签署链接、签署页、邮件、签署记录、成品 PDF、事件。

不管（由调用方负责）：
- 谁能看、谁能操作（PERM-CONTRACT-01）。调用方判断完，再用租户密钥调接口，并用 `X-Actor-Id`、`X-Actor-Name` 告诉本服务是谁操作的。
- 写案件履历（CONTRACT-07）。本服务只发事件，不知道案件是什么，只原样带回 `externalRef`。
- 系统外签署登记（CONTRACT-09）。

和平台的代码没有任何引用关系：自己的 Worker、D1、R2 桶、Durable Object、lockfile。对仓库只读一个文件：`openspec/data/enums.json`（状态与角色枚举）。

## 本机试用

```sh
cd apps/signflow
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
| `POST /v1/contracts` | 建草稿：`title`、`property`、`amount`、`contractDate`、`specialTerms`、`externalRef` |
| `GET /v1/contracts?status=&limit=&before=` | 列表 |
| `GET`／`PATCH`／`DELETE /v1/contracts/:id` | 查；改填写项；删（后两个仅草稿） |
| `POST …/documents?name=&kind=sign\|attachment` | 上传 PDF（请求体就是文件，`application/pdf`） |
| `DELETE …/documents/:doc` | 移除（仅草稿） |
| `PUT …/recipients` | 整体替换参与人：`role` 为 `signer`／`viewer` |
| `PUT …/fields` | 整体替换签名框：坐标是看到的页面上的 0..1 比例，左上为原点 |
| `POST …/send` | 发起：`{"delivery":"link"}`（默认，不发邮件）或 `"email"`；`"passcode":false` 关闭口令（默认开）。返回的 `passcodes` **只给这一次** |
| `GET …/links` | 取各人的链接 |
| `POST …/recipients/:rid/link` | 重新生成，旧链接立即失效；`delivery` 同上 |
| `POST …/recipients/:rid/passcode` | 重新给口令，旧口令和旧的通过状态作废；缔结后也能用 |
| `POST …/cancel` | 取消，必须带 `reason` |
| `GET …/documents/:doc/source.pdf`、`final.pdf` | 原文件、成品 |
| `GET …/audit`、`audit.html` | 签署记录（含哈希链校验结果）、可打印版 |
| `GET /v1/events?after=` | 补拉事件 |

错误统一是 `{"error":{"code","detail"}}`。没有权限和不存在都是 404 `not_found`。

管理（部署方用，`Authorization: Bearer <ADMIN_TOKEN>`）：`POST /admin/tenants`（返回一次性的 `apiKey` 和 `webhookSecret`）、`PATCH /admin/tenants/:id`（改名、停用、webhook 地址）、`POST …/keys`、`DELETE …/keys/:keyId`。

**Webhook**：`POST` 到租户登记的 https 地址，只含编号和状态（无姓名、邮箱、IP）。头 `X-Signflow-Signature: t=<秒>,v1=<hex>`，其中 `v1 = HMAC-SHA256(webhookSecret, "<t>.<原始请求体>")`。至少投递一次，请按事件 `id` 去重；失败重试 10 次，之后仍可补拉。

## 隔离与安全

- 一个租户一个 Durable Object（自带 SQLite）。接口里没有「换租户」的参数，只由密钥决定。
- 链接的 token 在网址 `#` 后面，不会进服务器日志和 Referer。token 不入库，由 `MASTER_KEY` 和每条链接的随机数推出。
- 上传检查：大小上限（默认 10 MB，一份合同最多 10 份文件）、拒绝加密、含脚本或附件、已带电子签名的 PDF。
- 发起时封存原文件并记 SHA-256，给人看和签名前都核对。
- 状态、锁定、记录不可改由数据库触发器再兜底一层。
- 签署记录逐条带前一条的哈希。它能查出记录被单条改动，但**不能**防住能整体重算的人（没有外部时间戳）。
- 邮件是固定文案，没有自由正文。`accepted` 只表示发信服务受理，不表示送达。

- 口令（CONTRACT-11）：打开链接先输 8 位一次性口令，通过前接口不返回任何内容。口令由担当用邮箱以外的方式告知；用过即失效，未用 72 小时失效，错 5 次锁定，通过后同一浏览器 24 小时有效（HttpOnly cookie）。库里只存混入 `MASTER_KEY` 的哈希。调用方不要把 `passcodes` 记进日志或发进邮件。

没有做的（短信、PDF 数字签名与时间戳、链接有效期、独立备份等）列在 Issue #59 第 4、5 节，**正式给客户用之前要补**。

## 测试

| 在哪 | 测什么 |
|---|---|
| `test/signflow.test.ts` | 按 CONTRACT 编号逐条：正常流程与反例 |
| `test/failures.test.ts` | webhook 与发信的失败重试、并发、旋转页签名位置、数据库升级、限流、接口边界 |
| `test/pages.test.ts`、`test/dom/` | 签署页和测试台的真实脚本（只把 pdf.js 换成替身） |
| `test/smoke.mjs` | 对跑起来的服务走真实流程，含两家公司隔离和 9 MB 文件 |

没有自动测试的：真机、真实发信、Adobe 里的显示、长时间运行和多租户压力。

## 测试环境（staging）

`wrangler.jsonc` 的 `env.staging`：`reagent-signflow-staging`，自己的 D1 和 R2 桶。入口是 `sign-staging.reagent2.com`，在 Cloudflare Access 应用「REAGENT staging」后面（#66），不开 workers.dev。换网址时先改 Access、确认会拦，再改 `routes`。签署人也要在 Access 名单里才打得开；正式环境的签署页不放在 Access 后面。`MASTER_KEY`、`ADMIN_TOKEN` 是 Worker secret，另存在部署者的钥匙串。

```sh
npm run deploy:staging
```

## 部署（Cloudflare）

1. 建 D1、R2 桶，名字不要和现有的 `signflow-db`、`signflow-contracts` 混用；**不要用平台的文件桶**（平台删除租户会按 `t/<租户>/` 清空它）。生产环境照 `env.staging` 加一个 `env.production`。
2. `npx wrangler secret put MASTER_KEY --env production`、`npx wrangler secret put ADMIN_TOKEN --env production`，各至少 32 个随机字符。`MASTER_KEY` 换掉会让所有链接、口令和 webhook 签名失效。
3. 设置 `PUBLIC_ORIGIN`（顾客打开的地址，例如 `https://sign.example.com`）。
4. 发邮件：`MAIL_MODE=cloudflare`、`MAIL_FROM=<已验证域名的地址>`。不设就是 `off`，指定发邮件会报错，不会假装发出。
5. `npm ci --ignore-scripts`、`npx wrangler d1 migrations apply DIRECTORY --remote --env production`、`npx wrangler deploy --env production`。pdf.js 静态文件由 `wrangler.jsonc` 的 `build.command` 自动生成，不用另跑。需要付费 Workers（生成 PDF 超过免费计划的 CPU 上限）。
6. 给 R2 桶的 `sealed/` 前缀加保留锁（CONTRACT-06）。
7. `GET /health/ready` 返回 200 才算就绪。
8. 测试台默认关闭；只在测试环境设 `CONSOLE_ENABLED=true`。

`wrangler.jsonc` 的默认值都取安全的一侧：不开 workers.dev、不发邮件、不开测试台。
