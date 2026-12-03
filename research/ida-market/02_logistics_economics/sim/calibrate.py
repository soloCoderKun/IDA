"""用模拟结果校准 model.py 的路线效率参数，并输出“模型 vs 模拟”对照表。
【合成数据模拟，不代表真实运营】

做法：对每个模拟场景，用 model.py 在相同条件（面积、日订单、时间窗、车库距离、每次停靠作业时间）下
预测“每单车辆成本”（司机含车 + 燃料 + 停车），与模拟（OR-Tools、点对点贪心）比较；
对 pd_factor、tw_alpha、tw_wait_beta、p2p_wait_beta、p2p_deadhead_ratio 做网格搜索，使平均绝对百分比误差最小。
用法：python sim/calibrate.py
"""
import csv
import itertools
import os
import statistics as st
import sys
from dataclasses import replace

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.dirname(HERE))
from simulate import AREAS, DEPOT, FIXED_ZONES, ITEMS, SimParams, hav_km  # noqa: E402
import model  # noqa: E402

sp = SimParams()
rows = list(csv.DictReader(open(os.path.join(HERE, "results", "runs.csv"))))
for r in rows:
    for k, v in r.items():
        try:
            r[k] = float(v)
        except ValueError:
            pass

# 模拟中每次停靠的平均作业时间（不含找车位）
svc_mean = sum(pr * base for _, pr, _, base in ITEMS) + sp.tower_share * sp.tower_extra_min

groups = {}
for r in rows:
    if r["method"] in ("ortools", "p2p"):
        groups.setdefault((r["scenario"], r["orders"], r["tw_h"], r["method"]), []).append(r)
cases = []
for (sc, n, tw, m), g in groups.items():
    zones = list(AREAS) if sc == "batch" else FIXED_ZONES
    dep = st.mean(hav_km(DEPOT, AREAS[z]) for z in zones) * sp.circuity
    cases.append(dict(scenario=sc, n=n, tw=tw, method=m, area=g[0]["area_km2"], depot=dep,
                      sim_cost=st.mean(x["cost_per_order"] for x in g),
                      sim_opv=st.mean(x["orders_per_vehicle"] for x in g),
                      served=st.mean(x["served"] for x in g)))

base = replace(model.Params(), service_min=svc_mean, park_min=sp.park_min, circuity=sp.circuity,
               speed_kmh=sp.speed_kmh, capacity_m3=sp.capacity_m3, driver_min_hours=4.0,
               shift_hours=9.0, break_hours=1.0)


def predict(c, q):
    mode = "batch" if c["method"] == "ortools" else "p2p"
    tw = 9.0 if c["tw"] >= 8 else c["tw"]
    qq = replace(q, area_km2=c["area"], orders_per_day=c["served"], tw_hours=tw, depot_km=c["depot"])
    u = model.unit_economics(mode, qq)
    return u["driver_vehicle"] + u["v_stop_cash"], u["orders_per_vehicle"]


def err(q, method):
    es = [abs(predict(c, q)[0] / c["sim_cost"] - 1) for c in cases if c["method"] == method]
    return st.mean(es)


best_b = min(((err(replace(base, pd_factor=pd, tw_alpha=al, tw_wait_beta=wb), "ortools"), pd, al, wb)
              for pd, al, wb in itertools.product([1.0, 1.2, 1.43, 1.6, 1.8, 2.0], [0, 1, 2, 3.6, 5],
                                                  [0, 6, 12, 20, 30])))
best_p = min(((err(replace(base, p2p_wait_beta=pw, p2p_deadhead_ratio=dr), "p2p"), pw, dr)
              for pw, dr in itertools.product([0, 20, 40, 60, 90, 120], [0.4, 0.6, 0.8, 1.0, 1.3, 1.6])))
print(f"批量(OR-Tools)：pd_factor={best_b[1]}, tw_alpha={best_b[2]}, tw_wait_beta={best_b[3]}，MAPE={best_b[0]:.1%}")
print(f"点对点：p2p_wait_beta={best_p[1]}, p2p_deadhead_ratio={best_p[2]}，MAPE={best_p[0]:.1%}")

q = replace(base, pd_factor=best_b[1], tw_alpha=best_b[2], tw_wait_beta=best_b[3],
            p2p_wait_beta=best_p[1], p2p_deadhead_ratio=best_p[2])
lines = ["# 模型 vs 模拟（每单车辆成本，円）", "",
         "**合成数据模拟，不代表真实运营。** 校准后参数：" +
         f"pd_factor={best_b[1]}, tw_alpha={best_b[2]}, tw_wait_beta={best_b[3]}, "
         f"p2p_wait_beta={best_p[1]}, p2p_deadhead_ratio={best_p[2]}；"
         f"平均绝对误差：批量 {best_b[0]:.0%}，点对点 {best_p[0]:.0%}。", "",
         "| 场景 | 日订单 | 时间窗 | 方法 | 模拟 每单成本 | 模型 每单成本 | 模拟 单车日完成 | 模型 单车日完成 |",
         "|---|---|---|---|---|---|---|---|"]
for c in sorted(cases, key=lambda c: (c["scenario"], c["method"], c["n"], c["tw"])):
    pc, po = predict(c, q)
    lines.append(f"| {c['scenario']} | {c['n']:.0f} | {c['tw']}h | {c['method']} | {c['sim_cost']:,.0f} | {pc:,.0f} | "
                 f"{c['sim_opv']:.1f} | {po:.1f} |")
open(os.path.join(HERE, "results", "calibration.md"), "w").write("\n".join(lines) + "\n")
print("\n".join(lines))
