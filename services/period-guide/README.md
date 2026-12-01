# 经期小百科 · 装备研究所（小红书小工具）

面向 13–18 岁女生的经期用品科普闯关小工具：卫生巾、护垫、卫生棉条、月经杯、月经裤怎么选、怎么用、多久换，加上基础的月经生理知识和就医信号。
**交付物是小红书小工具 ZIP**（完全离线）。不上网站，不和 Attention Alpha 主页关联。

- 上传包：`minitool/period-guide-minitool-v1.0.1.zip`；上架用的图和文案：`minitool/listing/`（`listing.md`、图标、3:4 封面）
- 体验 demo：https://preview-period.attention-alpha.com（Worker `period-guide-preview`，noindex；没有正式域名）
- 合规与呈现说明：[COMPLIANCE.md](COMPLIANCE.md)；讲解员三选一：`design/characters.png`（源文件 `design/characters.html`）

## 玩法
首页 → 关卡地图 → 一次只显示一关（分步页，底部「下一步」）→ 通关盖章，翻出知识卡 → 背包（知识卡图鉴 / 装备道具）→ 生成 3:4 装备卡（保存到相册 / 发笔记）。
1 月经是什么 · 2 装备图鉴 · 3 今天带哪个（6 个场景）· 4 棉条怎么用（方向动画 + 步骤排序）· 5 月经杯怎么用（折法 + 方向 + 排序）·
6 迷思粉碎机（10 条）· 7 一天时间管理 · 8 要看医生吗（红绿灯 + 就医清单）· 番外：算笔账（价格由用户自己填）。
讲解员「月月」（`public/guide.js`）在每关陪伴、对答案做反应；不计分。正文里的 [n] 点开会弹出出处。

## 结构
```
public/index.html      首页（不依赖 JS 也能看到）+ 参考资料 + 弹层
public/content.js      全部文案与题目（window.PG_DATA）
public/app.js          闯关引擎、各关页面、背包、装备卡 canvas（ES2017 经典脚本）
public/platform.js     容器接口：Storage / 存相册 / 发笔记 / 振动（参考 marketing/fbti/xhs-minitool）
public/guide.js        讲解员 SVG（moon / jelly / cloud，PICK 决定用哪个）
public/style.css       Chrome 61 基线样式
public/fonts/          Noto Sans SC 子集（npm run fonts 生成）
scripts/build-minitool.mjs   打包 + 规范检查 + 敏感词扫描 → minitool/dist、minitool/*.zip
minitool/listing/      上架文案、图标、封面（node minitool/listing/render.mjs）
test/static.test.mjs   字体覆盖、引用对应、敏感词零命中、无外部资源
test/words.mjs         敏感词清单
test/e2e.mjs           离线 file:// 通关（容器接口桩 + 无容器两种），截图
src/worker.js          只给预览 demo 用：把 public/ 打包进 Worker（scripts/bundle.mjs）
```

## 开发 / 打包
```
npm install && pip install fonttools brotli
npm run fonts                       # 改了任何文案后必须重跑
npm test                            # 含敏感词扫描
node scripts/build-minitool.mjs     # → minitool/period-guide-minitool-v1.0.1.zip
OUT=/tmp/shots node test/e2e.mjs
python3 <minitool-zip-builder>/scripts/audit_artifact.py minitool/period-guide-minitool-v1.0.1.zip   # 官方体积审计
# 体验 demo（可选）
export CLOUDFLARE_ACCOUNT_ID=49269bb120d4265b6c98d2de76246d55 CLOUDFLARE_API_TOKEN=proxy-injected NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt
npm run deploy:preview
```
上传：由账号本人在小红书创作者服务中心的小工具上传页操作，之后在创服平台模拟器、Android 真机、iOS 真机上分别验证同一个包。
