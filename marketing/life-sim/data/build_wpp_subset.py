"""从联合国《世界人口展望 2024》（WPP 2024）生成离线数据。

数据来源：UN DESA 人口司 WPP 2024，经官方 R 包 wpp2024（v1.1-3，作者 United Nations Population Division）
发布的数据文件：https://github.com/PPgp/wpp2024 （data/e01dt.rda、misc1dt.rda、tfr1dt.rda、
sexRatio1dt.rda、mx1dt.rda）。许可：CC BY 3.0 IGO，使用时须注明出处。

用法（需要 pip install rdata pandas）：
    python build_wpp_subset.py <放 .rda 文件的目录> <输出 data.js 路径>

输出 window.RJ_WPP = { source, year, world, c: [[code, 中文名, 区域, 气候, 出生数(千), 出生性别比, 总和生育率,
e0男, e0女, qx男[0..100], qx女[0..100]], ...] }，qx 为年死亡概率（由逐岁 mx 换算，单位：十万分之一）。
年份为 2023（WPP 2024 估计值的最后一年）。国家和地区名单与中文名见 countries_zh.py。
"""
import json
import os
import sys

import rdata

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from countries_zh import C, EXCLUDE  # noqa: E402

YEAR = 2023


def load(path, name):
    return list(rdata.read_rda(f"{path}/{name}.rda").values())[0]


def qx_from_mx(mx, age):
    a = 0.1 if age == 0 else 0.5  # 单岁组：q = m / (1 + (1 - a) m)；0 岁 a 取 0.1
    return min(1.0, mx / (1 + (1 - a) * mx))


def main(path, out_path):
    e0 = load(path, "e01dt"); misc = load(path, "misc1dt"); tfr = load(path, "tfr1dt")
    srb = load(path, "sexRatio1dt"); mx = load(path, "mx1dt")
    def yr(df): return df[df.year.astype(int) == YEAR].set_index(df[df.year.astype(int) == YEAR].country_code.astype(int))
    e0, misc, tfr, srb = yr(e0), yr(misc), yr(tfr), yr(srb)
    mx = mx[mx.year.astype(int) == YEAR]
    mxg = {int(k): g.sort_values("age") for k, g in mx.groupby(mx.country_code.astype(int))}
    rows, missing = [], []
    for code in sorted(misc.index):
        if code >= 900 or code in EXCLUDE:
            continue
        if code not in C:
            missing.append(code); continue
        name, region, biome = C[code]
        g = mxg[code]
        qm = [round(qx_from_mx(float(v), int(a)) * 1e5) for a, v in zip(g.age, g.mxM)][:101]
        qf = [round(qx_from_mx(float(v), int(a)) * 1e5) for a, v in zip(g.age, g.mxF)][:101]
        rows.append([code, name, region, biome, round(float(misc.loc[code, "births"]), 1), round(float(srb.loc[code, "srb"]), 3),
                     round(float(tfr.loc[code, "tfr"]), 2), round(float(e0.loc[code, "e0M"]), 1), round(float(e0.loc[code, "e0F"]), 1), qm, qf])
    w = 900
    out = {"source": "UN DESA Population Division, World Population Prospects 2024 (wpp2024 R package v1.1-3), CC BY 3.0 IGO",
           "year": YEAR, "world": {"births": round(float(misc.loc[w, "births"])), "e0": [round(float(e0.loc[w, "e0M"]), 1), round(float(e0.loc[w, "e0F"]), 1)], "tfr": round(float(tfr.loc[w, "tfr"]), 2)},
           "c": rows}
    with open(out_path, "w", encoding="utf-8") as f:
        f.write("/* 联合国人口司《世界人口展望 2024》，2023 年估计值；CC BY 3.0 IGO。由 marketing/life-sim/data/build_wpp_subset.py 生成。 */\n")
        f.write("window.RJ_WPP=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print(len(rows), "个国家和地区；缺中文名：", missing)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
