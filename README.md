# IDA（あいだ）v0.1

> 每个人有自己的生活，也会慢慢走向彼此。IDA 用 AI 帮两个人跨过开口前的那段距离，把第一句话留给真人。

邀请制、仅限成年人的交友 MVP（日本首版，界面默认日语）。用户写下「最近想聊的事」，系统在后台自动发现一位候选人，由 IDA 的同一个模型服务扮演双方做最多两轮的「下見の会話」，然后给双方各一张推荐卡：一个具体的联系、一句可追溯到对方已批准资料的原文、一个开场问题。只有双方都点「話してみたい」才开聊天室，第一句话由本人发送。

- 技术栈：Next.js 15（App Router）、TypeScript、SQLite、zod、Anthropic SDK（可选）
- 同一套代码跑在两种环境：本地用 Node 内置的 `node:sqlite`；线上用 **Cloudflare Workers + D1**（OpenNext，免费额度）
- 文案集中在 `src/lib/i18n/ja.ts`，以后加中文 / 英文只需新增同结构的字典
- 竞品调研与取舍：[`docs/market-research.md`](docs/market-research.md)
- 下一步的产品建议：[`docs/vision-next.md`](docs/vision-next.md)

### 视觉设计（logo 05）

- 采用 logo 方案 05：两侧括弧是两个各自生活的人，中间的点是「最初のひとこと」，毛笔般的粗细变化带来人的温度。这个 logo 是从设计稿直接矢量化得到的（`src/components/brand.ts`），不是手工近似。
- 颜色：玫瑰（偏陶土色）× 灰蓝，两条线代表两个人，交点是相遇。logo 括弧 `#3E3436`、中间的点 `#B5776A`；主按钮用深玫瑰 `#9A5F53`（白字对比度 5.1:1）；淡玫瑰 `#F3E6E1` 只用于开场白框（玫瑰色不在大面积上多用，主要用于主按钮和"连接"的强调）；灰蓝 `#7D8A92` / `#E8ECEE` 用于标签、提示、非激活元素。变量见 `src/app/globals.css`。
- 对方的话放在 logo 的两个括弧之间展示（`BracketQuote`），等待和搜索时，logo 中间的点会缓慢呼吸（尊重「减少动态效果」的系统设置）。
- 手机上，主要操作放在底部标签栏，拇指够得到；聊天页面里隐藏标签栏，不挡输入框。
- 图标（favicon、iPhone 主屏幕、PWA）都由 logo 生成。

### v0.1 之后新增的功能

- **問いの交換（交换问题）**：每人一次只能有一个进行中的问题（每 7 天最多一个），IDA 按硬条件从邀请组里挑最多 3 人送达，优先话题最贴近问题的人。只有提问者能看到回答。回答时可以勾选「この話の続きを、本人と話してもいい」，提问者对这样的回答点「話してみる」，即视为双方都已同意，直接开聊天室（第一句话仍由本人发送）。
  - 硬条件、见送记录、"结束对话"都会被遵守：已经结束对话的两个人，不能通过问题重新连上。
  - 演示中，非主角的虚构成员会用标注了「デモ用の自動回答」的固定内容回答。
  - 这个功能完全由程序完成，不调用 AI。
- **对话后的私密回声**：双方各发过一条消息后，只问自己「この会話のあと、いまの気持ちは？」（また話したい / ゆっくり続けたい / ここまでにしたい），对方永远看不到。
- **体面地结束对话**：「会話を終える」。对方只看到"已结束"，不附理由；可选择给运营留一句举报。
- **话题保鲜**：话题批准超过 30 天，会问「いまも話したいことですか？」。
- **PWA**：手机上可以"添加到主屏幕"。图标取「間」的字形：门之间透出一点光。

## 安装与启动

需要 **Node.js 22.13 以上**（用到内置 `node:sqlite`）。

```bash
npm install
cp .env.example .env.local     # 默认即为演示模式，不需要 API key
npm run dev                    # http://localhost:3000
# 或生产模式
npm run build && npm start
```

首次访问时会自动在 `data/ida.db` 创建数据库，并（演示模式下）写入虚构成员。

## 环境变量

| 变量 | 默认 | 说明 |
|---|---|---|
| `IDA_AI_PROVIDER` | `demo` | `demo`：固定 AI 输出，无需 key。`openai`：GPT。`anthropic`：Claude。`auto`：服务端有哪个 key 就用哪个，都没有就用 demo |
| `OPENAI_API_KEY` | — | 仅 GPT 需要，**只从服务端环境变量 / Cloudflare Secret 读取** |
| `IDA_AI_MODEL_OPENAI` | `gpt-5.5` | GPT 使用的模型 |
| `ANTHROPIC_API_KEY` | — | 仅 `anthropic` 时需要。**只从服务端环境变量读取**，不会进入前端 |
| `IDA_AI_MODEL` | `claude-opus-5-5` | 使用的模型 |
| `IDA_DEMO_MODE` | `on` | 开启 `/demo`（虚构成员一键登录、重置、观察数据）。正式环境设为 `off` |
| `IDA_DB_PATH` | `./data/ida.db` | SQLite 文件位置 |
| `IDA_LOG` | — | 设为 `off` 关闭运行日志 |

### 模型配置（真实生成）

**GPT（已验证）**

```bash
IDA_AI_PROVIDER=openai OPENAI_API_KEY=sk-... npm run dev     # 默认模型 gpt-5.5，可用 IDA_AI_MODEL_OPENAI 修改
```

调用的是 OpenAI Chat Completions 接口，使用结构化输出（`json_schema`, strict），并设置 `store: false`，不让 OpenAI 保存对话和资料。拿到的输出同样要经过服务端的 zod 校验和引用校验。实测结果（2026-11，虚构成员）：

| 模型 | 一次完整下見（5 次调用） | 结果 |
|---|---|---|
| gpt-5.5（默认） | 约 11 秒 | 日语最自然，双方拿到不同的开场问题；无关的两个人能正确判断为「依据不足」 |
| gpt-5.4-mini | 约 10 秒 | 可用，但会把引用标记写进正文（现已由程序剔除） |
| gpt-4.1-mini | 约 7 秒 | 可用，但双方的「联系」文字常常一样 |

**Cloudflare 线上启用 GPT**：线上设置的是 `IDA_AI_PROVIDER=auto`，只要加上 Secret 就会自动切换到 GPT。添加方式：Cloudflare 控制台 → Workers & Pages → `ida` → Settings → Variables and Secrets → Add → 类型选 Secret，名称 `OPENAI_API_KEY`。或者在自己电脑上运行 `npx wrangler secret put OPENAI_API_KEY`。key 只保存在 Cloudflare。Workers 的后台处理在响应后约 30 秒被切断，一次下見约 11 秒，在限制之内。

**Claude**

```bash
IDA_AI_PROVIDER=anthropic ANTHROPIC_API_KEY=sk-ant-... npm run dev
```

调用方式：`client.beta.messages.create` + `output_config.format`（JSON Schema 结构化输出）+ `effort: "low"`，并开启服务端拒答回退（`server-side-fallback-2026-07-01`，`fallbacks: "default"`）。每次输出都会再经过服务端 zod 校验和引用校验，不合格的重试一次。同一组输入一直输出不合格时，记下这对组合，换下一个候选。限流、网络等暂时性错误时，页面显示「AI がすこし休んでいます。」并退避重试。没有 key 时同样进入这个状态，不会崩溃。

## 线上地址

**https://ida.alpha-workspace.workers.dev** （Cloudflare Workers + D1 免费额度，部署在 ikeyang1024 的 Cloudflare 账号下，演示模式）

- 首页 →「デモ用の架空メンバーで試す」，或直接打开 `/demo`，一键以虚构人物登录。
- 招待码 `IDA-DEMO-2026` 可以用真实身份注册（会和虚构成员一起出现在演示邀请组里）。
- 线上环境已用双浏览器 E2E 完整跑通过，跑完后已把演示数据重置为初始状态。

## 部署到 Cloudflare（免费额度）

用 Workers 免费额度（每天 10 万次请求）+ D1 免费额度（5GB）。需要一个 Cloudflare 账号。

```bash
npx wrangler login            # 或设置 CLOUDFLARE_API_TOKEN（权限：Workers Scripts 编辑 + D1 编辑）
npm run cf:setup              # 创建 D1 数据库 "ida"，并把 ID 写进 wrangler.jsonc
npm run cf:deploy             # 构建 → 应用 D1 迁移 → 部署到 https://ida.<你的子域>.workers.dev
```

如果在会改写 `Authorization` 头的代理后面部署（例如 Claude Code 的云端环境），Workers Static Assets 的上传会返回 401，因为它用短期 JWT 鉴权。这时改用：

```bash
npm run cf:deploy:embedded    # 把静态文件（约 1MB）打包进 Worker 脚本，由 Worker 自己提供。只需要 API Token，gzip 后约 1.5MB，在免费额度的 3MB 上限内
```

目前线上版本就是用这种方式部署的。

### 预览环境（先预览，确认后再上线）

画面的改动先部署到预览环境 **https://preview-ida.attention-alpha.com**，确认「上线」后再部署到正式环境。预览环境是独立的 Worker（`ida-preview`）和独立的 D1（`ida-preview`），AI 固定为 `demo`（固定输出，不调用真实 GPT，不产生费用）。

```bash
npm run cf:setup -- --env preview   # 第一次：创建 D1 "ida-preview"，把 ID 写进 wrangler.jsonc 的 env.preview
npm run cf:deploy:preview           # 构建 → 应用迁移 → 以嵌入方式部署到预览环境
```

- 环境变量在 `wrangler.jsonc` 的 `vars` 里，默认 `IDA_AI_PROVIDER=demo`、`IDA_DEMO_MODE=on`。
- 使用真实模型：`npx wrangler secret put ANTHROPIC_API_KEY`，再把 `IDA_AI_PROVIDER` 改为 `anthropic` 后重新部署。key 只保存在 Cloudflare 的 secret 中。
- 正式邀请码：`npx wrangler d1 execute ida --remote --command "INSERT INTO pools (id,name) VALUES ('pool_tokyo','東京・第1期'); INSERT INTO invites (code,pool_id,max_uses) VALUES ('IDA-TOKYO-01','pool_tokyo',30);"`
- 本地运行 Cloudflare 版（workerd + 本地 D1，不需要联网）：`npm run cf:preview` → http://localhost:8787
- 免费额度的考量：D1 免费计划每次请求最多 50 次查询，所以候选判定会把整个邀请组一次读出（查询次数不随人数增长），演示数据用一个原子 batch 写入。Workers 的 `waitUntil` 在响应后约 30 秒就会被切断，所以 Cloudflare 上每次后台发现只尝试 1 位候选，模型超时设为 20 秒，发现锁 60 秒后过期。

**D1 没有交互式事务**，所以一致性由数据库本身保证：多条语句用 `batch()` 原子执行；关键写入是把前提写进 `WHERE` 的条件 `INSERT ... SELECT` / `UPDATE`；"同一对用户只有一条有效配对"靠部分唯一索引；"一个人同一时间只有一条待处理推荐"靠触发器；"一个配对只开一个聊天室"靠 `rooms.match_id UNIQUE`。本地 SQLite 和 D1 用的是同一个迁移文件（`migrations/0001_init.sql`）。

## 重置演示数据

```bash
npm run demo:reset      # 只清空并重建「デモ」邀请组，其他邀请组不受影响
```

也可以在 `/demo` 页面点「デモデータをリセットする」。

正式邀请码：

```bash
node --experimental-strip-types scripts/create-invite.ts pool_tokyo "東京・第1期" IDA-TOKYO-01 30
```

## 双会话演示步骤

所有人物都是明确标注的**虚构人物**（页面顶部会显示「デモ用の架空の人物」）。用两个独立的浏览器会话，例如普通窗口加无痕窗口，或两个不同的浏览器：

| # | 浏览器 1（葵） | 浏览器 2（蓮） |
|---|---|---|
| 1 | `/demo` →「葵」でログイン →「わたしの話題」で下書きを確認 →「内容を確認する」→「紹介を受け取る」 | |
| 2 | 「いまは、ご紹介できる方がいません。」（空状态）。`/demo` 下方能看到每位候选为什么不符合：健＝年齢、美咲＝意図、湊＝お休み中、千尋＝恋愛条件、蓮＝未承認 | |
| 3 | | `/demo` →「蓮」でログイン →「わたしの話題」→ 确认 →「紹介を受け取る」→ 几秒后自动出现「葵さんのことば」推荐卡 |
| 4 | | 「話してみたい」→「相手の返事を待っています。」 |
| 5 | 刷新「紹介」→ 看到蓮的卡（开场问题：「離れてみて初めて気づいた、東京の好きなところって何でしたか？」）。**看不到**对方已同意 | |
| 6 | 「話してみたい」→ 进入聊天室 →「入力欄に入れる」把开场问题放进输入框 → 改写 →「送る」 | |
| 7 | | 「紹介」页出现「会話がひらきました。」→ 进入聊天室，收到消息 → 回复 |
| 8 | 自动收到回复 | |

**撤回演示**：用浏览器 1 以「朔」登录，能看到和「千尋」的待处理推荐。浏览器 2 以「千尋」登录 →「設定」→「取り下げる」。朔刷新后，推荐消失，显示「前回の紹介は終了しました。」，用旧卡发起同意也会被服务端拒绝。

**观察项**：`/demo` 的「観察メモ」统计双方同意后是否真的发出第一句话（最初のひとことが送られた）、对方是否回复（相手が返信した）。

## 实现要点（对照验收项）

- **自动发现**（`src/lib/discovery.ts`）：只在开启推荐、资料已批准的成员中筛选。先按双方的硬条件过滤：同一邀请组、互相落在年龄范围内、联系意图有重合，恋爱还要求双方性别偏好匹配。再用话题的字符 bigram 相似度决定尝试顺序，每次最多试 3 人。每人同一时间只保留一张待处理推荐。思路参考 EigenFlux 的 discovery 文档（硬过滤先行、失败不生成负样本、依赖失败给出明确原因），为独立实现，测试数据都留在 IDA。
- **AI 初聊**（`src/lib/ai/prechat.ts`）：2 轮 × 每角色每轮 ≤2 条。每个角色只拿到自己已批准的条目，对方的内容只能从对话记录里看到。编辑阶段只看到初聊中实际被引用（共享）的条目。模型只返回引用编号，摘录原文由程序从已批准条目中取出，保证可追溯。模型可以返回 `has_basis: false`，此时不产生推荐。输出拒绝百分比、联系方式、URL 等内容；用户文本在进入提示词前去掉标签字符，防止注入。
- **版本与失效**：推荐保存生成时双方的资料版本（`matches.version_low/high`），理由关联的条目存在 `match_sides.reason_item_ids`。重新批准、暂停、撤回、跳过都会在服务端使待处理推荐失效；读取和同意时也会重新校验版本。撤回时清除未成立推荐里留存的文本副本，已发送的真人消息留在聊天室中。
- **并发与幂等**：部分唯一索引保证同一对用户最多一条「生きている」配对；触发器保证一个人同一时间只有一条待处理推荐；`rooms.match_id UNIQUE` 加 `INSERT OR IGNORE` 保证只有一个聊天室；消息带 `client_msg_id` 去重。发现流程在模型调用之后，把前提写进条件 SQL，并通过一个原子 batch 提交。发现锁是带所有权令牌的条件 UPSERT。
- **权限**：会话 Cookie 为 httpOnly，服务端只存哈希；邀请组成员资格在注册时由邀请码决定；推荐和聊天按成员关系校验，第三方得到 404；修改状态的 API 检查同源。
- **日志**：`src/lib/log.ts` 只记录事件名、ID、计数和错误码，不记录聊天内容和模型输入输出。SDK 日志级别固定为 `warn`，避免请求体被打印。

## 已执行的检查

| 检查 | 命令 | 结果 |
|---|---|---|
| 类型检查 | `npm run typecheck` | ✅ |
| 单元 / 流程测试（27 项：完整旅程、硬条件、撤回并清除副本、编辑和暂停失效、跳过不再推荐、并发发现只产生一对、同时双方同意只开一个房间、触发器拒绝第二条待处理推荐、AI 判断依据不足、输出不合格与暂时不可用、越权摘录被拒、第三方访问、消息去重、私密回声、结束对话、话题保鲜、跳过在竞态下依然生效、无资料不能恢复推荐、邀请码原子消费、演示数据只初始化一次、交换问题（送达范围、只有提问者看得到回答、未同意不能开聊、并发只开一个房间、冷却期、撤回时清理）、粘贴解析、注入转义） | `npm test` | ✅ 27/27 |
| 生产构建（Node） | `npm run build` | ✅ |
| Cloudflare 构建 | `npm run cf:build` | ✅ |
| 双浏览器会话 E2E（手机尺寸 390×844）：批准 → 空状态 → 硬条件说明 → 自动推荐 → 单方同意等待且对方不知情 → 双方同意 → 真人编辑并发出第一句 → 对方收到并回复 → 私密回声 → 结束对话 → 第三方 404 → 撤回后推荐失效 → 新用户凭邀请码注册并获得推荐 → 回答别人的问题、自己提问并从回答开聊 → 登录过期时不报错 → 观察数据 | `BASE_URL=... npm run e2e` | ✅ 在 **Node 服务器**、**Cloudflare 本地运行时（workerd + D1）**和**线上 https://ida.alpha-workspace.workers.dev** 上都通过 |
| 无 key 时的「AI 暂时不可用」状态 | `IDA_AI_PROVIDER=anthropic`，不设 key | ✅ |
| 日志不含内容 | 扫描 E2E 期间的服务端日志 | ✅ 无日文 / 正文 |
| 用真实 GPT 生成（gpt-5.5） | 对虚构成员跑下見 + 在应用中让葵和蓮走完一次推荐 | ✅ 卡片约 12 秒出现，校验通过，日志中无内容 |
| 用真实 Claude 生成 | — | ⚠️ 没有 Anthropic API key，未实际调用 |

E2E 需要 Playwright（`npm i -D playwright && npx playwright install chromium`），截图输出到 `test-results/e2e/`。

## 目录

```
src/
  app/                页面（首页、参加、话题编辑/确认、推荐、聊天、设置、/demo）与 API
  lib/
    i18n/ja.ts        全部日语文案
    db.ts             SQLite schema 与事务
    conditions.ts     硬条件（纯程序判断）
    discovery.ts      自动发现
    matches.ts        推荐状态、同意 / 跳过、聊天室创建
    rooms.ts          聊天
    profile.ts        下书き / 批准版本 / 撤回 / 暂停
    ai/               模型服务（demo 固定输出 / Anthropic）、提示词、初聊编排与校验
    seed.ts           虚构成员
scripts/              e2e.mjs、reset-demo.ts、create-invite.ts
tests/unit/           node:test
docs/                 竞品调研
```

## 已知限制（v0.1）

- 年龄是自我申告加邀请制，尚未接入本人认证（eKYC）。
- 聊天使用 2.5 秒轮询，没有用 WebSocket。
- 单进程 SQLite，多实例部署需要换数据库，或把发现任务放进队列。
- 现有线上原型（firsthello）保持独立运行，本仓库不涉及它。
