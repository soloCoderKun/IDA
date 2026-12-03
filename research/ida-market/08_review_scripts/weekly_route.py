"""评审 F：每周 1 个固定线路日（时间换密度）+ 全部口径修正后的月贡献。
用法：python weekly_route.py <B 分支的 02_logistics_economics 目录>
修正：配送费按税込（/1.1）；纯物流撮合（无商品佣金）；合规停车（100% 付费、找车位 8 分）；每单获客 400。"""
import sys
sys.path.insert(0, sys.argv[1])
from dataclasses import replace
import model as M
L = replace(M.Params(), **M.ITEM_PRESETS["large"])
for fee in (7000, 8600):
    for D, A in ((10, 6), (20, 12), (40, 24)):
        p = replace(L, orders_per_day=D, area_km2=A, tw_hours=9, fee_batch=fee, paid_parking_share=1.0, park_min=8,
                    commission_rate=0, avg_item_price=0, cac_per_user=500.0)
        r = M.city_month("batch", p)
        net = r["contribution"] - r["revenue"] / 11
        m = D * 4.33
        print(f"fee {fee} 每周1天 D{D} {A}km²: 每单贡献(扣税) {net:.0f} 扣获客 {net-400:.0f}；月单 {m:.0f}；"
              f"月贡献 {(net-400)*m/1e4:.1f}万（未付创始人工资）")
