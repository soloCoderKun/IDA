"""用模拟结果拟合 model.py 的路线效率参数，并输出“模型 vs 模拟”对照表。
注意：模型和模拟共用同一套假设（停靠时间、车速、绕行、停车），误差小只说明两者自洽，
**不代表与现实一致；真实数据点为 0**。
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
    if r["method"] in ("ortools", "p2p") and r["scenario"] in ("batch", "fixed"):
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
         "**合成数据模拟，不代表真实运营。** 拟合参数（与模拟自洽，未经真实验证）：" +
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


# ---------------------------------------------------------------------------
# v0.2：大件批量（拟合 cap_c）与集中流通日（只做对照，不再拟合）
# ---------------------------------------------------------------------------
from simulate import ITEMS_LARGE, LARGE_KW  # noqa: E402

svc_large = sum(pr * base for _, pr, _, base in ITEMS_LARGE) + sp.tower_share * LARGE_KW["tower_extra_min"]
vol_large = sum(pr * vol for _, pr, vol, _ in ITEMS_LARGE)
q2 = replace(q, **model.ITEM_PRESETS["large"])
q2 = replace(q2, service_min=svc_large, park_min=LARGE_KW["park_min"], avg_item_m3=vol_large,
             capacity_m3=LARGE_KW["capacity_m3"])
qe = replace(q, event_setup_min=0.0, event_item_min=6.0)
qe2 = replace(q2, event_setup_min=0.0, event_item_min=12.0)

g2 = {}
for r in rows:
    if r["scenario"] in ("large", "event", "event_large") and r["method"] in ("ortools", "greedy"):
        g2.setdefault((r["scenario"], r["orders"], r["tw_h"], r["method"]), []).append(r)


def pred2(sc, n, tw, qq):
    mode = "batch" if sc == "large" else "event"
    tw = 9.0 if tw >= 8 else tw
    dep = st.mean(hav_km(DEPOT, AREAS[z]) for z in AREAS) * sp.circuity
    qq = replace(qq, area_km2=g2[next(k for k in g2 if k[0] == sc)][0]["area_km2"], orders_per_day=n,
                 tw_hours=tw, depot_km=dep)
    u = model.unit_economics(mode, qq)
    return u["driver_vehicle"] + u["v_stop_cash"], u["orders_per_vehicle"]


best = None
for c in (0, 1, 2, 3, 4, 6, 8):
    qq = replace(q2, cap_c=c)
    e = st.mean(abs(pred2(sc, n, tw, qq)[0] / st.mean(x["cost_per_order"] for x in g) - 1)
                for (sc, n, tw, m), g in g2.items() if sc == "large" and m == "ortools")
    if best is None or e < best[0]:
        best = (e, c)
print(f"\n大件批量：cap_c={best[1]}，MAPE={best[0]:.1%}")
q2 = replace(q2, cap_c=best[1])
qe2 = replace(qe2, cap_c=best[1])
lines = ["", "## v0.2：大件批量与集中流通日（模型 vs 模拟）", "",
         f"大件批量拟合 cap_c={best[1]}（平均绝对误差 {best[0]:.0%}）；集中流通日不另行拟合（模拟未计到场准备时间）。", "",
         "| 场景 | 件数 | 时间窗 | 方法 | 模拟 每单成本 | 模型 每单成本 | 模拟 单车日完成 | 模型 单车日完成 |",
         "|---|---|---|---|---|---|---|---|"]
for (sc, n, tw, m), g in sorted(g2.items()):
    qq = q2 if sc == "large" else (qe2 if sc == "event_large" else qe)
    pc, po = pred2(sc, n, tw, qq)
    lines.append(f"| {sc} | {n:.0f} | {tw}h | {m} | {st.mean(x['cost_per_order'] for x in g):,.0f} | {pc:,.0f} | "
                 f"{st.mean(x['orders_per_vehicle'] for x in g):.1f} | {po:.1f} |")
with open(os.path.join(HERE, "results", "calibration.md"), "a") as f:
    f.write("\n".join(lines) + "\n")
print("\n".join(lines))
