"""生成 README 引用的关键表格 → outputs/key_tables.md（模型结果，非真实运营数据）。
用法：python analysis.py
"""
import os
from dataclasses import replace

import model as M

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "outputs")
os.makedirs(OUT, exist_ok=True)
P = M.Params()
L = []


def h(t):
    L.extend(["", f"## {t}", ""])


def table(head, rows):
    L.append("| " + " | ".join(head) + " |")
    L.append("|" + "---|" * len(head))
    for r in rows:
        L.append("| " + " | ".join(str(x) for x in r) + " |")


def n0(x):
    return "—" if x is None else f"{x:,.0f}"


L.append("# 关键表格（model.py 生成；参数假设下的模型结果，不是真实运营数据）")
L.append(f"\n基准：服务区 {P.area_km2} km²（东京湾岸量级），时间窗 {P.tw_hours}h，其余参数见 assumptions.md。")

# 1. 每单瀑布
h("1. 每单收支拆解（基准，日订单 40，各模式按各自定价）")
q = replace(P, orders_per_day=40)
items = [("配送费", "fee"), ("佣金（10%×7,000）", "commission"), ("= 收入", "revenue"),
         ("司机+车辆+燃料", "driver_vehicle"), ("停车（付费+罚单期望）；交接点含手续费 400", "v_stop_cash"), ("支付手续费", "v_payment"),
         ("保险+赔付", "v_insurance"), ("客服", "v_cs"), ("上门失败", "v_failed"), ("排线后取消", "v_late_cancel"),
         ("两人搬运", "v_helper"), ("跨片区中转", "v_cross_zone"), ("= 每单贡献（不含获客）", "contribution"),
         ("获客分摊（2,000×2/2.5）", "cac_per_order"), ("= 扣获客后", "contribution_after_cac"),
         ("单车日完成单（上限）", "max_orders_per_vehicle"), ("每单耗时（分）", "min_per_order")]
us = {m: M.unit_economics(m, q) for m in M.MODES}
table(["项目（円/单）"] + [M.MODE_LABEL[m] for m in M.MODES],
      [[name] + [n0(us[m][k]) for m in M.MODES] for name, k in items])

# 2. 同价对比
h("2. 同一配送费（2,500 円）下的每单成本对比（日订单 40）")
rows = []
for m in M.MODES:
    qq = replace(q, **{f"fee_{m}": 2500.0})
    u = M.unit_economics(m, qq)
    rows.append([M.MODE_LABEL[m], n0(u["revenue"] - u["contribution"]), n0(u["driver_vehicle"]), n0(u["contribution"]),
                 n0(u["contribution_after_cac"])])
table(["模式", "每单总成本（不含获客）", "其中司机车辆", "每单贡献", "扣获客后"], rows)

# 3. 密度 × 时间窗
for m in ("batch", "fixed"):
    h(f"3{'a' if m == 'batch' else 'b'}. 每单贡献（不含获客）：日订单 × 时间窗 — {M.MODE_LABEL[m]}（配送费 {P.fee(m):,.0f}）")
    g = M.grid(m, P)
    table(["日订单（6km²）\\时间窗"] + [f"{t}h" for t in (1.5, 2, 3, 4, 6, 8)], [[r[0]] + [n0(x) for x in r[1:]] for r in g])

# 4. 城市盈亏平衡：运费 × 每单获客
h("4. 城市月度盈亏平衡所需日订单（批量模式，6km²，时间窗 3h，固定成本 95 万円/月）")
L.append("单元格 = 使“每单贡献×订单 − 获客 − 固定成本 ≥ 0”的最小日订单（括号内为 单/km²/日）；— 表示 2,000 单/日以内无法平衡。")
fees = (2000, 2500, 3000, 3500, 4000)
cacs = (0, 400, 800, 1600)
rows = []
for c in cacs:
    r = [f"{c:,}"]
    for f in fees:
        # 通过 lifetime 调整每单获客分摊
        qq = replace(P, fee_batch=float(f), cac_per_user=c * P.lifetime_orders_per_user / P.sides_per_order)
        be = M.breakeven("batch", qq, "profit_month")
        r.append("—" if be is None else f"{be:.0f}（{be / P.area_km2:.1f}）")
    rows.append(r)
table(["每单获客分摊\\配送费"] + [f"{f:,}" for f in fees], rows)

h("5. 同上，但时间窗不同（配送费 3,000，每单获客 400）")
rows = []
for tw in (2, 3, 4, 8):
    qq = replace(P, fee_batch=3000.0, tw_hours=float(tw), cac_per_user=400 * P.lifetime_orders_per_user / 2)
    be = M.breakeven("batch", qq, "profit_month")
    u = M.unit_economics("batch", replace(qq, orders_per_day=40))
    rows.append([f"{tw}h", "—" if be is None else f"{be:.0f}（{be / P.area_km2:.1f}）", n0(u["contribution"]),
                 f"{u['max_orders_per_vehicle']}"])
table(["时间窗", "城市平衡日订单（单/km²）", "@40 单每单贡献", "单车日上限"], rows)

# 6. 情景
h("6. 三种情景（各模式按自身定价；平衡点为服务区日订单）")
rows = []
for s, kw in M.SCENARIOS.items():
    qq = replace(P, **kw)
    for m in M.MODES:
        u = M.unit_economics(m, replace(qq, orders_per_day=40))
        rows.append([s, M.MODE_LABEL[m], n0(u["contribution"]), n0(u["contribution_after_cac"]),
                     n0(M.required_fee(m, replace(qq, orders_per_day=40))),
                     n0(M.breakeven(m, qq, "contribution")), n0(M.breakeven(m, qq, "contribution_after_cac")),
                     n0(M.breakeven(m, qq, "profit_month"))])
table(["情景", "模式", "@40 每单贡献", "@40 扣获客", "扣获客保本所需运费", "贡献≥0 日订单", "扣获客≥0 日订单",
       "城市平衡日订单"], rows)

# 7. 城市差异
h("7. 城市/季节差异（批量模式，日订单 40，配送费 2,500）")
rows = []
for c, kw in M.CITY_PRESETS.items():
    qq = replace(P, orders_per_day=40, **kw)
    u = M.unit_economics("batch", qq)
    rows.append([c, u["max_orders_per_vehicle"], f"{u['min_per_order']:.0f}", n0(u["driver_vehicle"]),
                 n0(u["contribution"])])
table(["预设", "单车日上限", "每单耗时（分）", "司机车辆/单", "每单贡献"], rows)

# 8. 敏感性
h("8. 敏感性（批量模式，日订单 30，每单贡献，按影响幅度排序）")
table(["参数", "低值", "→贡献", "高值", "→贡献"],
      [[r["desc"], r["low"], n0(r["at_low"]), r["high"], n0(r["at_high"])] for r in M.tornado("batch", P)])

open(os.path.join(OUT, "key_tables.md"), "w").write("\n".join(L) + "\n")
print("\n".join(L))
