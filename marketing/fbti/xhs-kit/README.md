# FBTI 小红书图文素材（xhs-kit）

- `slides/*.png`：9 张 1080×1440 图（无二维码、无链接），`slides/*.html` 是对应源文件。
- `notes.md`：3 条笔记文案（标题、正文、话题、配图顺序）。
- `build.mjs`：生成脚本。称号、滤镜档位、默契档位、场景卡直接读取 `services/friends/src/content.js`，网站文案改了重跑即可保持一致。

```bash
cd services/friends && npm install        # 需要 @fontsource 字体
node ../../marketing/fbti/xhs-kit/build.mjs
```

只在本地生成，不部署、不联网（字体来自本地 node_modules）。
