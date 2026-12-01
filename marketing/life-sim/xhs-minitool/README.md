# 人生假如 · 小红书「小工具」离线版

> **本分支 `marketing/life-sim-cn` 是「中国版」**：为过审核单独做的一版，只在中国出生（32 座城市 + 10 类乡村）。和全球版（分支 `marketing/life-sim`）的区别：
> - 出生地只有中国；`data.js` 只保留中国的联合国逐岁死亡概率；去掉全球对照和各国生育率对照，改为「2025 年中国出生人口约 792 万（国家统计局）」。
> - 定制里去掉「特别的起点」（福利院、留守、单亲）和国家选择，只选中国的城市或乡村。
> - 「要不要孩子」的第三个选项改为「两个人的日子也很好」。
> - zip 约 454 KB，官方审计 PASS（0 warning），离线走查通过。上传场景建议选「休闲玩法」。

> - **v1.3 保守版（按总控转达的审核方向）**：去掉福利院、留守、单亲相关的全部文字；寿命只按 60 岁以后的生命表抽样，结局统一写「这段旅程慢慢走到了终点」，不写原因；生病改为「体检提醒」，没有住院、治疗、欠债、灾害（台风等）、收成不好、攀比类事件；家境用「节俭 / 精打细算 / 平稳 / 宽裕 / 不错」；去掉「三十岁不用为钱发愁」；五个维度改为文字描述（如「身体：很好」），不出现数值条；「回放」改称「一生回忆」，「档案卡」改称「记录」；在升学、进城、恋爱、体检、退休等节点标注数据来源；包内不再含其他国家和地区的文字。

纯前端、完全不联网的离线 H5，按官方 Skill **minitool-zip-builder 1.11.1** 和在线文档（2026-11-25 更新）的规范制作。设计见 [../design.md](../design.md)（§14 为当前版本）。

## 文件

| 路径 | 说明 |
| --- | --- |
| `src/index.html` | 入口；JS 执行前就能看到标题、场景框和首屏文字 |
| `src/style.css` | 样式（Chrome 61 基线：不用 aspect-ratio、flex gap、inset；`max()`、`overflow-x:clip` 只作增强） |
| `src/data.js` | 联合国 WPP 2024：232 个国家和地区 2023 年的出生数、性别比、生育率、分性别预期寿命、0–100 岁逐岁死亡概率（约 218 KB），由 `../data/build_wpp_subset.py` 生成 |
| `src/app.js` | 全部逻辑：种子随机（mulberry32，不用 `Math.random`）、地域细节（中国 32 座城市 + 10 类乡村、30 多个国家和地区的专属细节、其余按区域和气候）、时间流、精力分配、五个维度、事件（57 张）、四季与天气、事件场景建筑、回放、档案卡、起点码、记录 |
| `src/music.js` | 配乐：WebAudio 现场合成的原创钢琴主旋律，按人生阶段换编制（房间 / 童年八音盒 / 青年拨弦 / 中年弦乐 / 晚年独奏 / 回放）；默认有音乐，第一次点击屏幕后开始，右上角可静音 |
| `src/platform.js` | 容器接口封装：Storage（9.46+）、保存到相册（9.42+）、发笔记、评论区草稿（9.49+）；每次调用先查版本和方法，失败只返回状态，不回退浏览器存储 |
| `src/fonts/` | 中文像素字体「俐方体 11 号」（Cubic 11，SIL OFL 1.1，未修改）+ Silkscreen 数字字体（OFL 1.1）；许可全文在 `fonts.css` 注释里 |
| `build.py` | 复制到 `dist/`、静态检查、打包 `renshengjiaru-minitool.zip`、生成网页预览用的单文件 `../prototype/relife.html` |
| `test.mjs` | 离线走查（file://，拦截一切网络请求）：装容器接口桩的手机走完一生，检查 Storage、相册、发笔记、评论区调用和重新打开后的记录恢复；不装接口的手机检查降级提示，并用第一台的起点码复现同一个出生 |
| `renshengjiaru-minitool.zip` | 上传用的包（`index.html` 在根目录） |

```bash
NODE_PATH=<装了 acorn 的 node_modules> python3 marketing/life-sim/xhs-minitool/build.py
python3 <minitool-zip-builder>/scripts/audit_artifact.py marketing/life-sim/xhs-minitool/dist
python3 <minitool-zip-builder>/scripts/audit_artifact.py marketing/life-sim/xhs-minitool/renshengjiaru-minitool.zip
node marketing/life-sim/xhs-minitool/test.mjs [截图目录]
```

当前结果：官方审计 `PASS: 10 file(s), 0 warning(s)`（目录和 zip 都是）；所有 JS 可按 ES2017 解析；离线走查通过；zip 约 550 KB。

## 容器能力的用法

| 功能 | 接口 | 不可用时 |
| --- | --- | --- |
| 记录（假如相册：最近 12 段人生的摘要和小图） | `setStorage` / `getStorage`（9.46+），键 `rjia_mt` | 只存内存，页脚提示「当前环境不能保存记录」 |
| 保存档案卡 / 今天卡（1080 × 1440 PNG） | `writeTempFile` → `saveImageToPhotosAlbum`（9.42+） | 提示截图保存 |
| 用这张图发笔记 | `postNote`（`photo_publish`） | 提示先保存图片 |
| 把起点码发到评论区（附档案卡） | `interactionOpenApi`（9.49+），调用后容器会关闭小工具 | 显示起点码，提示抄给朋友 |
| 起点码 | `RJ-XXXXX-XXXX`：32 位种子 + 愿望编号 + 校验位，Crockford base32；输入时不分大小写，忽略空格横杠，O/0、I/L/1 视为相同 | 定制的人生不出起点码 |

配乐用 WebAudio 合成，未在真机验证容器是否允许出声。

没有使用：剪贴板、浏览器存储、网络请求、Worker、MediaRecorder（录视频未在真机验证，先不放）、`share`（仅全屏容器可用）。

## 上传与验证

由账号本人在小红书创作服务平台 → Builder Hub → 小工具上传 zip。上传后依次在**创服平台模拟器**、**Android 真机扫码**、**iOS 真机扫码**验证同一个包。以下只在本地浏览器和接口桩里验证过，**真机未实测**：Storage、保存到相册、发笔记、评论区草稿、在输入框里粘贴；Chrome 61 / Android 8.1 上的兼容性只做了静态检查；性能未实测。

建议类目：「学习知识」，次选「娱乐测试」（见 design.md §9）。

## 已知限制

- 数据：出生地（232 个国家和地区，按出生数加权；科索沃、西撒哈拉、福克兰群岛、巴勒斯坦不纳入）、性别比、寿命、逐岁死亡概率、生育率来自联合国 WPP 2024；中国的城镇化、大学、初婚年龄来自统计公报摘录；其他国家的城镇和大学比例、收入、花销、健康系数是模型参数。
- 起点码只能防输错，挡不住读源码伪造，朋友间娱乐够用。
