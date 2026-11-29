# Attention Alpha 统一账号（SSO）设计提案 v0.1

> 状态：提案，待总控与用户确认后实现。负责人：Attention Alpha 主页 session（accounts 服务）／IDA 开发 session（IDA 侧接入）。

## 1. 目标与非目标

- **目标**：`*.attention-alpha.com` 下所有产品（IDA、将来的 IDA Market 等）共用一个账号，登录一次即可。
- **账号 ≠ 产品资格**：账号只证明「你是谁」（邮箱）；能否使用某个产品（邀请制、18+、社区 pool）由各产品自己判断。
- **非目标（v1 不做）**：第三方站点登录（不做 OAuth 提供方）、支付、个人资料共享。

## 2. 总体结构

```
 浏览器 ──(cookie aa_session, Domain=.attention-alpha.com)──┐
   │                                                       │
   ├─ accounts.attention-alpha.com   认证 Worker + D1(aa-accounts)
   │     登录页 / 魔法链接 / 会话管理 / 设备列表 / 退出
   │                ▲  Service Binding（Worker 间内部 RPC，不走公网）
   ├─ ida.attention-alpha.com  ────┘  verify(token) → { sub, adult, … }
   └─ market.attention-alpha.com ──┘  （将来）
```

- **accounts Worker**：唯一能创建、撤销会话的地方。数据放独立 D1 `aa-accounts`，与 IDA 的 D1 分开。
- **会话 cookie** `aa_session`：随机 256-bit 不透明 token，D1 只存其 SHA-256。属性：`Domain=.attention-alpha.com; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=30天`（滚动续期）。
- **产品如何验证**：产品读取 `aa_session`，通过 **Service Binding** 调 `ACCOUNTS.verify(token)`。同一机房内调用，延迟约毫秒级；产品可在内存里缓存结果 ≤30 秒。好处是**撤销立即生效**（退出、封禁、「退出所有设备」），不需要分发公钥、管理 JWT 过期。
  - 备选：accounts 签发 5 分钟有效的 Ed25519 JWT，产品用公钥本地验证。只有当某产品不在 Cloudflare 上或不能用 Service Binding 时才用。
- **按产品区分的匿名 ID**：`verify` 返回给产品的 `sub` = `HMAC(account_id, 产品名)`，不同产品拿到的 ID 不同，产品之间无法直接关联同一个人；产品默认**拿不到邮箱**（IDA 不需要）。这和「注意力/隐私优先」的理念一致。

## 3. 登录方式

| 阶段 | 方式 | 说明 |
|---|---|---|
| v1 | **邮件魔法链接** | 输入邮箱 → 收到链接（15 分钟、一次性）→ 打开后点「登录」按钮（POST）完成。GET 只显示确认页，避免邮件安全扫描器预先访问把链接用掉。同时附 6 位验证码，方便在别的设备上输入。 |
| v1 | 邀请码 | **留在各产品里**（见 §5），不在账号层。账号层只做频率限制 + Turnstile 防滥用。若希望整个账号注册也是邀请制，可在 accounts 加一个开关，要求首次注册时输入任意有效产品邀请码。 |
| 以后 | Google / Apple | 加 `identities(provider, subject)` 表即可，同一邮箱自动合并（仅当提供方确认邮箱已验证）。Apple 需要 Apple Developer 账号（年费）。 |

不做密码：没有密码就没有密码泄露、重置流程和撞库。

## 4. 数据表（aa-accounts D1）

```sql
accounts      (id, email UNIQUE, created_at, adult_attested_at, status /* active|suspended|deleted */)
login_tokens  (token_hash PK, email, code_hash, created_at, expires_at, used_at, ip_hash)
sessions      (token_hash PK, account_id, created_at, expires_at, last_seen_at, ua_summary, revoked_at)
identities    (provider, subject, account_id, PRIMARY KEY(provider, subject))   -- 以后
audit_log     (id, account_id, event, at, ip_hash)                               -- 登录/退出/撤销
```

只存邮箱和时间戳。IP 只存加盐哈希（用于限流和异常检测），定期清理。

## 5. 与 IDA 现状的衔接

IDA 现在：`/join` 用邀请码 + 昵称 + 年龄创建 `users`，邀请码决定 `pool_id`；会话是 IDA 自己的 `ida_session`（只在 ida 子域）；`IDA_DEMO_MODE` 下 `/demo` 可直接以示例用户登录。

接入后：

1. **新用户**：IDA 发现没有 `aa_session` → 跳 `accounts.attention-alpha.com/login?return=https://ida.attention-alpha.com/join` → 邮件登录 → 回到 IDA `/join`，照旧输入**邀请码**、昵称、年龄（18+）→ IDA 创建 `users` 并记下 `account_sub`。邀请制、pool、18+ 判断全部不变。
2. **已有用户**（无邮箱）：过渡期保留 `ida_session`。登录状态下显示一次「绑定邮箱，以后可在任何设备登录」→ 走魔法链接 → 把 `account_sub` 写入现有 `users` 行。过渡期结束后 IDA 只认 `aa_session`。
3. **IDA 内部**：`currentUser()` 改为 `verify(aa_session)` → 用 `sub` 查 `users.account_sub`。需要一个迁移：`ALTER TABLE users ADD COLUMN account_sub TEXT UNIQUE`。`sessions` 表可在过渡期后删除。
4. **demo 模式**：不变，也**不需要账号**。demo 用户没有 `account_sub`，仍用现在的 demo 会话；「重置 demo」不影响真实账号。demo 页可放一个「申请邀请 / 登录」入口。
5. **18+**：账号层只记录一次自我声明（`adult_attested_at`），产品可以要求更多（IDA 继续要求年龄 ≥18）。不在账号层保存生日（数据最小化）。

## 6. 安全

- **Cookie**：`HttpOnly; Secure; SameSite=Lax`。因为 Domain 是 `.attention-alpha.com`，**所有子域都会收到这个 cookie**，所以子域上只能跑我们自己的代码，**绝不托管用户上传的 HTML/JS**（如需要，放到另一个域名）。主页 Worker、预览站都不读取它。
- **CSRF**：SameSite=Lax 挡掉跨站 POST；所有改变状态的请求另外检查 `Origin` 必须是 `https://*.attention-alpha.com` 白名单。魔法链接确认页显示「将以 a***@example.com 登录」，防止登录 CSRF（被别人的链接登进别人的账号）。
- **会话**：登录时生成新 token（防会话固定）；30 天滚动有效期，`last_seen` 每天最多更新一次；accounts 页面提供设备列表、单个撤销和「退出所有设备」；封禁/删除账号时撤销所有会话。
- **滥用**：魔法链接按邮箱（如 3 次/小时）、按 IP 限流；登录表单用 Cloudflare Turnstile（免费）。登录结果不泄露「邮箱是否已注册」。
- **跳转**：`return` 参数只允许 `https://*.attention-alpha.com` 下的路径，防开放重定向。
- **删除账号**：accounts 删除后通过 Service Binding 通知各产品（或产品在 `verify` 返回 `deleted` 时自行清理），满足个人信息删除请求。

## 7. 需要的外部服务

| 服务 | 用途 | 费用 | 需要用户提供 |
|---|---|---|---|
| Cloudflare Workers + D1 | accounts 服务 | 免费额度足够 | 无（已有账户） |
| Cloudflare Turnstile | 防机器人 | 免费 | 站点密钥（可由我在 Cloudflare 创建） |
| Resend（或 Postmark） | 发魔法链接邮件 | Resend 免费 3,000 封/月 | **API key**：需要时通过安全表单提供，绝不在聊天里发；发信域名需在 DNS 加 SPF/DKIM 记录（`mail.attention-alpha.com` 之类） |
| Google / Apple 登录 | 以后 | Apple 需开发者账号 | 客户端 ID / 密钥（以后再说） |

## 8. 实施步骤（确认后）

1. accounts Worker + D1：登录页（与主页同一视觉：纸感背景、EB Garamond）、魔法链接、会话、`verify` RPC、设备列表。先部署到 `accounts-preview` 给用户看。—— 主页 session
2. 发信域名 DNS + Resend key（用户通过安全表单提供）。
3. IDA 接入（`account_sub` 迁移、`currentUser()` 改造、`/join` 登录前置、老用户绑定邮箱）。—— 由总控转给 IDA 开发 session
4. 过渡期结束后移除 `ida_session`。

## 9. 待确认的问题

1. 账号注册本身是否也要邀请制（还是只有产品是邀请制）？建议：只有产品邀请制。
2. 产品默认拿不到邮箱、拿按产品区分的匿名 ID ——可以吗？（IDA 若以后要发通知邮件，可由 accounts 代发。）
3. 发信服务用 Resend 可以吗？
4. 现有 IDA 用户的过渡期长度（建议 30 天）。
