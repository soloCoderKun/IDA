# 08_review_scripts（评审 F 的复核脚本）

只读调用 B 分支（research/ida-market-b）的 `model.py` / `sim/simulate.py`，不修改 B 的代码。所有结果都是**参数假设下的模型或合成数据模拟结果，不是真实运营数据**。

```bash
git worktree add /tmp/b origin/research/ida-market-b
B=/tmp/b/research/ida-market/02_logistics_economics
python review_runs.py $B      # R1–R7：低单量、消费税、无佣金、城市平衡点、停靠时间、时间换密度
python runs2.py $B            # P1–P3：合规停车、扩大服务区、叠加修正后的平衡点
python weekly_route.py $B     # 每周固定线路日 + 全部修正后的月贡献
pip install ortools && python lowvol_sim.py $B/sim   # 大件 2–12 单/日的 PDPTW 模拟（合成数据）
```
