# FBTI 小红书「小工具」单机版

纯前端、完全不联网的离线版（小红书笔记挂载「小工具」沙箱）：8 张场景卡 → 称号 + 四字母 + 维度条 → canvas 称号卡（长按保存）。
**暗号玩法（不联网也能互评）**：自测后得到「档案暗号」FBTI-XXXXXX（8 个选择经过混淆，带校验，印在称号卡上）。
朋友选「我有暗号」输入后先看到打码的「TA 自认是「计▢▢▢士」」，猜完 8 题在本机算出默契度、档位和探员称号，并拿到绑定这个暗号的「证词码」ZC-XXXXXX。
主人在「收证词」里输入证词码（去重，别人的证词不能用）：收到 2 份显示朋友认证称号、自我滤镜厚度和平均默契度，3 份及以上可能出隐藏称号，档位和网页版一致。
另有不需要暗号的「猜猜我的朋友」模式。所有结果用 localStorage 只保存在本机。

- `fbti-minitool.zip`：上传用的包（入口 `index.html` 在根目录）。
- `src/`：源码（`index.html`、`style.css`、`score.js`、`codes.js`（暗号和证词码）、`app.js`）。`dist/` 是构建结果。
- `build.mjs`：从 `services/friends/src/content.js` 生成题库和称号数据；把计分、默契度、滤镜指数、隐藏称号与网站版各对比 2000 组随机答案；暗号和证词码做 3000 次往返和输错校验；
  把 Noto Sans SC 子集化到用到的字；按官方能力清单做离线校验（不允许 fetch/XHR/WebSocket/eval/模块/外部 URL，
  文件类型白名单，单文件 ≤2 MB，ZIP ≤5 MB）；打包 ZIP（路径用正斜杠）。
- `test.mjs`：用几个离线、390 宽的浏览器模拟主人和两位朋友：自测 → 两位朋友用暗号猜 → 主人收证词出报告，再测一遍无暗号模式；任何网络请求都会让测试失败。

```bash
cd services/friends && npm install && pip install fonttools brotli   # 字体依赖
node marketing/fbti/xhs-minitool/build.mjs
node marketing/fbti/xhs-minitool/test.mjs [截图目录]
```

上传：小红书创作者服务中心 → Builder Hub → 小工具 → 上传 ZIP（由账号本人操作）。
注意：第三方校验器 lujun-dev/xiaohongshu-minitool-check 在开发环境中无法获取，上传前可以自己再跑一次。
