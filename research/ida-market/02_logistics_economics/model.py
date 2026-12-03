"""IDA Market 本地物流单位经济模型（可调参数）

用法：
    python model.py                 # 打印基准结果，并把表格写到 outputs/
    python model.py --city sapporo_winter
    python model.py --set orders_per_day=60 driver_hourly=3000

模型说明见 README.md，参数的取值、区间和来源见 assumptions.md。
所有输出都是“参数假设下的模型结果”，不是报价，也不是真实运营数据。

四种履约方式
  p2p    点对点：一辆车一次只处理一单（取货→送货），按需派车
  batch  批量多点取送：当天/半天时间窗内，一辆车串联多单取送（PDPTW）
  fixed  固定社区线路：区域分成 cycle 个片区，每个片区每 cycle 个工作日来一次；
         订单累积到线路日集中取送，跨片区订单经仓点中转（多等 1 个周期）
  hub    社区交接点：卖家把物品送到附近交接点，买家去交接点自取；
         车辆只在交接点之间做循环干线
  event  集中流通日（v0.2）：一栋楼/一个街区一天集中取货 N 件（一次停车，逐户搬下），
         再按买家分散送达（容量限制下多趟往返）
  event_self 集中流通日·买家自提：同上，但买家到楼栋/交接点自提，不送货

物品等级（v0.2）：--items small（默认，≤160 サイズ）或 --items large（200–250 サイズ中型桌柜、
拆件床架：两人作业、停靠更久、体积更大、对照价 Mercari たのメル便 200 ¥5,000 / 250 ¥8,600）
"""
from __future__ import annotations

import argparse
import csv
import math
import os
from dataclasses import asdict, dataclass, field, replace

MODES = ("p2p", "batch", "fixed", "hub", "event", "event_self")
MODE_LABEL = {"p2p": "点对点", "batch": "批量多点取送", "fixed": "固定社区线路", "hub": "社区交接点",
              "event": "集中流通日·分散送达", "event_self": "集中流通日·买家自提"}

BHH = 0.7124  # Beardwood–Halton–Hammersley 常数：n 个随机点 TSP 长度 ≈ 0.7124·sqrt(n·A)


@dataclass
class Params:
    # ---------- 需求与地理 ----------
    area_km2: float = 6.0            # 试点服务区面积（湾岸 5–6 个町丁目量级）【假设】
    orders_per_day: float = 30.0     # 服务区内每个工作日需要配送的成交单【决策变量】
    circuity: float = 1.35           # 道路距离 / 直线距离【假设，城市常用 1.2–1.4】
    speed_kmh: float = 18.0          # 区内平均行驶速度（含红绿灯）【假设 14–22】
    depot_km: float = 5.0            # 车辆从车库/司机住处到服务区单程距离【假设】
    p2p_trip_km: float | None = None # 点对点平均载货里程；None=按服务区内随机两点推算
    p2p_deadhead_ratio: float = 0.8  # 点对点空驶里程 / 载货里程【sim 中约 0.6–1.9；假设 0.5–1.2】
    p2p_wait_beta: float = 90.0      # 点对点时间窗等待：每单等待分钟 = beta / tw_hours【用 sim 拟合：与模拟自洽，未经真实验证】

    # ---------- 停靠与装卸 ----------
    service_min: float = 10.0        # 每次上门停靠的作业时间（找人、搬运、楼层/电梯、交接）【假设 6–20】
    park_min: float = 6.0            # 每次停靠：找付费车位 + 从车位搬运/步行到楼门口【假设 4–10；v0.3 合规口径 4→6】
    paid_parking_share: float = 1.0  # 付费停车（コインパーキング/楼栋搬入车位）比例。v0.3 基准 = 100%：
                                     # 道交法 2 条 1 项 18 号，装卸超过 5 分钟或驾驶员离车即为“駐車”【事实，F 已核】
    paid_parking_yen: float = 330.0  # 每次付费停车费用（30 分钟内）【豊洲周辺 30 分 330–440 円，见 assumptions】
    ticket_prob: float = 0.0         # 路边停靠被贴罚单概率（v0.3 合规口径下不路边停车 → 0；旧口径 0.5%）
    ticket_yen: float = 15000.0      # 放置违反金（普通车·駐車禁止場所）【茨城県警，见 assumptions】
    two_person_share: float = 0.10   # 需要两人搬运的订单比例【假设，初期品类应尽量压低】
    helper_yen_per_order: float = 1500.0  # 两人作业时助手的额外成本 / 单【假设】

    # ---------- 时间窗与路线效率 ----------
    tw_hours: float = 3.0            # batch 模式给用户的时间窗宽度（小时）
    fixed_tw_hours: float = 4.0      # fixed 模式时间窗（上午/下午）
    tw_alpha: float = 3.6            # 时间窗惩罚系数：路线长度 × (1 + tw_alpha / tw_hours)【用 sim 拟合：与模拟自洽，未经真实验证】
    pd_factor: float = 1.0           # 取货先于送货约束的额外绕行（拟合后并入 tw_alpha，取 1.0）【sim 拟合，未经真实验证】
    tw_wait_beta: float = 6.0        # 时间窗导致的等待：每单等待分钟 = beta / tw_hours（宽窗≈0）【用 sim 拟合：与模拟自洽，未经真实验证】
    fixed_cycle_days: int = 5        # fixed 模式：片区数 = 每片区多少个工作日来一次
    cross_zone_handling_yen: float = 350.0  # fixed 跨片区订单经仓点中转的装卸+暂存成本【假设】

    # ---------- 交接点 ----------
    hubs: int = 4                    # 服务区内交接点数量
    hub_stop_min: float = 8.0        # 每个交接点每次停靠固定耗时【假设】
    hub_item_min: float = 2.0        # 每件物品在交接点的装/卸耗时【假设】
    hub_fee_per_item_end: float = 200.0  # 合作店铺/场地的每件每端手续费【假设，无公开报价】

    # ---------- 集中流通日（v0.2） ----------
    event_setup_min: float = 20.0    # 到场、停车、和管理员/前台对接、布置临时集货点【假设】
    event_item_min: float = 6.0      # 每件从住户门口搬到集货点并装车的耗时【假设；大件 12】
    event_handover_min: float = 3.0  # 自提模式：每件现场交付核对【假设】
    event_venue_yen: float = 0.0     # 场地费（物业合作时假设为 0）【假设】

    # ---------- 作业人员（v0.2） ----------
    crew_size: int = 1               # 每车作业人数（大件 = 2）
    helper_hourly: float = 1800.0    # 助手时薪（含管理费）【假设：东京轻作业时薪约 1,300–1,500 + 间接费】
    cap_c: float = 1.0               # 容量约束导致的绕行：km × (1 + cap_c·max(0, 1/k − 1/9))，k=每车可同时装载件数【用 sim 拟合：与模拟自洽，未经真实验证】

    # ---------- 车辆与司机 ----------
    shift_hours: float = 9.0         # 每车每日可用工时（含 1h 休息）
    break_hours: float = 1.0
    driver_min_hours: float = 4.0    # 委托最少计费时长【假设】
    driver_hourly: float = 2500.0    # 司机含车每小时成本（业务委托）【招聘例 日当 1.9–2.0 万/8–10h ≈ 2,000–2,500】
    fuel_yen_per_km: float = 12.0    # 燃料费（158 円/L ÷ 13 km/L）【见 assumptions】
    vehicle_yen_per_day: float = 0.0 # 自营车辆的租赁+保险分摊；委托模式为 0【自营约 1,400】
    capacity_m3: float = 2.5         # 轻厢车可用装载体积（不打包大件按 2.5m³ 计）【轻厢车荷室约 3.5–4m³】
    avg_item_m3: float = 0.25        # 平均物品体积（办公椅 0.3–0.4、显示器 0.1、小家电 0.1–0.2）

    # ---------- 收入 ----------
    avg_item_price: float = 7000.0   # 平均成交价（目标品类）【假设】；仅在有佣金/经平台收款时起作用
    commission_rate: float = 0.0     # 商品佣金。v0.3 基准 = 0（纯物流，不做 marketplace）；旧口径 10%（参照 Mercari）
    item_paid_via_platform: bool = False  # 商品货款是否经平台收款（影响支付手续费）；纯物流 = False
    tax_rate: float = 0.10           # 消费税。用户支付的价格均为税込，收入按 /1.1 计（v0.3 基准）；成本按税抜、进项全额抵扣计
                                     # （若委托免税事业者，进项只能部分抵扣，实际更不利，未建模）
    fee_p2p: float = 3500.0          # 用户支付的配送费（各模式定价）【假设，对标见 assumptions】
    fee_batch: float = 2500.0
    fee_fixed: float = 1800.0
    fee_hub: float = 900.0
    fee_event: float = 1800.0
    fee_event_self: float = 800.0

    # ---------- 可变成本 ----------
    payment_rate: float = 0.036      # 支付手续费（Stripe 国内卡 3.6%）
    insurance_per_order: float = 100.0   # 货物/作业赔偿保险分摊 / 单【假设】
    damage_rate: float = 0.01        # 货损/纠纷赔付发生率【假设】
    avg_claim_yen: float = 5000.0    # 平均自付赔付额【假设】
    cs_contacts_per_order: float = 0.6
    cs_min_per_contact: float = 6.0
    cs_hourly: float = 2500.0        # 客服人力成本（含管理费）【假设】
    fail_rate: float = 0.03          # 上门失败（不在、尺寸不符、拒收）需再跑一次的比例【假设 1–8%】
    late_cancel_rate: float = 0.04   # 已排线后取消（浪费一次停靠）的比例【假设】

    # ---------- 获客与固定成本（城市层面） ----------
    cac_per_user: float = 2000.0     # 每获取一名活跃用户的成本【假设 1,000–5,000】
    sides_per_order: float = 2.0     # 双边：每单涉及一名卖家 + 一名买家
    lifetime_orders_per_user: float = 2.5  # 每个用户生命周期内参与的配送单数【假设】
    fixed_yen_per_month: float = 950000.0  # 运营负责人+兼职客服+软件/地图+保险基础费等【假设】
    work_days_per_month: float = 22.0
    # 季节因子（札幌冬季可用 --city sapporo_winter）
    winter_speed_factor: float = 1.0
    winter_service_factor: float = 1.0

    def fee(self, mode: str) -> float:
        return getattr(self, f"fee_{mode}")


# 物品等级（v0.2）。大件参数全部为假设，对照价见 assumptions.md
ITEM_PRESETS = {
    "small": {},
    "large": dict(crew_size=2, service_min=18.0, park_min=8.0, avg_item_m3=0.45, capacity_m3=3.0,
                  two_person_share=0.0, avg_item_price=8000.0, insurance_per_order=200.0, damage_rate=0.02,
                  avg_claim_yen=10000.0, cs_contacts_per_order=0.8, fail_rate=0.04, event_item_min=12.0,
                  fee_p2p=7000.0, fee_batch=5000.0, fee_fixed=4500.0, fee_hub=3000.0, fee_event=4000.0,
                  fee_event_self=1500.0),
}

# 旧口径（v0.1/v0.2）：不扣消费税、10% 商品佣金且货款经平台、40% 付费停车 + 0.5% 罚单概率。仅用于对照。
OLD_BASIS = dict(tax_rate=0.0, commission_rate=0.10, item_paid_via_platform=True, paid_parking_share=0.4,
                 ticket_prob=0.005, park_min=4.0)
OLD_BASIS_LARGE_PARK = 5.0

CITY_PRESETS = {
    "tokyo_bay": {},
    # 札幌冬季：车速、作业时间、停车难度变差（无定量公开数据，全部为假设）
    "sapporo_winter": dict(winter_speed_factor=0.75, winter_service_factor=1.25, park_min=6.0,
                           paid_parking_share=0.3, paid_parking_yen=200.0, driver_hourly=2200.0,
                           fuel_yen_per_km=14.0),
    "sapporo_summer": dict(paid_parking_share=0.3, paid_parking_yen=200.0, driver_hourly=2200.0),
    "osaka": dict(driver_hourly=2400.0, paid_parking_yen=300.0),
    "fukuoka": dict(driver_hourly=2200.0, paid_parking_yen=250.0, paid_parking_share=0.3),
}


# ---------------------------------------------------------------------------
# 车辆层面：一个车日能完成多少单、要多少工时和里程
# ---------------------------------------------------------------------------
def _speed(p: Params) -> float:
    return p.speed_kmh * p.winter_speed_factor


def _stop_min(p: Params) -> float:
    return p.service_min * p.winter_service_factor + p.park_min


def _crew_hourly(p: Params) -> float:
    return p.driver_hourly + (p.crew_size - 1) * p.helper_hourly


def _load_k(p: Params) -> int:
    return max(1, math.floor(p.capacity_m3 * 0.9 / p.avg_item_m3))


def _stop_cash(p: Params) -> float:
    return p.paid_parking_share * p.paid_parking_yen + (1 - p.paid_parking_share) * p.ticket_prob * p.ticket_yen


def tw_factor(tw_h: float, p: Params) -> float:
    return 1.0 + p.tw_alpha / max(tw_h, 0.5)


def vehicle_ops(mode: str, p: Params) -> dict:
    """返回每单的分钟数、公里数、每车日最大单数、每单停靠现金成本、固定的每车日里程。"""
    v = _speed(p)
    avail_min = (p.shift_hours - p.break_hours) * 60
    depot_km = 2 * p.depot_km
    depot_min = depot_km / v * 60
    D = max(p.orders_per_day, 1e-6)
    A = p.area_km2

    if mode == "p2p":
        trip = p.p2p_trip_km if p.p2p_trip_km is not None else 0.5214 * math.sqrt(A) * p.circuity
        km = trip * (1 + p.p2p_deadhead_ratio)
        wait = p.p2p_wait_beta / p.tw_hours if p.tw_hours < 8 else 0.0
        minutes = km / v * 60 + 2 * _stop_min(p) + wait
        cash = 2 * _stop_cash(p)
        empty_share = p.p2p_deadhead_ratio / (1 + p.p2p_deadhead_ratio)
    elif mode in ("batch", "fixed"):
        if mode == "batch":
            stops, area, tw = 2 * D, A, p.tw_hours
        else:
            # 片区面积缩小为 A/cycle，订单累积 cycle 天 -> 每片区日停靠密度提高 cycle 倍
            stops, area, tw = 2 * D, A / p.fixed_cycle_days, p.fixed_tw_hours
        per_stop_km = BHH * math.sqrt(area / stops) * p.circuity * tw_factor(tw, p) * p.pd_factor
        cap_mult = 1 + p.cap_c * max(0.0, 1 / _load_k(p) - 1 / 9)
        trip = p.p2p_trip_km if p.p2p_trip_km is not None else 0.5214 * math.sqrt(A) * p.circuity
        km = min(2 * per_stop_km * cap_mult, trip * (1 + p.p2p_deadhead_ratio))
        wait = p.tw_wait_beta / tw if tw < 8 else 0.0
        minutes = km / v * 60 + 2 * _stop_min(p) + wait
        cash = 2 * _stop_cash(p)
        empty_share = None  # 由 sim 给出
    elif mode == "hub":
        # 每单 = 起点交接点卸/装 + 终点交接点卸/装；干线循环按容量分摊
        items_per_loop = max(1, math.floor(p.capacity_m3 * 0.85 / p.avg_item_m3))
        loop_km = BHH * math.sqrt(p.hubs * A) * p.circuity + 1.0
        loop_min = loop_km / v * 60 + p.hubs * p.hub_stop_min
        km = loop_km / items_per_loop
        minutes = loop_min / items_per_loop + 2 * p.hub_item_min
        cash = p.hubs * _stop_cash(p) / items_per_loop + 2 * p.hub_fee_per_item_end
        empty_share = None
    elif mode == "event":
        # 取货：一次到场 + 逐件搬下；送货：Daganzo 近似 —— 每单 km = 2r/k + 0.57·sqrt(A/N)
        k = min(_load_k(p), D)
        r = 0.383 * math.sqrt(A) * p.circuity            # 楼栋（服务区中心）到买家的平均距离
        local = 0.57 * math.sqrt(A / D) * p.circuity * tw_factor(p.tw_hours, p)
        km = 2 * r / k + local
        wait = p.tw_wait_beta / p.tw_hours if p.tw_hours < 8 else 0.0
        minutes = (p.event_setup_min + D * p.event_item_min) / D + km / v * 60 + _stop_min(p) + wait
        cash = _stop_cash(p) + _stop_cash(p) / D
        empty_share = None
    elif mode == "event_self":
        km = 0.0
        minutes = (p.event_setup_min + D * p.event_item_min) / D + p.event_handover_min
        cash = _stop_cash(p) / D + p.event_venue_yen / D
        empty_share = None
    else:
        raise ValueError(mode)

    max_orders = max(1, math.floor((avail_min - depot_min) / minutes))
    return dict(min_per_order=minutes, km_per_order=km, max_orders_per_vehicle=max_orders,
                cash_per_order=cash, depot_km=depot_km, depot_min=depot_min, empty_share=empty_share)


# ---------------------------------------------------------------------------
# 单位经济
# ---------------------------------------------------------------------------
def unit_economics(mode: str, p: Params) -> dict:
    ops = vehicle_ops(mode, p)
    D = p.orders_per_day
    vehicles = max(1, math.ceil(D / ops["max_orders_per_vehicle"]))
    orders_per_vehicle = D / vehicles
    work_min = ops["depot_min"] + orders_per_vehicle * ops["min_per_order"]
    # 休息时间不计费；不足最低计费时长按最低时长计
    paid_hours = max(p.driver_min_hours, work_min / 60)
    km_day = ops["depot_km"] + orders_per_vehicle * ops["km_per_order"]
    vehicle_day_cost = paid_hours * _crew_hourly(p) + km_day * p.fuel_yen_per_km + p.vehicle_yen_per_day
    driver_vehicle = vehicle_day_cost / orders_per_vehicle

    fee = p.fee(mode)
    commission = p.commission_rate * p.avg_item_price
    revenue = (fee + commission) / (1 + p.tax_rate)  # 税抜收入

    # 一次停靠的“全成本”（用于失败/取消的重复成本）
    min_cost = _crew_hourly(p) / 60
    if mode in ("hub", "event_self"):
        stop_cost = p.hub_item_min * 2 * min_cost + 200  # 未取件：退回/暂存
    else:
        # 一次停靠 ≈ 半单的工时、里程和停车现金
        stop_cost = ops["min_per_order"] / 2 * min_cost + _stop_cash(p) + ops["km_per_order"] / 2 * p.fuel_yen_per_km

    var = dict(
        stop_cash=ops["cash_per_order"],
        payment=p.payment_rate * ((p.avg_item_price if p.item_paid_via_platform else 0.0) + fee),
        insurance=p.insurance_per_order + p.damage_rate * p.avg_claim_yen,
        cs=p.cs_contacts_per_order * p.cs_min_per_contact / 60 * p.cs_hourly,
        failed=p.fail_rate * stop_cost,
        late_cancel=p.late_cancel_rate / (1 - p.late_cancel_rate) * stop_cost,
        helper=p.two_person_share * p.helper_yen_per_order if mode not in ("hub", "event_self") else 0.0,
        cross_zone=(1 - 1 / p.fixed_cycle_days) * p.cross_zone_handling_yen if mode == "fixed" else 0.0,
    )
    variable = sum(var.values())
    contribution = revenue - driver_vehicle - variable
    cac_per_order = p.cac_per_user * p.sides_per_order / p.lifetime_orders_per_user
    return dict(
        mode=mode, label=MODE_LABEL[mode], orders_per_day=D, vehicles=vehicles,
        orders_per_vehicle=orders_per_vehicle, max_orders_per_vehicle=ops["max_orders_per_vehicle"],
        utilization=orders_per_vehicle / ops["max_orders_per_vehicle"],
        min_per_order=ops["min_per_order"], km_per_order=ops["km_per_order"], paid_hours=paid_hours,
        revenue=revenue, fee=fee, commission=commission, driver_vehicle=driver_vehicle,
        variable=variable, contribution=contribution, cac_per_order=cac_per_order,
        contribution_after_cac=contribution - cac_per_order, **{f"v_{k}": x for k, x in var.items()},
    )


def city_month(mode: str, p: Params) -> dict:
    u = unit_economics(mode, p)
    orders_m = p.orders_per_day * p.work_days_per_month
    contrib_m = u["contribution"] * orders_m
    cac_m = u["cac_per_order"] * orders_m
    profit = contrib_m - cac_m - p.fixed_yen_per_month
    return dict(**u, orders_month=orders_m, contribution_month=contrib_m, cac_month=cac_m,
                fixed_month=p.fixed_yen_per_month, profit_month=profit)


def breakeven(mode: str, p: Params, metric: str, d_max: int = 2000) -> float | None:
    """最小的日订单量 D，使 metric（contribution / contribution_after_cac / profit_month）≥ 0。
    逐单扫描（带车辆整数化，结果可能不单调，取第一个转正且其后 10 个点都非负的值）。"""
    vals = []
    for D in range(1, d_max + 1):
        vals.append(city_month(mode, replace(p, orders_per_day=float(D)))[metric])
    for i, x in enumerate(vals):
        if x >= 0 and all(y >= 0 for y in vals[i:i + 10]):
            return float(i + 1)
    return None


SCENARIOS = {
    "悲观": dict(service_min=14.0, park_min=5.0, cac_per_user=3000.0, lifetime_orders_per_user=2.0,
               fail_rate=0.06, late_cancel_rate=0.08, avg_item_price=5000.0, two_person_share=0.2,
               paid_parking_share=0.6, driver_hourly=3000.0),
    "基准": dict(),
    "低获客(渠道)": dict(cac_per_user=150.0),  # 物业/搬家公司/楼栋合作带来的用户，0–300 円
    "乐观": dict(service_min=7.0, park_min=3.0, cac_per_user=1000.0, lifetime_orders_per_user=5.0,
               fail_rate=0.015, late_cancel_rate=0.02, avg_item_price=10000.0, two_person_share=0.05,
               paid_parking_share=0.2, driver_hourly=2200.0, cs_contacts_per_order=0.4),
}


def required_fee(mode: str, p: Params, metric: str = "contribution_after_cac") -> float:
    """使 metric = 0 所需的用户配送费（税込，其余参数不变）。贡献对运费线性：每 1 円运费贡献 1/1.1 − 支付费率。"""
    u = city_month(mode, p)
    return p.fee(mode) - u[metric] / (1 / (1 + p.tax_rate) - p.payment_rate)


# ---------------------------------------------------------------------------
# v0.3：方向 ①「搬出前大件出清协调」——单边向搬出者按次收费
# ---------------------------------------------------------------------------
@dataclass
class ClearanceParams:
    fee: float = 10000.0             # 每次向搬出者收取（税込）【F 建议的验证价格档 8,000–12,000】
    items: int = 3                   # 每次处理的大件件数（2–4）
    deliver_share: float = 0.5       # 需要 IDA 安排送达的件数比例（其余：买家自提 / 二手店出張買取 / 卖家自行粗大ゴミ）
    delivery_mode: str = "charter"   # charter：每次单独包两人车（含在出清费内）
                                     # batched：并入每周线路日，按批量模式的每件车辆成本计（含在出清费内）
                                     # buyer_pays：送达由买家另付给承运商（D1，用户直接与承运商签约），IDA 不承担
    batched_orders_per_day: float = 10.0  # batched：线路日上的件数（含其他出清单）
    batched_area_km2: float = 12.0
    coord_base_min: float = 60.0     # 创始人协调：初次沟通、日程、现场确认（远程）【假设】
    coord_item_min: float = 20.0     # 每件：拍照指导、代写刊登文案、和买家沟通、确认去向【假设】
    founder_hourly: float = 2500.0   # 创始人工时计价（F 的成功标准）
    carrier_min_hours: float = 2.0   # 委托承运（两人）最低计费时长【假设：参照赤帽 2h 基本】
    trip_km: float = 3.0             # 卖家→各买家平均道路距离【假设，同城】
    pickup_setup_min: float = 10.0   # 到卖家处的准备（和卖家确认、保护）
    pickup_item_min: float = 12.0    # 每件从室内搬到车上（两人）
    insurance_per_job: float = 300.0
    damage_rate_per_item: float = 0.02
    avg_claim_yen: float = 10000.0
    cs_min_per_job: float = 15.0     # 客服（不含协调）
    fail_rate: float = 0.05          # 买家临时取消/不在 → 一次空跑（按一次送达停靠的成本计）
    cac_per_job: float = 2000.0      # 每单获客（单边，一般只用一次）；渠道获客 0–300


def clearance_job(c: ClearanceParams, p: Params | None = None) -> dict:
    """返回一次出清服务的收支（円/次）。承运按两人小时计费（含车），不足最低时长按最低时长。"""
    p = p or replace(Params(), **ITEM_PRESETS["large"])
    v = _speed(p)
    n_del = c.items * c.deliver_share
    crew_h = _crew_hourly(p)
    park = p.park_min
    if n_del > 0 and c.delivery_mode == "batched":
        q = replace(p, orders_per_day=c.batched_orders_per_day, area_km2=c.batched_area_km2, tw_hours=9.0)
        u = unit_economics("batch", q)
        per_item = u["driver_vehicle"] + u["v_stop_cash"]
        minutes, km = u["min_per_order"] * n_del, u["km_per_order"] * n_del
        carrier, parking = per_item * n_del, 0.0
    elif n_del > 0 and c.delivery_mode == "charter":
        minutes = (2 * p.depot_km / v * 60                      # 出车、收车
                   + park + c.pickup_setup_min + c.pickup_item_min * n_del   # 卖家处装车
                   + n_del * (c.trip_km / v * 60 + park + p.service_min))    # 逐个送达
        km = 2 * p.depot_km + n_del * c.trip_km
        carrier = max(c.carrier_min_hours, minutes / 60) * crew_h + km * p.fuel_yen_per_km
        parking = (1 + n_del) * p.paid_parking_share * p.paid_parking_yen
    else:
        minutes = km = carrier = parking = 0.0
    insured_items = n_del if c.delivery_mode != "buyer_pays" else 0.0
    founder = (c.coord_base_min + c.coord_item_min * c.items) / 60 * c.founder_hourly
    revenue = c.fee / (1 + p.tax_rate)
    var = dict(
        carrier=carrier, parking=parking, founder=founder,
        payment=p.payment_rate * c.fee,
        insurance=c.insurance_per_job + c.damage_rate_per_item * insured_items * c.avg_claim_yen,
        cs=c.cs_min_per_job / 60 * p.cs_hourly,
        failed=c.fail_rate * (carrier / max(n_del, 1) if carrier else 0.0),
    )
    cost = sum(var.values())
    contribution = revenue - cost
    return dict(fee=c.fee, items=c.items, deliver_share=c.deliver_share, revenue=revenue, carrier_min=minutes,
                cost=cost, contribution=contribution, contribution_ex_founder=contribution + founder,
                after_cac=contribution - c.cac_per_job, founder_hours=founder / c.founder_hourly,
                **{f"v_{k}": x for k, x in var.items()})


# ---------------------------------------------------------------------------
# 敏感性
# ---------------------------------------------------------------------------
SENS = [  # (参数, 低值, 高值, 说明)
    ("orders_per_day", 15, 60, "订单密度（单/日，6km²）"),
    ("area_km2", 3, 15, "服务区面积（越大=平均距离越长）"),
    ("tw_hours", 1.5, 8, "时间窗宽度（h）"),
    ("late_cancel_rate", 0.01, 0.12, "排线后取消率"),
    ("fail_rate", 0.01, 0.08, "上门失败率"),
    ("service_min", 6, 20, "每次停靠作业时间（含楼层/电梯）"),
    ("driver_hourly", 2000, 3500, "司机含车时薪"),
    ("commission_rate", 0.0, 0.10, "商品佣金（0=纯物流；10%×成交价 7,000）"),
    ("two_person_share", 0.0, 0.3, "两人搬运比例"),
    ("paid_parking_share", 0.1, 0.8, "付费停车比例"),
]


def tornado(mode: str, p: Params, metric: str = "contribution") -> list[dict]:
    base = city_month(mode, p)[metric]
    rows = []
    for name, lo, hi, desc in SENS:
        a = city_month(mode, replace(p, **{name: lo}))[metric]
        b = city_month(mode, replace(p, **{name: hi}))[metric]
        rows.append(dict(param=name, desc=desc, low=lo, high=hi, at_low=a, at_high=b, base=base,
                         swing=abs(b - a)))
    rows.sort(key=lambda r: -r["swing"])
    return rows


def grid(mode: str, p: Params, metric: str = "contribution",
         densities=(10, 15, 20, 30, 40, 60, 80, 120), tws=(1.5, 2, 3, 4, 6, 8)) -> list[list]:
    out = []
    for D in densities:
        row = [D]
        for tw in tws:
            q = replace(p, orders_per_day=float(D), tw_hours=tw, fixed_tw_hours=tw)
            row.append(round(city_month(mode, q)[metric]))
        out.append(row)
    return out


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------
def _parse_set(items):
    kw = {}
    for it in items or []:
        k, v = it.split("=", 1)
        if k not in Params.__dataclass_fields__:
            raise SystemExit(f"unknown param {k}")
        if k == "item_paid_via_platform":
            kw[k] = v.lower() in ("1", "true", "yes")
            continue
        kw[k] = None if v == "None" else (int(v) if k in ("hubs", "fixed_cycle_days", "crew_size") else float(v))
    return kw


def _fmt(x):
    return f"{x:,.0f}" if isinstance(x, (int, float)) and abs(x) >= 10 else (f"{x:.2f}" if isinstance(x, float) else str(x))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--city", default="tokyo_bay", choices=list(CITY_PRESETS))
    ap.add_argument("--items", default="small", choices=list(ITEM_PRESETS))
    ap.add_argument("--basis", default="v03", choices=["v03", "old"], help="old = v0.1/v0.2 口径（仅对照）")
    ap.add_argument("--set", nargs="*")
    ap.add_argument("--out", default=os.path.join(os.path.dirname(__file__), "outputs"))
    a = ap.parse_args()
    old = dict(OLD_BASIS, **({"park_min": OLD_BASIS_LARGE_PARK} if a.items == "large" else {})) if a.basis == "old" else {}
    p = replace(Params(), **{**ITEM_PRESETS[a.items], **old, **CITY_PRESETS[a.city], **_parse_set(a.set)})
    os.makedirs(a.out, exist_ok=True)
    tag = a.city if a.items == "small" else f"{a.city}_{a.items}"

    print(f"== 城市预设 {a.city}；服务区 {p.area_km2} km²，日订单 {p.orders_per_day:g} "
          f"（{p.orders_per_day / p.area_km2:.1f} 单/km²/日）==")
    keys = ["label", "vehicles", "orders_per_vehicle", "max_orders_per_vehicle", "min_per_order", "km_per_order",
            "revenue", "driver_vehicle", "variable", "contribution", "cac_per_order", "contribution_after_cac",
            "profit_month"]
    rows = [city_month(m, p) for m in MODES]
    with open(os.path.join(a.out, f"unit_economics_{tag}.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)
    for r in rows:
        print("  " + " | ".join(f"{k}={_fmt(r[k])}" for k in keys))

    be_rows = []
    for m in MODES:
        b1 = breakeven(m, p, "contribution")
        b2 = breakeven(m, p, "contribution_after_cac")
        b3 = breakeven(m, p, "profit_month")
        be_rows.append(dict(mode=m, label=MODE_LABEL[m], d_contrib=b1, d_after_cac=b2, d_city=b3,
                            dens_contrib=b1 / p.area_km2 if b1 else None,
                            dens_after_cac=b2 / p.area_km2 if b2 else None,
                            dens_city=b3 / p.area_km2 if b3 else None))
    with open(os.path.join(a.out, f"breakeven_{tag}.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(be_rows[0].keys()))
        w.writeheader()
        w.writerows(be_rows)
    print("\n== 盈亏平衡日订单量（服务区内）==")
    for r in be_rows:
        print(f"  {r['label']}: 每单贡献≥0 需 {r['d_contrib']} 单/日；扣获客后≥0 需 {r['d_after_cac']}；"
              f"城市月度（含固定成本）≥0 需 {r['d_city']}")

    for m in ("batch", "fixed"):
        t = tornado(m, p)
        with open(os.path.join(a.out, f"tornado_{m}_{tag}.csv"), "w", newline="") as f:
            w = csv.DictWriter(f, fieldnames=list(t[0].keys()))
            w.writeheader()
            w.writerows(t)
        g = grid(m, p)
        with open(os.path.join(a.out, f"grid_density_tw_{m}_{tag}.csv"), "w", newline="") as f:
            w = csv.writer(f)
            w.writerow(["orders_per_day\\tw_hours", 1.5, 2, 3, 4, 6, 8])
            w.writerows(g)
    sc_rows = []
    for sname, kw in SCENARIOS.items():
        q = replace(p, **kw)
        for m in MODES:
            row = dict(scenario=sname, mode=m, label=MODE_LABEL[m])
            for D in (20, 40, 80):
                qd = replace(q, orders_per_day=float(D))
                u = city_month(m, qd)
                row[f"contrib@{D}"] = round(u["contribution"])
                row[f"after_cac@{D}"] = round(u["contribution_after_cac"])
                row[f"fee_needed@{D}"] = round(required_fee(m, qd))
            for met in ("contribution", "contribution_after_cac", "profit_month"):
                row[f"be_{met}"] = breakeven(m, q, met)
            sc_rows.append(row)
    with open(os.path.join(a.out, f"scenarios_{tag}.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(sc_rows[0].keys()))
        w.writeheader()
        w.writerows(sc_rows)
    print("\n== 情景（每单贡献 / 扣获客后 / 保本所需运费，元；盈亏平衡日订单）==")
    for r in sc_rows:
        print(f"  [{r['scenario']}] {r['label']}: @40单 贡献 {r['contrib@40']}，扣获客 {r['after_cac@40']}，"
              f"所需运费 {r['fee_needed@40']} | 平衡日单量 贡献 {r['be_contribution']} / 扣获客 "
              f"{r['be_contribution_after_cac']} / 城市 {r['be_profit_month']}")

    print("\n== 敏感性（batch，每单贡献，元）==")
    for r in tornado("batch", p):
        print(f"  {r['desc']}: {r['low']}→{_fmt(r['at_low'])}  /  {r['high']}→{_fmt(r['at_high'])}")


if __name__ == "__main__":
    main()
