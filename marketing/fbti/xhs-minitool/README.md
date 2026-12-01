# FBTI 小红书「小工具」单机版

纯前端、完全不联网的离线版（小红书笔记挂载「小工具」沙箱）：8 张场景卡 → 称号 + 四字母 + 维度条 → canvas 称号卡（长按保存）。
另有「猜猜我的朋友」模式：输入朋友昵称，按第三人称作答 8 题，得到「你眼中的 TA」，两人对比截图。结果用 localStorage 只保存在本机。

- `fbti-minitool.zip`：上传用的包（入口 `index.html` 在根目录）。
- `src/`：源码（`index.html`、`style.css`、`score.js`、`app.js`）。`dist/` 是构建结果。
- `build.mjs`：从 `services/friends/src/content.js` 生成题库和称号数据；把计分与网站版对比 2000 组随机答案；
  把 Noto Sans SC 子集化到用到的字；按官方能力清单做离线校验（不允许 fetch/XHR/WebSocket/eval/模块/外部 URL，
  文件类型白名单，单文件 ≤2 MB，ZIP ≤5 MB）；打包 ZIP（路径用正斜杠）。
- `test.mjs`：在离线、390 宽的浏览器里把两种模式各玩一遍，任何网络请求都会让测试失败。

```bash
cd services/friends && npm install && pip install fonttools brotli   # 字体依赖
node marketing/fbti/xhs-minitool/build.mjs
node marketing/fbti/xhs-minitool/test.mjs [截图目录]
```

上传：小红书创作者服务中心 → Builder Hub → 小工具 → 上传 ZIP（由账号本人操作）。
注意：第三方校验器 lujun-dev/xiaohongshu-minitool-check 在开发环境中无法获取，上传前可以自己再跑一次。
