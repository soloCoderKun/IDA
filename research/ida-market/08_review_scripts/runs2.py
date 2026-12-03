# 评审 F 复核脚本。用法见 README.md；参数为 B 分支 02_logistics_economics 目录（lowvol_sim.py 为其 sim/ 子目录）。
import sys
sys.path.insert(0, sys.argv[1])
from dataclasses import replace
import model as M
L = replace(M.Params(), **M.ITEM_PRESETS["large"])
def c(p): r=M.city_month("batch", p); return r
print("== P1 合规停车（100% 付费停车）+ 找车位/步行 5→8/10 分（大件，fee 7000，D20，9h）")
for share, pm in ((0.4,5),(1.0,5),(1.0,8),(1.0,10)):
    r=c(replace(L, orders_per_day=20, tw_hours=9, fee_batch=7000, paid_parking_share=share, park_min=pm))
    print(f" 付费停车 {share:.0%} 找车位 {pm} 分: 司机车辆 {r['driver_vehicle']:.0f} 停车 {r['v_stop_cash']:.0f} 贡献 {r['contribution']:.0f} 扣税 {r['contribution']-r['revenue']/11:.0f}")
print("\n== P2 扩大服务区以凑单量（大件，fee 7000，9h）")
for D,A in ((20,6),(20,60),(40,120),(60,240)):
    r=c(replace(L, orders_per_day=D, area_km2=A, tw_hours=9, fee_batch=7000))
    print(f" D{D} 面积{A}km²: 每单km {r['km_per_order']:.1f} 司机车辆 {r['driver_vehicle']:.0f} 贡献 {r['contribution']:.0f}")
print("\n== P3 叠加修正：合规停车(100%,8分)+消费税+无佣金(纯物流)，fee 7000/8600，城市平衡（获客400/单，固定95万 vs 15万）")
for fee in (7000, 8600):
  for fx in (950000.0, 150000.0):
    p=replace(L, fee_batch=fee, tw_hours=9, paid_parking_share=1.0, park_min=8, commission_rate=0, avg_item_price=0, cac_per_user=500.0, fixed_yen_per_month=fx)
    be=None
    for D in range(1,2001):
        r=M.city_month("batch", replace(p, orders_per_day=float(D)))
        prof=(r['contribution']-r['revenue']/11-r['cac_per_order'])*D*22-fx
        if prof>=0: be=D;break
    r=M.city_month("batch", replace(p, orders_per_day=40.0))
    print(f" fee {fee} 固定 {fx/1e4:.0f}万: @40 贡献(扣税) {r['contribution']-r['revenue']/11:.0f}；平衡 {be} 单/日")
