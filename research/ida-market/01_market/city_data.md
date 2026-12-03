# 01_market / 四城市基础数据表

> **v0.2 注（2026-12-03）**：部分数字已核原文，并修正了一处数值，详见 `../01_market_research.md` 文首的核对表。本文件中与核对表冲突的数字，以核对表为准。

查询日期：2026-12-03。所有数据由研究 Agent A 经 WebSearch 收集。**本 session 网络只放行搜索引擎，stat.go.jp / e-stat / env.go.jp / 各市官网均无法直接打开，所以下表所有数字一律「仅见搜索摘录、未核原文」。** 标「二手源」的是非官方站点转述。标「计算」的比例是用摘录里的分子、分母自己算的，不是官方公布值。正式决策前必须回到原文核对。

## 一、东京都区部 / 东京都

| 指标 | 数值 | 年份 | 来源 | 备注 |
|---|---|---|---|---|
| 人口密度（区部） | 15,528.4 人/km²（速报） | 2020 国勢調査 | https://www.city.kawasaki.jp/170/cmsfiles/contents/0000130/130660/r02daitoshi.pdf | |
| 单独世帯比例（区部） | 2,786,593 / 5,208,438 ≈ **53.5%**（计算）；东京都整体 50.24% | 2020 | https://www.toukei.metro.tokyo.lg.jp/kokutyo/2020/kt20tf0004.pdf | |
| 共同住宅比例 | 东京都 71.6%（全国最高）；区部单独值查不到 | 2023 住宅・土地統計調査 | https://www.stat.go.jp/data/jyutaku/2023/pdf/kihon_gaiyou.pdf | |
| 借家比例 | 东京都：借家 48.9%，持ち家 44.7% | 2023 | https://www.toukei.metro.tokyo.lg.jp/jyutaku/2023/jt23tgaiyou.pdf | 区部：持ち家 41.0%（含不详），见下一个来源 |
| 区部持ち家率 | 41.0%（含不详）/ 44.1%（除不详） | 2023 | https://daiwakantei.co.jp/wp/uploads/2025/09/01a50e7ab2d4f8134dd676e8728cb8eb.pdf | 二手源 |
| 区部转入、转出、超过 | 转入 405,916；转出 347,112；超过 +58,804 | 2024 | https://www.stat.go.jp/data/idou/2024np/jissu/pdf/gaiyou.pdf 表15 | **已核原文** |
| 区级转入超过 | 中央区 +8,505；大田区 +6,767；足立区 +6,051；新宿区 −2,985 | 2024 | https://locashiru.info/ranking/net-migration/ | 二手源 |
| 粗大ゴミ（新宿区示例） | 椅子 400 円；双袖桌 3,200 円（2023-10 起） | 现行 | https://www.city.shinjuku.lg.jp/seikatsu/seikankyo03_001030.html | 23 区各区自定收费 |
| 江东区人口 | 544,781 人 / 299,785 世帯（平均约 1.8 人/世帯，计算） | 2026-11-01 住基 | https://www.city.koto.lg.jp/060305/kuse/profile/shokai/documents/20261102145710.pdf | 豊洲、有明的町丁目数据未取得 |
| 晴海フラッグ居住者 | 超过 11,200 人（2024-01 开始入居） | 2026-08-01 | https://www.toshiseibi.metro.tokyo.lg.jp/machizukuri/shigaichi_seibi/sensyumura/genjou | 东京都官方页摘录 |
| 中央区人口 | 192,008 人 / 109,189 世帯 | 2026-09-01 | https://www.city.chuo.lg.jp/kusei/statisticaldata/zinko/tyuuoukunozinkousetaisuu.html | |

## 二、大阪市

| 指标 | 数值 | 年份 | 来源 | 备注 |
|---|---|---|---|---|
| 人口密度 | 12,225.9 人/km²（速报） | 2020 | 川崎市大都市比較资料（同上） | |
| 人口 | 约 279 万人 | 2024 | https://www.city.osaka.lg.jp/keizaisenryaku/cmsfiles/contents/0000678/678153/01_osakakeizai2026.pdf | |
| 单独世帯比例 | 784,785 世帯，**53.6%** | 2020 | https://www.city.osaka.lg.jp/toshikeikaku/cmsfiles/contents/0000549/549394/R2kokusei-jinkou-gaiyou2.pdf | 同一资料还有一个 45.0%，口径不明 |
| 借家比例 | 借家 53.9%；持ち家 40.1% | 2023 | https://www.city.osaka.lg.jp/toshikeikaku/cmsfiles/contents/0000645/645639/R5zyuutyou-gaiyou.pdf | |
| 共同住宅比例 | 大阪市查不到；大阪府 57.4% | 2023 | https://www.pref.osaka.lg.jp/hodo/fumin/o040090/prs_51163.html | |
| 转入、转出、超过 | 转入 125,782；转出 109,692；超过 +16,090 | 2024 | https://www.stat.go.jp/data/idou/2024np/jissu/pdf/gaiyou.pdf 表15 | **已核原文** |
| 粗大ゴミ | 一般椅子 200 円；带旋转功能的椅子 400 円；无抽屉桌 400 円；带抽屉桌 1,000 円 | 现行 | https://dousuteru.jp/osaka/osaka/sodai/ | 二手源 |

## 三、福冈市

| 指标 | 数值 | 年份 | 来源 | 备注 |
|---|---|---|---|---|
| 人口 | 1,612,392（2025 年国调为 1,662,793） | 2020 | https://www.city.fukuoka.lg.jp/data/open/cnt/3/87005/1/r2_fukuokacity_gaiyou.pdf | |
| 人口密度 | 4,697 人/km² | 2020 速报 | https://www.city.fukuoka.lg.jp/data/open/cnt/3/84744/1/R2kokuchou_sokuhou.pdf | |
| 单独世帯比例 | **52.0%** | 2020 | 同上概要 | |
| 共同住宅比例 | 住在共同住宅的世帯 **78.4%**（21 大都市中最高） | 2020 | 同上；https://fukuoka-leapup.jp/biz/202311.17666 | |
| 持ち家率 | 36.3%（借家约 63.7%，推算） | 2020 | 同上 | |
| 转入、转出、超过 | 转入 75,718（计算）；转出 67,211；超过 +8,507 | 2024 | 同上，表15 | **已核原文** |
| 粗大ゴミ | 处理券 300 / 500 / 1,000 円；平桌 500 円；最短约一周收运 | 现行 | https://www.city.fukuoka.lg.jp/kankyo/kateigomi/life/katei-bunbetsu/sodaigomi.html | 品目价格来自二手源 |

## 四、札幌市

| 指标 | 数值 | 年份 | 来源 | 备注 |
|---|---|---|---|---|
| 人口 | 1,973,395 | 2020 | https://www.city.sapporo.jp/toukei/tokusyu/documents/r2kokutyou-kaisetsuhen.pdf | |
| 人口密度 | 约 1,760 人/km²（计算）；DID（人口集中地区）7,994 人/km² | 2020 | 同上 | |
| 单独世帯比例 | 422,160 / 969,161 = **43.6%**（计算） | 2020 | https://www.city.sapporo.jp/toukei/tokusyu/documents/r02kokutyoujinkougaiyou.pdf | |
| 借家比例 | 借家 47.2%；持ち家 49.4% | 2023 | https://www.city.sapporo.jp/toukei/tokusyu/documents/r05jyutaku.pdf | |
| 转入、转出、超过 | 转入 60,202；转出 49,372；超过 +10,830 | 2024 | 同上，表15 | **已核原文**；住基总人口 −1,250（仅摘录） |
| 大型ごみ | 双袖桌 1,300 円；其他桌 900 円；非接待用椅 200 円 | 现行 | https://www.city.sapporo.jp/seiso/gomi/oogatagomi_02.html | 椅子价格来自二手源 |
| 冬季 | 2022-02 中央区 24 小时降雪 60cm，创纪录；2025-12 北海道大雪，ヤマト、佐川、邮政出现延误或暂停收件 | — | https://netshop.impress.co.jp/n/2025/12/16/15302 | |

## 五、全国：搬家季节性

| 指标 | 数值 | 来源 |
|---|---|---|
| 都道府县间移动者 | 2,523,249（2024 年） | https://www.stat.go.jp/data/idou/2024np/jissu/pdf/youyaku.pdf |
| 3 月都道府县间移动者 | 2024 年 499,786；2025 年 518,532；2026 年 528,163，约占全年 20%（计算） | https://www.stat.go.jp/data/idou/rireki/2603/pdf/gaikyou.pdf |
| 3 月搬家件数 | 约为平常月份的 2 倍；高峰期 3/23–4/7 | https://www.mlit.go.jp/report/press/jidosha04_hh_000353.html |
| 全国年度搬家件数 | 查不到官方推计 | — |

## 六、市场规模

| 指标 | 数值 | 来源 |
|---|---|---|
| 环境省 リユース市場規模（2024 年） | 3兆4,986億円，其中汽车 54.9%；电视、冰箱、洗衣机、空调合计 814 億円；电脑・周边 901 億円；家具单项查不到 | https://www.env.go.jp/content/000321557.pdf |
| 生活者リユース实施率 | 40.8%（过去 1 年） | 环境省ロードマップ（令和8年3月）摘录，https://www.env.go.jp/recycle/circul/reuse/ |
| リユース経済新聞推计（2024 年） | 3兆2,628億円（+4.5%） | https://www.recycle-tsushin.com/news/detail_11719.php |
| 经产省 CtoC-EC | 2兆5,269億円（2024 年） | https://www.meti.go.jp/press/2025/08/20250826005/20250826005.html |
| 城市别二手利用率 | 查不到 | — |

## 七、替代成本（卖家不卖时的处理费）

- 家电回收法 4 品目（电视、冰箱、洗衣机、空调）不能作为粗大ゴミ丢弃。电视回收费为 2,970 円（16 型以上）/ 1,870 円（15 型以下），加上搬运费合计约 4,300–5,700 円（以 Panasonic 示例）。来源：https://panasonic.jp/store/guide/recycle-charge.html
- 电脑显示器：带 PCリサイクルマーク的由厂商免费回收；无标识的约 4,400 円/台（二手源）。四市均不按粗大ゴミ收电脑。
