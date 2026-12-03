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
items = [("配送费", "fee"), ("佣金（10%×成交价；小件 7,000，大件 8,000）", "commission"), ("= 收入", "revenue"),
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

# ===========================================================================
# v0.2 追加
# ===========================================================================
PL = replace(P, **M.ITEM_PRESETS["large"])
LMODES = ("p2p", "batch", "fixed", "event", "event_self")


def cost_ex(u):
    return u["revenue"] - u["contribution"]  # 不含获客的每单总成本


h("9. 大件（200–250 サイズ，两人作业）每单总成本（不含获客，円）：对照 たのメル便 200 ¥5,000 / 250 ¥8,600")
L.append("集中流通日两列的“日订单”= 当天在一栋楼集中取货的件数。交接点不适用于大件（用户无法自己搬运），故不列。")
rows = []
for D in (10, 20, 40, 80):
    for tw in (3, 9):
        q = replace(PL, orders_per_day=float(D), tw_hours=float(tw), fixed_tw_hours=float(min(tw, 4.5)))
        rows.append([D, f"{tw}h"] + [n0(cost_ex(M.unit_economics(m, q))) for m in LMODES])
table(["日订单", "时间窗"] + [M.MODE_LABEL[m] for m in LMODES], rows)

h("10. 大件每单拆解（批量，日订单 40，时间窗 3h，配送费 5,000）")
q = replace(PL, orders_per_day=40.0)
u = M.unit_economics("batch", q)
table(["项目", "円/单"], [[name, n0(u[k])] for name, k in items if k in u])

h("11. 大件：每单贡献（不含获客）与城市盈亏平衡日订单（批量，6km²，3h）")
L.append("单元格：@40 单每单贡献 ／ 城市平衡日订单（单/km²/日）。每单获客 = 每人获客 × 2 ÷ 2.5。")
rows = []
for c in (0, 120, 400, 1600):
    r = [f"{c:,}"]
    for f in (5000, 6000, 7000, 8600):
        qq = replace(PL, fee_batch=float(f), cac_per_user=c * 2.5 / 2)
        uu = M.unit_economics("batch", replace(qq, orders_per_day=40.0))
        be = M.breakeven("batch", qq, "profit_month")
        r.append(f"{n0(uu['contribution'])} ／ " + ("—" if be is None else f"{be:.0f}（{be / P.area_km2:.1f}）"))
    rows.append(r)
table(["每单获客\\配送费", "5,000", "6,000", "7,000", "8,600"], rows)

h("12. 大件：使每单贡献 ≥ 0 的最低配送费（批量，円）—— 日订单 × 时间窗")
rows = []
for D in (5, 10, 20, 40, 80):
    r = [D]
    for tw in (2, 3, 4, 9):
        qq = replace(PL, orders_per_day=float(D), tw_hours=float(tw))
        r.append(n0(M.required_fee("batch", qq, "contribution")))
    rows.append(r)
table(["日订单（6km²）\\时间窗", "2h", "3h", "4h", "9h"], rows)

h("13. 集中流通日：每单总成本（不含获客，円）随集中件数 N 的变化（时间窗 9h）")
L.append("对照列：同样件数、用普通批量取送（卖家分散）时的每单成本。")
rows = []
for lab, base_p in (("小件", replace(P, tw_hours=9.0)), ("大件", replace(PL, tw_hours=9.0))):
    for N in (15, 30, 50):
        q = replace(base_p, orders_per_day=float(N))
        ue, us_, ub = (M.unit_economics(m, q) for m in ("event", "event_self", "batch"))
        rows.append([lab, N, n0(cost_ex(ue)), f"{ue['orders_per_vehicle']:.0f}", n0(cost_ex(us_)), n0(cost_ex(ub)),
                     n0(ue["contribution"]), n0(us_["contribution"])])
table(["物品", "N 件", "分散送达 每单成本", "单车日件数", "买家自提 每单成本", "普通批量 每单成本",
       "分散送达 每单贡献", "自提 每单贡献"], rows)
L.append(f"\n定价假设：小件 分散送达 {P.fee_event:,.0f} / 自提 {P.fee_event_self:,.0f}；"
         f"大件 分散送达 {PL.fee_event:,.0f} / 自提 {PL.fee_event_self:,.0f}（均为假设）。")

h("14. 低获客情景（物业/搬家公司/楼栋合作渠道，每人获客 0–300 円）：城市盈亏平衡日订单")
L.append("单元格：城市平衡日订单（单/km²/日）；— 表示 2,000 单/日以内无法平衡。固定成本 95 万円/月。")
rows = []
cases = [("小件·批量 运费 2,500", P, "batch", dict(fee_batch=2500.0)),
         ("小件·批量 运费 3,000", P, "batch", dict(fee_batch=3000.0)),
         ("小件·集中流通日 分散送达 1,800", P, "event", dict(tw_hours=9.0)),
         ("小件·集中流通日 自提 800", P, "event_self", dict()),
         ("大件·批量 运费 5,000", PL, "batch", dict()),
         ("大件·批量 运费 6,000", PL, "batch", dict(fee_batch=6000.0)),
         ("大件·集中流通日 分散送达 4,000", PL, "event", dict(tw_hours=9.0)),
         ("大件·集中流通日 自提 1,500", PL, "event_self", dict())]
for lab, bp, m, kw in cases:
    r = [lab]
    for c in (0, 150, 300, 2000):
        be = M.breakeven(m, replace(bp, cac_per_user=float(c), **kw), "profit_month")
        r.append("—" if be is None else f"{be:.0f}（{be / P.area_km2:.1f}）")
    rows.append(r)
table(["方案", "获客 0", "150", "300", "2,000（基准）"], rows)
L.append("注：集中流通日的“日订单”需要理解为“每个工作日都有一场 N 件的集中日”，这在搬家季以外很难做到；"
         "更现实的是每月几场，此时固定成本要由其他业务分摊。")

h("15. 历史价格锚点：ジモティー便（2020-08～2021-09，同日一次完成、不拼单）vs 模型的点对点成本")
L.append("ジモティー便价目（2021-06-30 改定，基本料金）：5km 内 ¥1,500（≤10kg）/ ¥2,000（≤30kg）；10km 内 ¥3,000 / ¥3,500；"
         "室内搬出/搬入各 +¥500 / ¥1,000；无电梯每层 +¥100 / ¥200。来源：https://jmty.jp/about/delivery_service （A 组已核原文）。")
rows = []
for km_, price in ((5, "1,500–2,000"), (10, "3,000–3,500")):
    for tw in (9, 3):
        q = replace(P, p2p_trip_km=float(km_), tw_hours=float(tw), orders_per_day=20.0)
        uu = M.unit_economics("p2p", q)
        rows.append([f"{km_}km", f"{tw}h", price, n0(uu["driver_vehicle"]), n0(cost_ex(uu)), uu["max_orders_per_vehicle"]])
table(["距离", "时间窗", "ジモティー便 价格", "模型 司机车辆/单", "模型 每单总成本（不含获客）", "单车日上限"], rows)
L.append("【推测】按本模型的成本假设，ジモティー便的价格连一车一单的司机车辆成本都覆盖不了（另加室内搬运、楼层费也不够），"
         "这与它约一年后终止的事实相符；终止原因未经查证（见 A 组）。它的合作承运商可能以“顺路 / 空闲时段”方式接单，"
         "实际成本可能低于本模型。")

# ===========================================================================
# v0.2b：时间换密度（固定线路日，覆盖 12–24km²，用户等待 1–2 周）
# ===========================================================================
h("16. 时间换密度：每周 / 每两周一个线路日，覆盖 12–24km²（大件，两人作业，时间窗为上午/下午 4.5h）")
L.append("需求输入：A 组自上而下估算（research/ida-market-a 的 01_market_research.md §8，**模型估算，非观测**），"
         "湾岸 6km² 的大件二手需求：中值 1.3 单/日（全年日均，日历日）、3 月 2.6、高值 11.5。"
         "线路日订单 N = 需求 ×（面积/6）× 周期天数；每月线路日 = 30/周期。所有订单在当天以 4.5h 窗完成（多车并行）。")
L.append("每单获客分摊 = 每人获客 × 2 ÷ 2.5。“可承担固定成本”= 每月扣获客后的贡献合计，即固定成本压到这个数以下才不亏。")


def route_day(d6, area, cycle, fee, cac_user, bp=PL):
    N = d6 * area / 6 * cycle
    q = replace(bp, area_km2=float(area), orders_per_day=max(N, 1.0), tw_hours=4.5, fee_batch=float(fee),
                cac_per_user=float(cac_user))
    u = M.unit_economics("batch", q)
    days = 30 / cycle
    per_day = u["contribution_after_cac"] * N
    return N, u, days, per_day * days, per_day


rows = []
for dl, d6 in (("中值 1.3", 1.3), ("3 月 2.6", 2.6), ("高值 11.5", 11.5)):
    for area in (12, 24):
        for cycle in (7, 14):
            N, u, days, month, per_day = route_day(d6, area, cycle, 6000, 150)
            _, u2, _, month2, _ = route_day(d6, area, cycle, 8600, 150)
            _, u3, _, month3, _ = route_day(d6, area, cycle, 6000, 2000)
            rows.append([dl, area, f"{cycle} 天", f"{N:.0f}", f"{u['vehicles']}", f"{N / u['vehicles']:.1f}",
                         n0(cost_ex(u)), n0(u["contribution"]), n0(month), n0(month2), n0(month3)])
table(["需求/日/6km²", "面积 km²", "周期", "线路日订单 N", "当天车辆", "单车单数", "每单总成本",
       "每单贡献 @6,000", "可承担固定成本/月 @6,000 低获客", "@8,600 低获客", "@6,000 基准获客"], rows)
L.append("“单车单数”≈ 停靠数 / 2；大件两人作业时，每车一天约 6–8 单（12–16 站）。按简报的 20–40 站/日，一车 10–20 单只对小件成立。")

h("17. 覆盖固定成本需要多少个线路日（大件，运费 6,000 / 8,600，低获客 150 円/人）")
L.append("每个线路日的扣获客贡献 = 每单扣获客贡献 × N。所需线路日/月 = 固定成本 ÷ 每个线路日的贡献；"
         "一个社区群（12–24km²）每月只能提供 30/周期 个线路日，不足部分要靠复制到更多社区群（每群另需获客和运营）。")
rows = []
for fee in (6000, 8600):
    for d6 in (1.3, 2.6, 11.5):
        for area, cycle in ((12, 7), (24, 14)):
            N, u, days, month, per_day = route_day(d6, area, cycle, fee, 150)
            need = lambda F: "—" if per_day <= 0 else f"{F / per_day:.1f}"
            clusters = lambda F: "—" if month <= 0 else f"{F / month:.1f}"
            rows.append([f"{fee:,}", d6, f"{area}km²/{cycle}天", f"{N:.0f}", n0(per_day), need(950000), need(300000),
                         need(100000), clusters(950000), clusters(300000), clusters(100000)])
table(["运费", "需求", "区域/周期", "N", "每线路日贡献", "线路日数 @95万", "@30万", "@10万",
       "社区群数 @95万", "@30万", "@10万"], rows)
L.append("固定成本档位（假设）：95 万＝运营负责人 + 兼职客服 + 软件等（v0.1 基准）；30 万＝创始人兼运营（不计创始人工资）+ 外包承运"
         " + 兼职客服 10 万 + 软件/保险 5 万 + 其他；10 万＝只有软件、保险、通信，创始人无薪、客服自己做。")
L.append("注意：等待 1–2 周会降低转化率（未建模）；一个社区群固定周期，买家集中在线路日前下单，送达时间窗仍需要用户在家。")

open(os.path.join(OUT, "key_tables.md"), "w").write("\n".join(L) + "\n")
print("\n".join(L))
