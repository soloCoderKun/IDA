"""从联合国《世界人口展望 2024》（WPP 2024）生成原型用的离线数据子集。

数据来源：UN DESA 人口司 WPP 2024，经官方 R 包 wpp2024（v1.1-3，作者 United Nations Population Division）
发布的数据文件：https://github.com/PPgp/wpp2024 （data/e01dt.rda、misc1dt.rda、tfr1dt.rda、
sexRatio1dt.rda、mx1dt.rda）。许可：CC BY 3.0 IGO，使用时须注明出处。

用法（需要 pip install rdata pandas）：
    python build_wpp_subset.py <放 .rda 文件的目录> > wpp2024_subset.json

输出：所选国家2023 年（WPP 2024 估计值的最后一年）的出生数、出生性别比、总和生育率、分性别出生时预期寿命，
以及分性别、0–100 岁逐岁的年死亡概率 qx（由 mx 换算，单位：十万分之一）。
"""
import json
import sys

import rdata

YEAR = 2023  # 估计值的最后一年（2024 起为预测）
# M49 代码 → 中文名。原型选取：出生数较多的国家 + 各大洲代表；名称为人工维护。
COUNTRIES = {
    156: "中国", 356: "印度", 566: "尼日利亚", 586: "巴基斯坦", 360: "印度尼西亚",
    231: "埃塞俄比亚", 840: "美国", 76: "巴西", 50: "孟加拉国", 818: "埃及",
    608: "菲律宾", 484: "墨西哥", 704: "越南", 392: "日本", 276: "德国",
    250: "法国", 404: "肯尼亚", 620: "葡萄牙", 152: "智利", 900: "世界",
}


def load(path, name):
    return list(rdata.read_rda(f"{path}/{name}.rda").values())[0]


def qx_from_mx(mx, age):
    # 单岁组：q = m / (1 + (1 - a) m)，a 取 0.5；0 岁取 a = 0.1（婴儿死亡集中在出生后不久）
    a = 0.1 if age == 0 else 0.5
    return min(1.0, mx / (1 + (1 - a) * mx))


def main(path):
    e0 = load(path, "e01dt")
    misc = load(path, "misc1dt")
    tfr = load(path, "tfr1dt")
    srb = load(path, "sexRatio1dt")
    mx = load(path, "mx1dt")
    out = {"source": "UN DESA Population Division, World Population Prospects 2024 (wpp2024 R package v1.1-3), CC BY 3.0 IGO",
           "year": YEAR, "countries": []}
    for code, name in COUNTRIES.items():
        def one(df, col):
            row = df[(df.country_code.astype(int) == code) & (df.year.astype(int) == YEAR)]
            return float(row[col].iloc[0])
        m = mx[(mx.country_code.astype(int) == code) & (mx.year.astype(int) == YEAR)].sort_values("age")
        qm = [round(qx_from_mx(float(v), int(a)) * 1e5) for a, v in zip(m.age, m.mxM)][:101]
        qf = [round(qx_from_mx(float(v), int(a)) * 1e5) for a, v in zip(m.age, m.mxF)][:101]
        out["countries"].append({
            "code": code, "name": name,
            "births": round(one(misc, "births")),  # 千人
            "srb": round(one(srb, "srb"), 3),
            "tfr": round(one(tfr, "tfr"), 2),
            "e0": [round(one(e0, "e0M"), 1), round(one(e0, "e0F"), 1)],
            "qx": [qm, qf],
        })
    json.dump(out, sys.stdout, ensure_ascii=False, separators=(",", ":"))


if __name__ == "__main__":
    main(sys.argv[1])
