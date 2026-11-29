# 网页更新审查清单（Attention Alpha 全部网站通用）

适用于 attention-alpha.com、ida.attention-alpha.com、geo.attention-alpha.com 以及今后所有子域名。
**任何网页相关的更新**（文案、样式、新页面、新功能）在发预览给用户之前，开发 session 必须按本清单自查，
并在给用户和总控的报告里附上结果。总控会按同一清单复核后，用户才决定「上线」。

## 1. 三种语言都有
- [ ] 新增或修改的每一段可见文字都有 **日本語 / English / 中文（简体）** 三个版本，没有写死在模板里的单一语言文字。
- [ ] 页面的 `<html lang>`、`hreflang`（ja / en / zh-Hans + x-default）、canonical、title、description、OG 文案三语齐全且互相对应。
- [ ] 法律类文档（隐私政策、条款）以日文为正本，并在页面上写明「日本語版が優先」；英文、中文为参考译文。

## 2. 翻译准确、自然
- [ ] 三种语言意思一致，没有漏译、多译；日文、中文读起来像母语者写的，不是直译。
- [ ] 术语统一（见下方用语表），品牌口号 “Attention is all we have.” 在三种语言里都保留英文。
- [ ] 日文避免把 attention 写成容易被理解为「小心」的「注意だ」；需要时用「人の注意」「注意を向ける」。
- [ ] 不做夸大承诺（不保证排名、不保证被 AI 引用、不保证配对成功等）。
- [ ] 公司理念的说法只放在公司主页；产品（IDA、GEO 等）的说法只放在各自产品里。

## 3. 字体正确显示
- [ ] 三种语言 × 桌面（1440 宽）× 手机（390 宽）各截图一张，肉眼确认：没有方块字（豆腐）、没有混进别的字体的个别字、标题和正文的字体符合设计。
- [ ] 自托管字体做了子集化的项目：改了文案后**重新生成字体子集**（例如主页的 `node scripts/fonts.mjs`），新出现的汉字或假名都在子集里。
- [ ] 中文页面使用简体字形（Noto Serif SC 等），不出现日文字形；日文页面不出现中文字形。
- [ ] 中日文不使用伪斜体（`em:lang(ja), em:lang(zh)` 为正体）。

## 4. 版面与链接
- [ ] 390 宽手机上没有横向滚动、文字不溢出、按钮不被遮挡；日文换行自然（必要时 `word-break: auto-phrase`）。
- [ ] 页面上所有链接都能打开（没有 404）；跨站链接（主页 ↔ IDA ↔ GEO）指向正式地址并带上对应语言。
- [ ] 动画在 `prefers-reduced-motion` 下关闭或静止；内容默认可见（打印、整页截图、PDF 保存都不能有空白）。

## 5. 隐私与第三方
- [ ] 没有新增未在隐私政策里写明的第三方请求（字体、脚本、统计、嵌入）。
- [ ] 允许的统计：Cloudflare Web Analytics（无 cookie，按用户决定保留）。设置了 CSP 的站点要允许它（`script-src https://static.cloudflareinsights.com`、`connect-src https://cloudflareinsights.com`），并在隐私政策里写明。
- [ ] 预览站一律 noindex；正式站不带 noindex。

## 6. 报告格式（发给用户和总控）
- 预览链接（三语各一个）。
- 截图：三语 × 桌面/手机（至少关键页面）。
- 本清单 1–5 的结果（全部通过，或列出例外和原因）。
- 正式站的发布需要用户「上线」。用户在总控 session 说「上线」时，总控会明确转告或直接部署。

## 用语表
| 日本語 | English | 中文 |
|---|---|---|
| Attention Alpha | Attention Alpha | Attention Alpha |
| IDA（あいだ） | IDA | IDA（あいだ） |
| 人の注意 / 注意を向ける | attention | 注意力 |
| 人間（人＋間） | 人間 (person + between) | 「人間」（人＋间） |
| GEO（生成AI検索への最適化） | GEO (generative engine optimization) | GEO（面向生成式 AI 搜索的优化） |
| AI 検索での見つかりやすさ | AI search visibility | AI 搜索可见度 |
| お問い合わせ | Contact | 联系我们 |
| プライバシーポリシー | Privacy policy | 隐私政策 |
| 利用規約 | Terms of use | 用户条款 |
| 上线（公開） | go live | 上线 |
