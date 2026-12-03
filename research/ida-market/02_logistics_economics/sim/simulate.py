"""合成订单的一日取送路线模拟（东京湾岸）

【合成数据模拟，不代表真实运营】
订单、坐标、物品、作业时间和时间窗都是随机生成的；町丁目中心坐标是近似值。

比较三种调度方法：
  p2p     人工基线 1：每辆车一次只装一单（取货后直接送货），按“最早可开始”贪心派单
  greedy  人工基线 2：按时间窗开始顺序逐单做“最便宜插入”，满足取送先后、容量、时间窗、工时
  ortools 带约束的 PDPTW（OR-Tools Routing）：取货先于送货且同车、容量、服务时间、时间窗、
          每车工时上限；目标 = 车辆固定成本 + 工时 + 燃料；无法服务的订单以高罚金丢弃

用法：python sim/simulate.py [--quick]
输出：sim/results/runs.csv、sim/results/summary.md、sim/params.json
"""
from __future__ import annotations

import argparse
import csv
import json
import math
import os
import random
import statistics as st
from dataclasses import asdict, dataclass

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "results")

# 近似中心坐标（手工取值，仅用于生成合成点，不对应具体住址）
AREAS = {
    "豊洲": (35.6549, 139.7963), "東雲": (35.6418, 139.8048), "有明": (35.6340, 139.7930),
    "晴海": (35.6560, 139.7820), "勝どき": (35.6590, 139.7770), "月島": (35.6640, 139.7820),
}
DEPOT = (35.6470, 139.8110)  # 辰巳附近（假设的车辆出发点）

ITEMS = [  # 名称, 概率, 体积 m3, 基础作业分钟
    ("办公椅", 0.30, 0.35, 9),
    ("显示器", 0.25, 0.08, 6),
    ("小桌子", 0.20, 0.30, 9),
    ("小家电", 0.25, 0.15, 7),
]


# v0.2 大件（200–250 サイズ）：两人作业，基础作业更久【假设】
ITEMS_LARGE = [
    ("中型书桌", 0.30, 0.45, 14),
    ("书架/柜", 0.25, 0.40, 14),
    ("拆件床架", 0.25, 0.50, 16),
    ("电视柜", 0.20, 0.35, 12),
]
EVENT_LOC = AREAS["豊洲"]  # 集中流通日的楼栋（合成）


@dataclass
class SimParams:
    speed_kmh: float = 18.0
    circuity: float = 1.35
    park_min: float = 4.0
    tower_share: float = 0.5         # 塔楼公寓比例（前台登记、等电梯）
    tower_extra_min: float = 5.0
    spread_m: float = 350.0          # 每个町丁目内点位的标准差
    capacity_m3: float = 2.5
    shift_start: int = 9 * 60
    shift_end: int = 18 * 60
    max_work_min: int = 8 * 60       # 每车工时上限（离开车库到返回，休息另计）
    driver_yen_per_min: float = 2500 / 60
    fuel_yen_per_km: float = 12.0
    parking_yen_per_stop: float = 0.4 * 330 + 0.6 * 0.005 * 15000
    vehicle_fixed_min: int = 240     # 委托最低 4 小时
    n_vehicles_max: int = 12
    ortools_seconds: int = 10


def hav_km(a, b):
    R = 6371.0
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))


def gen_orders(n, tw_h, zones, sp: SimParams, rng: random.Random, items=None, event_item_min=None):
    """生成 n 单；每单一个取货点和一个送货点（在 zones 指定的町丁目内）。
    时间窗：宽度 tw_h 小时的整点时段；送货窗开始不早于取货窗开始。
    event_item_min 不为 None 时为“集中流通日”：所有取货点在同一栋楼（EVENT_LOC），
    取货作业 = 每件 event_item_min 分钟（不另计找车位），取货时间窗为全天。"""
    items = items or ITEMS
    def pt():
        c = AREAS[rng.choice(zones)]
        dlat = rng.gauss(0, sp.spread_m) / 111000
        dlon = rng.gauss(0, sp.spread_m) / (111000 * math.cos(math.radians(c[0])))
        return (c[0] + dlat, c[1] + dlon)

    def svc(base):
        return base + sp.park_min + (sp.tower_extra_min if rng.random() < sp.tower_share else 0)

    day = (sp.shift_end - sp.shift_start) / 60
    w = min(tw_h, day)
    slots = max(1, int(round(day / w)))
    orders = []
    for i in range(n):
        r, acc = rng.random(), 0
        for name, pr, vol, base in items:
            acc += pr
            if r <= acc:
                break
        ps = rng.randrange(slots)
        ds = rng.randrange(ps, slots)
        tw_p = (sp.shift_start + int(ps * w * 60), sp.shift_start + int(min(day, (ps + 1) * w) * 60))
        tw_d = (sp.shift_start + int(ds * w * 60), sp.shift_start + int(min(day, (ds + 1) * w) * 60))
        if event_item_min is not None:
            orders.append(dict(id=i, item=name, vol=vol, p=EVENT_LOC, d=pt(), sp=event_item_min, sd=svc(base),
                               twp=(sp.shift_start, sp.shift_end), twd=tw_d))
        else:
            orders.append(dict(id=i, item=name, vol=vol, p=pt(), d=pt(), sp=svc(base), sd=svc(base),
                               twp=tw_p, twd=tw_d))
    return orders


def build_nodes(orders):
    """节点 0 = 车库；节点 2i+1 = 第 i 单取货，2i+2 = 第 i 单送货。"""
    nodes = [dict(loc=DEPOT, svc=0, tw=(0, 24 * 60), dem=0.0)]
    for o in orders:
        nodes.append(dict(loc=o["p"], svc=o["sp"], tw=o["twp"], dem=o["vol"]))
        nodes.append(dict(loc=o["d"], svc=o["sd"], tw=o["twd"], dem=-o["vol"]))
    return nodes


def matrices(nodes, sp: SimParams):
    n = len(nodes)
    km = [[hav_km(nodes[i]["loc"], nodes[j]["loc"]) * sp.circuity for j in range(n)] for i in range(n)]
    tmin = [[km[i][j] / sp.speed_kmh * 60 for j in range(n)] for i in range(n)]
    return km, tmin


# ---------------------------------------------------------------------------
# 路线评估（所有方法共用，保证口径一致）
# ---------------------------------------------------------------------------
def _forward(route, nodes, km, tmin, sp, depart):
    """从车库于 depart 出发顺序执行；返回 (是否满足时间窗与容量, 结束时间, 里程, 空驶里程, 等待)。"""
    t, load, prev, dist, empty, wait = depart, 0.0, 0, 0.0, 0.0, 0.0
    for nd in route:
        if load <= 1e-9:
            empty += km[prev][nd]
        dist += km[prev][nd]
        t += tmin[prev][nd]
        a, b = nodes[nd]["tw"]
        if t < a:
            wait += a - t
            t = a
        if t > b + 1e-6:
            return False, t, dist, empty, wait
        t += nodes[nd]["svc"]
        load += nodes[nd]["dem"]
        if load > sp.capacity_m3 + 1e-9:
            return False, t, dist, empty, wait
        prev = nd
    dist += km[prev][0]
    empty += km[prev][0]
    t += tmin[prev][0]
    return True, t, dist, empty, wait


def eval_route(route, nodes, km, tmin, sp: SimParams):
    """route: 不含车库的节点序列。返回 None（不可行）或指标 dict。
    出发时间取“满足全部时间窗的最晚出发时刻”（工时 = 结束 − 出发 随出发推迟而不增），二分求得。"""
    if not route:
        return dict(ok=True, km=0, empty_km=0, work=0, wait=0, start=sp.shift_start, end=sp.shift_start)
    lo = float(sp.shift_start)
    ok, *_ = _forward(route, nodes, km, tmin, sp, lo)
    if not ok:
        return None
    hi = float(sp.shift_end)
    if not _forward(route, nodes, km, tmin, sp, hi)[0]:
        for _ in range(40):
            mid = (lo + hi) / 2
            if _forward(route, nodes, km, tmin, sp, mid)[0]:
                lo = mid
            else:
                hi = mid
    else:
        lo = hi
    start = lo
    ok, t, dist, empty, wait = _forward(route, nodes, km, tmin, sp, start)
    work = t - start
    if not ok or work > sp.max_work_min + 1e-6 or t > sp.shift_end + 60 + 1e-6:
        return None
    return dict(ok=True, km=dist, empty_km=empty, work=work, wait=wait, start=start, end=t)


def valid_pd(route):
    seen = set()
    onboard = set()
    for nd in route:
        o = (nd - 1) // 2
        if nd % 2 == 1:
            onboard.add(o)
        else:
            if o not in onboard:
                return False
        seen.add(nd)
    return True


def summarize(routes, nodes, km, tmin, n_orders, sp: SimParams, method, extra):
    served = sum(len(r) // 2 for r in routes)
    used = [r for r in routes if r]
    tot_km = tot_empty = tot_work = tot_paid = tot_wait = 0.0
    stops = 0
    for r in used:
        e = eval_route(r, nodes, km, tmin, sp)
        assert e is not None, "infeasible route in summary"
        tot_km += e["km"]
        tot_empty += e["empty_km"]
        tot_work += e["work"]
        tot_wait += e["wait"]
        tot_paid += max(sp.vehicle_fixed_min, e["work"])
        prev = 0
        for nd in r:  # 同一地点连续作业只计一次停车
            if prev == 0 or km[prev][nd] > 0.005:
                stops += 1
            prev = nd
    cost = tot_paid * sp.driver_yen_per_min + tot_km * sp.fuel_yen_per_km + stops * sp.parking_yen_per_stop
    return dict(method=method, orders=n_orders, served=served, vehicles=len(used),
                orders_per_vehicle=served / len(used) if used else 0,
                km=tot_km, km_per_order=tot_km / served if served else 0,
                empty_ratio=tot_empty / tot_km if tot_km else 0,
                work_h_per_vehicle=tot_work / 60 / len(used) if used else 0,
                wait_share=tot_wait / tot_work if tot_work else 0,
                drive_share=(tot_km / sp.speed_kmh * 60) / tot_work if tot_work else 0,
                cost_per_order=cost / served if served else float("nan"), **extra)


# ---------------------------------------------------------------------------
# 方法 1：点对点贪心
# ---------------------------------------------------------------------------
def solve_p2p(orders, nodes, km, tmin, sp: SimParams):
    pending = sorted(range(len(orders)), key=lambda i: orders[i]["twp"][0])
    routes = []
    while pending and len(routes) < sp.n_vehicles_max:
        route = []
        progress = True
        while progress:
            progress = False
            best = None
            for i in pending:
                cand = route + [2 * i + 1, 2 * i + 2]
                e = eval_route(cand, nodes, km, tmin, sp)
                if e is not None and (best is None or e["end"] < best[1]):
                    best = (i, e["end"])
            if best:
                route += [2 * best[0] + 1, 2 * best[0] + 2]
                pending.remove(best[0])
                progress = True
        if not route:
            break
        routes.append(route)
    return routes


# ---------------------------------------------------------------------------
# 方法 2：最便宜插入（多单合并的人工调度近似）
# ---------------------------------------------------------------------------
def route_cost(e, sp):
    return max(sp.vehicle_fixed_min, e["work"]) * sp.driver_yen_per_min + e["km"] * sp.fuel_yen_per_km


def solve_greedy(orders, nodes, km, tmin, sp: SimParams):
    order_seq = sorted(range(len(orders)), key=lambda i: (orders[i]["twp"][0], orders[i]["twd"][1]))
    routes: list[list[int]] = []
    costs: list[float] = []
    for i in order_seq:
        p, d = 2 * i + 1, 2 * i + 2
        best = None
        for ri, r in enumerate(routes + [[]]):
            if ri == len(routes) and len(routes) >= sp.n_vehicles_max:
                break
            base = costs[ri] if ri < len(routes) else 0.0
            L = len(r)
            for a in range(L + 1):
                for b in range(a + 1, L + 2):
                    cand = r[:a] + [p] + r[a:b - 1] + [d] + r[b - 1:]
                    e = eval_route(cand, nodes, km, tmin, sp)
                    if e is None:
                        continue
                    delta = route_cost(e, sp) - base
                    if best is None or delta < best[0]:
                        best = (delta, ri, cand, route_cost(e, sp))
        if best is None:
            continue  # 无法服务
        _, ri, cand, c = best
        if ri == len(routes):
            routes.append(cand)
            costs.append(c)
        else:
            routes[ri] = cand
            costs[ri] = c
    return routes


# ---------------------------------------------------------------------------
# 方法 3：OR-Tools PDPTW
# ---------------------------------------------------------------------------
def solve_ortools(orders, nodes, km, tmin, sp: SimParams, init_routes=None):
    from ortools.constraint_solver import pywrapcp, routing_enums_pb2

    n = len(nodes)
    V = sp.n_vehicles_max
    mgr = pywrapcp.RoutingIndexManager(n, V, 0)
    R = pywrapcp.RoutingModel(mgr)
    S = 10  # 时间单位 0.1 分钟（向上取整，保证复核可行，且贪心初始解通常可被接受）
    tm = [[int(math.ceil(tmin[i][j] * S)) for j in range(n)] for i in range(n)]
    kmc = [[int(round(km[i][j] * sp.fuel_yen_per_km)) for j in range(n)] for i in range(n)]

    def time_cb(i, j):
        a, b = mgr.IndexToNode(i), mgr.IndexToNode(j)
        return tm[a][b] + int(math.ceil(nodes[a]["svc"] * S))

    def cost_cb(i, j):
        a, b = mgr.IndexToNode(i), mgr.IndexToNode(j)
        return kmc[a][b]

    t_idx = R.RegisterTransitCallback(time_cb)
    c_idx = R.RegisterTransitCallback(cost_cb)
    R.SetArcCostEvaluatorOfAllVehicles(c_idx)
    R.AddDimension(t_idx, 120 * S, 26 * 60 * S, False, "Time")
    T = R.GetDimensionOrDie("Time")
    # 工时成本（元/分钟），以 span 计；车辆固定成本 = 最低计费时长
    T.SetSpanCostCoefficientForAllVehicles(max(1, int(round(sp.driver_yen_per_min / S))))
    for v in range(V):
        R.SetFixedCostOfVehicle(int(sp.vehicle_fixed_min * sp.driver_yen_per_min), v)
        T.SetSpanUpperBoundForVehicle(sp.max_work_min * S, v)
        T.CumulVar(R.Start(v)).SetRange(sp.shift_start * S, sp.shift_end * S)
        T.CumulVar(R.End(v)).SetRange(sp.shift_start * S, (sp.shift_end + 60) * S)
        R.AddVariableMaximizedByFinalizer(T.CumulVar(R.Start(v)))
        R.AddVariableMinimizedByFinalizer(T.CumulVar(R.End(v)))
    for nd in range(1, n):
        idx = mgr.NodeToIndex(nd)
        T.CumulVar(idx).SetRange(nodes[nd]["tw"][0] * S, nodes[nd]["tw"][1] * S)

    scale = 1000
    cap = int(sp.capacity_m3 * scale)

    def dem_cb(i):
        return int(round(nodes[mgr.IndexToNode(i)]["dem"] * scale))

    d_idx = R.RegisterUnaryTransitCallback(dem_cb)
    R.AddDimensionWithVehicleCapacity(d_idx, 0, [cap] * V, True, "Cap")

    solver = R.solver()
    penalty = 200000
    for i in range(len(orders)):
        pi, di = mgr.NodeToIndex(2 * i + 1), mgr.NodeToIndex(2 * i + 2)
        R.AddPickupAndDelivery(pi, di)
        solver.Add(R.VehicleVar(pi) == R.VehicleVar(di))
        solver.Add(T.CumulVar(pi) <= T.CumulVar(di))
        R.AddDisjunction([pi], penalty)
        R.AddDisjunction([di], penalty)
        solver.Add(R.ActiveVar(pi) == R.ActiveVar(di))

    prm = pywrapcp.DefaultRoutingSearchParameters()
    prm.first_solution_strategy = routing_enums_pb2.FirstSolutionStrategy.PARALLEL_CHEAPEST_INSERTION
    prm.local_search_metaheuristic = routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
    prm.time_limit.seconds = sp.ortools_seconds
    sol = None
    if init_routes:
        R.CloseModelWithParameters(prm)
        init = R.ReadAssignmentFromRoutes([r for r in init_routes] + [[]] * (V - len(init_routes)), True)
        if init:
            sol = R.SolveFromAssignmentWithParameters(init, prm)
        else:
            print("  [ortools] 贪心初始解未被接受，从头求解", flush=True)
    if sol is None:
        sol = R.SolveWithParameters(prm)
    if sol is None:
        return []
    routes = []
    for v in range(V):
        idx = R.Start(v)
        r = []
        idx = sol.Value(R.NextVar(idx))
        while not R.IsEnd(idx):
            r.append(mgr.IndexToNode(idx))
            idx = sol.Value(R.NextVar(idx))
        routes.append(r)
    solve_ortools.last_raw = [list(r) for r in routes]
    # OR-Tools 用整数分钟；用统一评估器复核，若因取整不可行则剔除最后一单直至可行（很少发生）
    fixed = []
    for r in routes:
        while r and (eval_route(r, nodes, km, tmin, sp) is None or not valid_pd(r)):
            last_o = (r[-1] - 1) // 2
            r = [x for x in r if (x - 1) // 2 != last_o]
        fixed.append(r)
    return fixed


# ---------------------------------------------------------------------------
SCENARIOS = [
    # name, n_orders, tw_h, zones
    ("batch", 20, 2), ("batch", 20, 4), ("batch", 20, 9),
    ("batch", 40, 2), ("batch", 40, 4), ("batch", 40, 9),
    ("batch", 60, 2), ("batch", 60, 4), ("batch", 60, 9),
    ("fixed", 40, 4.5), ("fixed", 60, 4.5),
    # v0.2
    ("large", 20, 4), ("large", 40, 4), ("large", 40, 9),
    ("event", 15, 9), ("event", 30, 9), ("event", 50, 9), ("event", 30, 4),
    ("event_large", 15, 9), ("event_large", 30, 9),
]
LARGE_KW = dict(driver_yen_per_min=(2500 + 1800) / 60, capacity_m3=3.0, park_min=5.0, tower_extra_min=8.0)
ALL_ZONES = list(AREAS)
FIXED_ZONES = ["豊洲", "東雲"]  # 固定线路：某个线路日只跑相邻两个町丁目，时间窗为上午/下午


def area_km2(zones, sp):
    # 每个町丁目按 ±2σ 方形近似
    side = 4 * sp.spread_m / 1000
    return len(zones) * side * side


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--quick", action="store_true")
    ap.add_argument("--seeds", type=int, default=3)
    a = ap.parse_args()
    sp = SimParams()
    if a.quick:
        sp.ortools_seconds = 3
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(HERE, "params.json"), "w") as f:
        json.dump(dict(sim=asdict(sp), areas=AREAS, depot=DEPOT, items=ITEMS, scenarios=SCENARIOS,
                       fixed_zones=FIXED_ZONES, note="合成数据模拟，不代表真实运营"), f, ensure_ascii=False, indent=1)

    rows = []
    from dataclasses import replace as _rep
    sp0 = sp
    for kind, n, tw in SCENARIOS:
        zones = FIXED_ZONES if kind == "fixed" else ALL_ZONES
        sp = _rep(sp0, **LARGE_KW) if kind in ("large", "event_large") else sp0
        items = ITEMS_LARGE if kind in ("large", "event_large") else ITEMS
        ev = None if kind not in ("event", "event_large") else (12.0 if kind == "event_large" else 6.0)
        for seed in range(a.seeds):
            off = {"batch": 0, "fixed": 7, "large": 13, "event": 17, "event_large": 23}[kind]
            rng = random.Random(1000 * n + int(tw * 10) + seed + off)
            orders = gen_orders(n, tw, zones, sp, rng, items=items, event_item_min=ev)
            nodes = build_nodes(orders)
            km, tmin = matrices(nodes, sp)
            extra = dict(scenario=kind, tw_h=tw, seed=seed, area_km2=round(area_km2(zones, sp), 2))
            r1 = solve_p2p(orders, nodes, km, tmin, sp)
            r2 = solve_greedy(orders, nodes, km, tmin, sp)
            r3 = solve_ortools(orders, nodes, km, tmin, sp, init_routes=[r for r in r2 if r])
            for name, rt in (("p2p", r1), ("greedy", r2), ("ortools", r3)):
                s = summarize(rt, nodes, km, tmin, n, sp, name, extra)
                rows.append(s)
                print(f"{kind:5s} n={n:2d} tw={tw:>3}h seed={seed} {name:7s} served={s['served']:2d} "
                      f"veh={s['vehicles']:2d} ord/veh={s['orders_per_vehicle']:.1f} "
                      f"km/ord={s['km_per_order']:.2f} empty={s['empty_ratio']:.0%} "
                      f"wait={s['wait_share']:.0%} drive={s['drive_share']:.0%} ¥/ord={s['cost_per_order']:.0f}",
                      flush=True)

    keys = list(rows[0].keys())
    with open(os.path.join(OUT, "runs.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=keys)
        w.writeheader()
        w.writerows(rows)

    # 汇总（各种子平均）
    groups = {}
    for r in rows:
        groups.setdefault((r["scenario"], r["orders"], r["tw_h"], r["method"]), []).append(r)
    lines = ["# 路线模拟结果汇总", "", "**合成数据模拟，不代表真实运营。** 每格为 %d 个随机种子的平均值。" % a.seeds,
             "成本口径：司机含车 2,500 円/h（不足 4h 按 4h）、燃料 12 円/km、停车期望 %.0f 円/停靠；"
             "不含支付、保险、客服、失败配送、获客与固定成本（见 model.py）。" % sp.parking_yen_per_stop, "",
             "| 场景 | 日订单 | 时间窗 | 方法 | 完成单 | 车辆 | 单车日完成单 | 单车工时h | 每单km | 空驶率 | 等待占工时 | 驾驶占工时 | 每单车辆成本(円) |",
             "|---|---|---|---|---|---|---|---|---|---|---|---|---|"]
    label = {"batch": "批量（6町丁目）", "fixed": "固定线路（2町丁目）", "large": "大件·批量（两人）",
             "event": "集中流通日（1栋取货）", "event_large": "集中流通日·大件（两人）"}
    for (kind, n, tw, m), g in groups.items():
        f = lambda k: st.mean(x[k] for x in g)
        lines.append(f"| {label[kind]} | {n} | {tw}h | {m} | {f('served'):.1f} | {f('vehicles'):.1f} | "
                     f"{f('orders_per_vehicle'):.1f} | {f('work_h_per_vehicle'):.1f} | {f('km_per_order'):.2f} | {f('empty_ratio'):.0%} | "
                     f"{f('wait_share'):.0%} | {f('drive_share'):.0%} | {f('cost_per_order'):,.0f} |")
    with open(os.path.join(OUT, "summary.md"), "w") as f:
        f.write("\n".join(lines) + "\n")
    print("\n".join(lines))


if __name__ == "__main__":
    main()
