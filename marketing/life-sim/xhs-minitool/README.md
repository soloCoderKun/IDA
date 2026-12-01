# 人生假如 · 小红书「小工具」离线版

纯前端、完全不联网的离线 H5，按官方 Skill **minitool-zip-builder 1.11.1** 和在线文档（2026-11-25 更新）的规范制作。设计见 [../design.md](../design.md)（§14 为当前版本）。

## 文件

| 路径 | 说明 |
| --- | --- |
| `src/index.html` | 入口；JS 执行前就能看到标题、场景框和首屏文字 |
| `src/style.css` | 样式（Chrome 61 基线：不用 aspect-ratio、flex gap、inset；`max()`、`overflow-x:clip` 只作增强） |
| `src/app.js` | 全部逻辑：种子随机（mulberry32，不用 `Math.random`）、联合国 WPP 2024 数据子集、地域细节、时间流、精力分配、事件、回放、档案卡、起点码、记录 |
| `src/platform.js` | 容器接口封装：Storage（9.46+）、保存到相册（9.42+）、发笔记、评论区草稿（9.49+）；每次调用先查版本和方法，失败只返回状态，不回退浏览器存储 |
| `src/fonts/` | Silkscreen 像素字体（拉丁子集，SIL OFL 1.1，许可全文在 `fonts.css` 注释里） |
| `build.py` | 复制到 `dist/`、静态检查、打包 `renshengjiaru-minitool.zip`、生成网页预览用的单文件 `../prototype/relife.html` |
| `test.mjs` | 离线走查（file://，拦截一切网络请求）：装容器接口桩的手机走完一生，检查 Storage、相册、发笔记、评论区调用和重新打开后的记录恢复；不装接口的手机检查降级提示，并用第一台的起点码复现同一个出生 |
| `renshengjiaru-minitool.zip` | 上传用的包（`index.html` 在根目录） |

```bash
NODE_PATH=<装了 acorn 的 node_modules> python3 marketing/life-sim/xhs-minitool/build.py
python3 <minitool-zip-builder>/scripts/audit_artifact.py marketing/life-sim/xhs-minitool/dist
python3 <minitool-zip-builder>/scripts/audit_artifact.py marketing/life-sim/xhs-minitool/renshengjiaru-minitool.zip
node marketing/life-sim/xhs-minitool/test.mjs [截图目录]
```

当前结果：官方审计 `PASS: 7 file(s), 0 warning(s)`（目录和 zip 都是）；所有 JS 可按 ES2017 解析；离线走查通过；zip 约 65 KB。

## 容器能力的用法

| 功能 | 接口 | 不可用时 |
| --- | --- | --- |
| 记录（假如相册：最近 12 段人生的摘要和小图） | `setStorage` / `getStorage`（9.46+），键 `rjia_mt` | 只存内存，页脚提示「当前环境不能保存记录」 |
| 保存档案卡 / 今天卡（1080 × 1440 PNG） | `writeTempFile` → `saveImageToPhotosAlbum`（9.42+） | 提示截图保存 |
| 用这张图发笔记 | `postNote`（`photo_publish`） | 提示先保存图片 |
| 把起点码发到评论区（附档案卡） | `interactionOpenApi`（9.49+），调用后容器会关闭小工具 | 显示起点码，提示抄给朋友 |
| 起点码 | `RJ-XXXXX-XXXX`：32 位种子 + 愿望编号 + 校验位，Crockford base32；输入时不分大小写，忽略空格横杠，O/0、I/L/1 视为相同 | 定制的人生不出起点码 |

没有使用：剪贴板、浏览器存储、网络请求、Worker、MediaRecorder（录视频未在真机验证，先不放）、`share`（仅全屏容器可用）。

## 上传与验证

由账号本人在小红书创作服务平台 → Builder Hub → 小工具上传 zip。上传后依次在**创服平台模拟器**、**Android 真机扫码**、**iOS 真机扫码**验证同一个包。以下只在本地浏览器和接口桩里验证过，**真机未实测**：Storage、保存到相册、发笔记、评论区草稿、在输入框里粘贴；Chrome 61 / Android 8.1 上的兼容性只做了静态检查；性能未实测。

建议类目：「学习知识」，次选「娱乐测试」（见 design.md §9）。

## 已知限制

- 数据：出生地、性别比、寿命、逐岁死亡概率、生育率来自联合国 WPP 2024（19 个国家，约占全球出生 58%）；中国的城镇化、大学、初婚年龄来自统计公报摘录；其他国家的城镇和大学比例、收入、花销、健康系数是模型参数。
- 起点码只能防输错，挡不住读源码伪造，朋友间娱乐够用。
