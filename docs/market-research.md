# 竞品调研与取长补短（2026-11）

> 调研范围：2024–2026 年用 AI 做交友"介绍 / 预聊 / 破冰"的产品。数据来自公开报道和公司自述；标"未证实"的为公司口径或报道彼此矛盾。

| 产品 | 核心机制 | 值得学 | 短板 / 需避免 |
|---|---|---|---|
| Sitch（美） | 问卷 → AI 红娘推荐 → 双方同意后进入有 AI 陪同的群聊；人工审核，按次付费 | 先审核再介绍，用户更认真 | 创始人承认 AI 会"跑偏"；价格高 [TechCrunch](https://techcrunch.com/2025/06/25/sitch-wants-to-fuse-human-personality-and-ai-for-matchmaking) |
| Amata | 和 AI 红娘聊天，由它推荐并安排约会 | 推荐到约会一条龙 | 反馈只有赞/踩，"和 bot 聊并没改变什么" [Dazed](https://www.dazeddigital.com/life-culture/article/68967/1/would-you-let-ai-plan-your-next-date-amata-dating-app-review) |
| Known（旧金山） | 语音访谈代替资料页，AI 撮合后直接提议线下约会 | 自称 50–80% 介绍促成约会（未证实） | 语音单一入口门槛高 [TechCrunch](https://techcrunch.com/2025/12/19/known-uses-voice-ai-to-help-you-go-on-more-in-person-dates) |
| Ditto（美国高校） | 每周三推 1 个匹配，AI 排好约会 | 一次一个的稀缺感与仪式感 | 用户规模报道差异大 [YPulse](https://www.ypulse.com/newsfeed/2025/05/13/ditto-ai-is-a-new-dating-app-attracting-thousands-of-californian-college-students/) |
| Volar | 双方 AI 分身先替本人"约会"，本人旁观 | 与 IDA 的"AI 预聊"最接近 | 现状不明（未证实）；AI 替人说话的恐怖谷 [TechCrunch](https://techcrunch.com/2024/05/12/go-on-let-bots-date-other-bots) |
| Hinge Prompt Feedback | AI 点评用户写的回答，不代写、仅本人可见 | AI 只做教练，保住真实感 | 不参与匹配 [Hinge](https://hinge.co/press/prompt-feedback) |
| Tinder Chemistry | 问答 + 授权后的相册分析，生成每日推荐 | 明确授权 | 隐私争议大 [Gizmodo](https://gizmodo.com/tinder-is-testing-ai-features-that-look-through-your-camera-roll-2000682170) |
| Grindr AI Wingman | 管理对话、推荐长期对象，屏蔽交易/招揽类对话 | 明确的安全护栏 | 长期未全量上线 [Fast Company](https://www.fastcompany.com/91393167/grindr-gai-gay-i-ai-native) |
| Bumble for Friends 破冰 | AI 生成开场白，每个聊天限 1 次、仅首条消息前出现 | AI 只提供，人来发 | — [Bumble](https://bumble.com/the-buzz/bumble-for-friends-ai-powered-icebreakers) |
| 222 / Timeleft | 性格测试 → 陌生人小组线下活动 → 活动后标记"想再见谁" | 活动后的反馈闭环；Timeleft 已进东京 | 用户反映常配到"不来电"的人 [Fast Company](https://fastcompany.com/91356813/222-aims-to-end-loneliness-by-engineering-chance) |
| バチェラーデート（日） | AI 每周自动安排一次约会；两段式审核，不公开照片和实名 | 日本已验证"不靠照片 + AI 代选"可行 | 自动续费受批评 [App Store](https://apps.apple.com/JP/app/id1583004685) |
| Pairs / fromm / 东京都 AI 婚活（日） | Pairs 深度学习推荐；fromm 由 AI 写介绍文；东京都应用要求单身证明 + 面谈 | 日本用户能接受 AI 写介绍与严格审核 | fromm 规模效果不明 [appbank](https://www.appbank.net/2025/11/18/iphone-news/2867487.php) |

**"带上自己常用的 AI"**：没有找到交友应用接入 ChatGPT / Claude 的先例，目前只是用户自己用 ChatGPT 改资料。IDA 的"复制提示词 → 粘贴草稿 → 逐条确认"是空白位，且不碰外部账号，隐私负担最小。

## v0.1 已采纳

1. **AI 只当教练、不当代笔**（Hinge）：AI 草稿必须逐条确认；卡片只引用用户已批准的原文（程序从批准字段取原文，模型只给引用编号）。
2. **预聊不给用户看**（避免 Volar 的恐怖谷、Sitch 的跑偏）：只展示连接点、对方原文和开场问题；模型输出拒绝 URL / SNS / 联系方式 / 匹配度。
3. **一次一张卡**（Ditto 的稀缺节奏），文案用"你们都在想〇〇"式的具体说法，不展示百分比。
4. **显式、可撤回的同意**（Bumble）：双方都点「話してみたい」才开房；拒绝不通知对方；开场问题只在第一句话前作为可编辑提示出现。
5. **人少时宁可不推**：候选不足、AI 判断依据不足时都返回自然的空状态，不硬配。

## 留给后续版本

- 本人认证 / 年龄确认（日本交友类服务依法须验证 18 岁以上；v0.1 只做自我申告 + 邀请制）。
- 聊天后的轻量反馈（"想继续聊吗？原因？"，学 222），作为匹配信号。
- 固定推送时间的仪式感（如每周固定一天）。
- 不做：相册 / 聊天记录扫描、按次付费、激进自动续费、无法核实的"成功率"。
