# 经期小百科 · 装备研究所（period-guide）

面向青少年的经期用品科普互动 demo：卫生巾、护垫、卫生棉条、月经杯、月经裤怎么选、怎么用、多久换，加上基础的月经生理知识。
**纯静态、可离线、无数据库、不收集任何数据、无第三方脚本。** 只做中文。

- 预览：https://preview-period.attention-alpha.com（Worker `period-guide-preview`，响应头 `X-Robots-Tag: noindex`，robots.txt 全部 Disallow）
- 正式：https://period.attention-alpha.com（Worker `period-guide`）——**用户同意后由总控上线**，本分支不部署

## 玩法（8 张知识卡）
1. 月经是什么：几何示意图 + 三个数字 → 卡「月经是什么」
2. 装备图鉴：5 件装备逐个点开（原理 / 怎么选 / 怎么用 / 多久换 / 注意）→ 全看完解锁
3. 选装备：6 个场景（上学、体育课、游泳、过夜、高铁旅行、量少的最后一天），选一件，看每件的「适合 / 看情况 / 不适合」
4. 步骤排序：棉条（导管式）7 步、月经杯 7 步（含 C 折 / 下压折 / 7 折示意），按顺序点 → 两张卡
5. 迷思粉碎机：10 条真假判断（第一次用会不会伤身体、棉条会不会丢、过夜、最大吸收量……）
6. 一天时间管理：07:00–22:30 模拟一天，决定何时换棉条，进度条显示距上次更换时长，超过 8 小时 / 夜里用棉条睡会提醒 → TSS 要点
7. 要看医生吗：9 种情况亮红绿灯（正常 / 看医生 / 马上就医）+ 就医清单
8. 算笔账：不写价格，用户自己填；另有垃圾 / 使用条件的定性对比
★ 我的装备卡：选装备组合，canvas 生成 1080×1440（3:4）PNG，含三句提醒和知识卡墙，只在本机生成

讲解员「月月」（`public/guide.js`，三个候选见 `design/characters.html`，改 `PICK` 切换）在每关陪伴、对答案做出反应。
没有分数排行和虚拟货币。进度只存在本机 localStorage（失败也能玩），页脚可清空。

## 合规
见 [COMPLIANCE.md](COMPLIANCE.md)：抽象示意不画身体、医学名词、不出现处女膜和避孕相关表述、无品牌、无价格、无链接导流。

## 内容原则
- 每条关键知识点都有 `[n]` 角标，对应页面底部「参考资料」（ACOG、ACOG CO 651、FDA、21 CFR、NHS、NHS inform、healthdirect、van Eijk 2019 柳叶刀公卫综述、TeensHealth、GOSH、UNICEF、WHO 2022、GB/T 8939-2018、GB 15979-2024）。
  单元测试保证角标和资料一一对应。
- 拿不准的不写：没有找到权威出处的数字（如卫生巾「2 小时一换」、月经杯省钱百分比、棉条国家标准编号）一律不用；费用只给可改的示例计算。
- 不诊断、不推荐品牌，页脚写明「本内容为健康科普，不替代医生建议」。插图是线条 / 几何扁平 SVG，无写实人体图。

## 结构
```
public/index.html   页面与静态知识内容（不开 JS 也能读）
public/app.js       小游戏、进度、装备卡 canvas
public/style.css    样式（含 prefers-reduced-motion、390 宽适配）
public/fonts/       Noto Sans SC 400/700 子集（npm run fonts 生成，提交到仓库）
src/worker.js       返回打包进来的 public/ 文件 + 安全响应头 + 预览站 noindex + robots.txt
scripts/bundle.mjs  构建时把 public/ 编进 src/assets.gen.js（wrangler build 自动执行，生成文件不进仓库）。
                    没用 Workers Static Assets：沙盒代理会替换静态文件上传的临时令牌（401）。在正常环境下可以换回 assets。
test/               单元测试（字体覆盖、引用对应、无外部资源）+ e2e（Playwright 通关两种尺寸）
```
将来移植成离线 H5：直接打包 `public/`（全部相对路径，无网络请求）。

## 开发 / 测试 / 部署
```
npm install && pip install fonttools brotli
npm run fonts          # 改了任何文案后必须重跑（单元测试会检查缺字）
npm test
npx wrangler dev --env preview --port 8790
BASE=http://localhost:8790 OUT=/tmp node test/e2e.mjs
# 预览部署（令牌由网络代理注入）
export CLOUDFLARE_ACCOUNT_ID=49269bb120d4265b6c98d2de76246d55 CLOUDFLARE_API_TOKEN=proxy-injected NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt
npm run deploy:preview
# 正式（仅在用户同意后）：npx wrangler deploy
```
可选：在 Cloudflare 面板给正式站开启 Web Analytics（CSP 已放行 static.cloudflareinsights.com / cloudflareinsights.com）。
