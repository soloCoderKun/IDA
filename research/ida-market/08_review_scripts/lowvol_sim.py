# 评审 F 复核脚本。用法见 README.md；参数为 B 分支 02_logistics_economics 目录（lowvol_sim.py 为其 sim/ 子目录）。
import sys, random, statistics as st
sys.path.insert(0, sys.argv[1])
from dataclasses import replace
import simulate as S
sp0 = S.SimParams(); sp0.ortools_seconds = 3
sp = replace(sp0, **S.LARGE_KW)
for n in (2, 3, 5, 8, 12):
    for tw in (9,):
        res = {"p2p": [], "greedy": [], "ortools": []}
        for seed in range(3):
            rng = random.Random(777 + 100*n + seed)
            orders = S.gen_orders(n, tw, S.ALL_ZONES, sp, rng, items=S.ITEMS_LARGE)
            nodes = S.build_nodes(orders); km, tmin = S.matrices(nodes, sp)
            r1 = S.solve_p2p(orders, nodes, km, tmin, sp)
            r2 = S.solve_greedy(orders, nodes, km, tmin, sp)
            r3 = S.solve_ortools(orders, nodes, km, tmin, sp, init_routes=[r for r in r2 if r])
            for name, rt in (("p2p", r1), ("greedy", r2), ("ortools", r3)):
                s = S.summarize(rt, nodes, km, tmin, n, sp, name, {})
                res[name].append((s["cost_per_order"], s["vehicles"], s["served"]))
        print(f"大件 n={n} tw={tw}h: " + "  ".join(f"{k} ¥/单={st.mean(x[0] for x in v):,.0f} 车={st.mean(x[1] for x in v):.1f} 完成={st.mean(x[2] for x in v):.1f}" for k, v in res.items()))
