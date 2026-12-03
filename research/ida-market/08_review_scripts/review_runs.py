# 评审 F 复核脚本。用法见 README.md；参数为 B 分支 02_logistics_economics 目录（lowvol_sim.py 为其 sim/ 子目录）。
import sys
sys.path.insert(0, sys.argv[1])
from dataclasses import replace
import model as M
L = replace(M.Params(), **M.ITEM_PRESETS["large"])
def u(p, mode="batch"): return M.city_month(mode, p)
print("== R1 低日单量下大件批量（全天窗 9h）：每单司机车辆成本 / 每单贡献（不含获客）")
for fee in (6000, 7000, 8600):
    row=[]
    for D in (1,2,3,5,8,10,14,20,40):
        r=u(replace(L, orders_per_day=D, tw_hours=9, fee_batch=fee))
        row.append(f"D{D}:{r['driver_vehicle']:.0f}/{r['contribution']:.0f}")
    print(fee, " ".join(row))
print("\n== R2 含税修正：配送费和佣金按税込计，收入除以 1.1（成本侧不调整=对 B 有利）")
for fee in (6000, 7000, 8600):
    for D in (3, 14, 40):
        p=replace(L, orders_per_day=D, tw_hours=3, fee_batch=fee)
        r=u(p); tax=(r['revenue'])*(1-1/1.1)
        print(f" fee {fee} D{D}: 原贡献 {r['contribution']:.0f} → 扣消费税后 {r['contribution']-tax:.0f}")
print("\n== R3 纯物流撮合（无商品佣金，支付费只按运费计）")
for fee in (6000, 7000, 8600):
    p=replace(L, orders_per_day=40, tw_hours=3, fee_batch=fee, commission_rate=0.0, avg_item_price=0.0)
    r=u(p); tax=r['revenue']*(1-1/1.1)
    print(f" fee {fee} D40: 贡献 {r['contribution']:.0f}；再扣消费税 {r['contribution']-tax:.0f}")
print("\n== R4 城市平衡点：原口径 vs (无佣金 + 消费税)，获客 400/单，3h")
def be(p):
    for D in range(1,2001):
        q=replace(p, orders_per_day=float(D)); r=M.city_month("batch", q)
        tax=r['revenue']*(1-1/1.1)
        prof=(r['contribution']-tax-r['cac_per_order'])*q.orders_per_day*q.work_days_per_month-q.fixed_yen_per_month
        if prof>=0: return D
    return None
for fee in (6000,7000,8600):
    base=M.breakeven("batch", replace(L, fee_batch=fee, cac_per_user=500.0), "profit_month")
    adj=be(replace(L, fee_batch=fee, cac_per_user=500.0, commission_rate=0.0, avg_item_price=0.0))
    adj2=be(replace(L, fee_batch=fee, cac_per_user=500.0))
    print(f" fee {fee}: B 原口径 {base} 单/日；仅扣消费税 {adj2}；扣消费税且无佣金 {adj}")
print("\n== R5 创始人自营（固定成本降到 15 万/月）、扣消费税、无佣金、获客 400/单")
for fee in (6000,7000,8600):
    adj=be(replace(L, fee_batch=fee, cac_per_user=500.0, commission_rate=0.0, avg_item_price=0.0, fixed_yen_per_month=150000.0))
    print(f" fee {fee}: 平衡 {adj} 单/日")
print("\n== R6 停靠时间敏感（大件，fee 7000，D20，9h）")
for s in (12,15,18,22,25,30):
    r=u(replace(L, orders_per_day=20, tw_hours=9, fee_batch=7000, service_min=s))
    print(f" service {s} 分: 司机车辆/单 {r['driver_vehicle']:.0f} 贡献 {r['contribution']:.0f} 单车上限 {r['max_orders_per_vehicle']}")
print("\n== R7 用时间换密度：4 个社区（24km²）每周 1 个固定日，日单 = A 中值 1.5 单/日×7天×4 区≈42？ 按 A 中值平时 1.2–1.5/日")
for D,area in ((8,6),(10,6),(20,12),(40,24)):
    r=u(replace(L, orders_per_day=D, area_km2=area, tw_hours=9, fee_batch=7000))
    print(f" D{D} area{area}: 司机车辆/单 {r['driver_vehicle']:.0f} 贡献 {r['contribution']:.0f} 扣税 {r['contribution']-r['revenue']*(1-1/1.1):.0f} 月贡献(4天) {(r['contribution']-r['revenue']*(1-1/1.1))*D*4:.0f}")
