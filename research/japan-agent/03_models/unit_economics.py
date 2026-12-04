#!/usr/bin/env python3
"""日本 Agent 工具：简化单位经济模型（保守 / 基准 / 乐观）。

用法:
    python3 unit_economics.py              # 读取同目录 params.json，输出 Markdown
    python3 unit_economics.py my.json      # 使用自定义参数文件

所有参数在 params.json 中，每个参数带 tag: V=已验证事实 / H=待测试假设。
本模型的作用是看「量级」和「哪个参数最敏感」，不是预测。
"""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SCEN = ["保守", "基准", "乐观"]
TARGETS = [1_000_000, 10_000_000]  # 月收入目标（日元）


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def v(block, key, i):
    return block[key]["value"][i]


def yen(x):
    if x is None or (isinstance(x, float) and math.isnan(x)):
        return "—"
    if abs(x) >= 1e8:
        return f"¥{x/1e8:.1f}亿"
    if abs(x) >= 1e4:
        return f"¥{x/1e4:,.0f}万"
    return f"¥{x:,.1f}"


def num(x):
    if x is None:
        return "—"
    if x == math.inf:
        return "不可达"
    if x >= 1e8:
        return f"{x/1e8:.1f}亿"
    if x >= 1e4:
        return f"{x/1e4:,.0f}万"
    return f"{x:,.0f}"


def fee_rate(p, i):
    g = p["global"]
    return v(g, "payment_fee_rate", i) * (1 + v(g, "consumption_tax_on_fees", i))


def team_fixed(p, team, i):
    t = p["team"][team]
    return v(t, "people_cost_month", i) + v(t, "infra_base_month", i) + v(t, "other_fixed_month", i)


# ---------------- 模式 A：按调用计费 API / 托管 MCP ----------------
def api_unit(p, i):
    a = p["api_usage"]
    bs = v(a, "browser_share", i)
    base = (v(a, "third_party_cost_per_call", i) + v(a, "llm_cost_per_call", i)
            + (1 - bs) * v(a, "compute_cost_per_call", i) + bs * v(a, "browser_cost_per_call", i))
    f = v(a, "failure_rate", i)
    fail_cost = f / (1 - f) * base * v(a, "retry_multiplier_on_fail", i)
    cost = (base + fail_cost) * (1 + v(a, "free_tier_cost_share", i))
    price = v(a, "price_per_1k_calls", i) / 1000
    net_price = price * (1 - fee_rate(p, i))
    support_per_call = v(a, "support_cost_per_paying_dev_month", i) / v(a, "avg_calls_per_paying_dev_month", i)
    contrib = net_price - cost - support_per_call
    maint = v(a, "maintenance_hours_per_connector_month", i) * v(a, "connectors", i) * v(a, "eng_hour_cost", i)
    return dict(base=base, fail_cost=fail_cost, cost=cost, price=price, net_price=net_price,
                support_per_call=support_per_call, contrib=contrib, maint=maint,
                gm=(net_price - cost) / price if price else float("nan"))


def api_section(p):
    a = p["api_usage"]
    out = ["## 模式 A：按有效调用计费（日本本地工具 API / 托管 MCP）\n"]
    out.append("| 指标 | " + " | ".join(SCEN) + " |")
    out.append("|---|---|---|---|")
    us = [api_unit(p, i) for i in range(3)]
    rows = [
        ("单价 / 1,000 次有效调用 (H)", [yen(u["price"] * 1000) for u in us]),
        ("每次有效调用直接成本（含失败重试、免费层补贴）", [yen(u["cost"]) for u in us]),
        ("　其中失败与重试成本", [yen(u["fail_cost"]) for u in us]),
        ("每次调用分摊支持成本", [yen(u["support_per_call"]) for u in us]),
        ("毛利率（扣支付费，未扣支持）", [f"{u['gm']*100:.0f}%" for u in us]),
        ("每次调用贡献（扣支持）", [yen(u["contrib"]) for u in us]),
        ("连接器维护（半固定，月）", [yen(u["maint"]) for u in us]),
    ]
    for name, vals in rows:
        out.append(f"| {name} | " + " | ".join(vals) + " |")
    out.append("")
    out.append("### 达到月收入目标所需规模\n")
    out.append("| 目标月收入 | 指标 | " + " | ".join(SCEN) + " |")
    out.append("|---|---|---|---|---|")
    for R in TARGETS:
        calls = [R / u["price"] for u in us]
        devs = [c / v(a, "avg_calls_per_paying_dev_month", i) for i, c in enumerate(calls)]
        gp = [R * (1 - fee_rate(p, i)) - calls[i] * us[i]["cost"] - devs[i] * v(a, "support_cost_per_paying_dev_month", i) - us[i]["maint"] for i in range(3)]
        out.append(f"| {yen(R)} | 月有效调用 | " + " | ".join(num(c) for c in calls) + " |")
        out.append(f"| | 付费开发者/团队 | " + " | ".join(num(d) for d in devs) + " |")
        out.append(f"| | 贡献利润（扣直接成本、支持、维护，未扣团队） | " + " | ".join(yen(g) for g in gp) + " |")
    out.append("")
    out.append("### 盈亏平衡（覆盖团队固定成本 + 连接器维护）\n")
    out.append("| 团队情景 | 指标 | " + " | ".join(SCEN) + " |")
    out.append("|---|---|---|---|---|")
    for team, label in [("low_resource", "低资源 1–2 人"), ("funded", "少量融资 4–6 人")]:
        fixed = [team_fixed(p, team, i) + us[i]["maint"] for i in range(3)]
        be = [fixed[i] / us[i]["contrib"] if us[i]["contrib"] > 0 else math.inf for i in range(3)]
        out.append(f"| {label} | 月固定成本 | " + " | ".join(yen(f) for f in fixed) + " |")
        out.append(f"| | 盈亏平衡月有效调用 | " + " | ".join(num(b) for b in be) + " |")
        out.append(f"| | 对应月收入 | " + " | ".join(yen(b * us[i]['price']) if b != math.inf else '不可达' for i, b in enumerate(be)) + " |")
    out.append("")
    return out, us


# ---------------- 模式 B/C：订阅 ----------------
def months_to_reach(target_n, new, churn, cap=120):
    ss = new / churn
    if target_n >= ss:
        return math.inf
    # N(t) = ss * (1 - (1-churn)^t)
    t = math.log(1 - target_n / ss) / math.log(1 - churn)
    return t if t <= cap else math.inf


def required_new_for_24m(target_n, churn):
    # 24 个月内达到 target_n 所需的每月新增付费
    return target_n * churn / (1 - (1 - churn) ** 24)


def sub_section(p, key, title):
    s = p[key]
    out = [f"## {title}\n"]
    out.append("| 指标 | " + " | ".join(SCEN) + " |")
    out.append("|---|---|---|---|")
    arpu = [v(s, "arpu_month", i) for i in range(3)]
    churn = [v(s, "monthly_churn", i) for i in range(3)]
    new = [v(s, "new_paid_per_month", i) for i in range(3)]
    cac = [v(s, "cac", i) for i in range(3)]
    contrib = [arpu[i] * (1 - fee_rate(p, i) - v(s, "cogs_rate", i)) for i in range(3)]
    ltv = [contrib[i] / churn[i] for i in range(3)]
    ss = [new[i] / churn[i] for i in range(3)]
    rows = [
        ("ARPU / 月 (H)", [yen(x) for x in arpu]),
        ("月流失 (H)", [f"{x*100:.1f}%" for x in churn]),
        ("每月新增付费 (H)", [num(x) for x in new]),
        ("单客户月贡献", [yen(x) for x in contrib]),
        ("LTV（贡献/流失）", [yen(x) for x in ltv]),
        ("LTV / CAC", [f"{ltv[i]/cac[i]:.1f}x" for i in range(3)]),
        ("CAC 回收期（月）", [f"{cac[i]/contrib[i]:.1f}" for i in range(3)]),
        ("稳态付费客户数（新增/流失）", [num(x) for x in ss]),
        ("稳态 MRR", [yen(ss[i] * arpu[i]) for i in range(3)]),
    ]
    for name, vals in rows:
        out.append(f"| {name} | " + " | ".join(vals) + " |")
    out.append("")
    out.append("| 目标月收入 | 指标 | " + " | ".join(SCEN) + " |")
    out.append("|---|---|---|---|---|")
    for R in TARGETS:
        n = [R / arpu[i] for i in range(3)]
        out.append(f"| {yen(R)} | 所需付费客户 | " + " | ".join(num(x) for x in n) + " |")
        out.append(f"| | 以当前新增速度达到所需月数 | " + " | ".join(
            (f"{months_to_reach(n[i], new[i], churn[i]):.0f}" if months_to_reach(n[i], new[i], churn[i]) != math.inf else "不可达（稳态不足）") for i in range(3)) + " |")
        out.append(f"| | 24 个月达到所需每月新增付费 | " + " | ".join(num(required_new_for_24m(n[i], churn[i])) for i in range(3)) + " |")
    out.append("")
    out.append("| 团队情景 | 盈亏平衡付费客户数（固定成本 + 获客支出） | " + " | ".join(SCEN) + " |")
    out.append("|---|---|---|---|---|")
    for team, label in [("low_resource", "低资源 1–2 人"), ("funded", "少量融资 4–6 人")]:
        be = [(team_fixed(p, team, i) + new[i] * cac[i]) / contrib[i] for i in range(3)]
        out.append(f"| {label} | 客户数 / 对应 MRR | " + " | ".join(f"{num(be[i])} / {yen(be[i]*arpu[i])}" for i in range(3)) + " |")
    out.append("")
    return out


# ---------------- 模式 D：企业 ----------------
def ent_section(p):
    e = p["enterprise"]
    out = ["## 模式 D：企业私有部署 / 数据许可 / 定制连接器\n"]
    out.append("| 指标 | " + " | ".join(SCEN) + " |")
    out.append("|---|---|---|---|")
    acv = [v(e, "acv_year", i) for i in range(3)]
    dcr = [v(e, "delivery_cost_rate", i) for i in range(3)]
    out.append("| 年合同额 ACV (H) | " + " | ".join(yen(x) for x in acv) + " |")
    out.append("| 交付成本率 (H) | " + " | ".join(f"{x*100:.0f}%" for x in dcr) + " |")
    out.append("| 销售周期（月, H） | " + " | ".join(str(v(e, 'sales_cycle_months', i)) for i in range(3)) + " |")
    for R in TARGETS:
        out.append(f"| 月收入 {yen(R)} 所需在约合同 | " + " | ".join(f"{R*12/acv[i]:.1f}" for i in range(3)) + " |")
    for team, label in [("low_resource", "低资源"), ("funded", "少量融资")]:
        be = [team_fixed(p, team, i) * 12 / (acv[i] * (1 - dcr[i])) for i in range(3)]
        out.append(f"| 盈亏平衡合同数（{label}） | " + " | ".join(f"{x:.1f}" for x in be) + " |")
    out.append("")
    return out


# ---------------- 敏感性：模式 A 基准情景 ----------------
def sensitivity(p):
    import copy
    keys = ["price_per_1k_calls", "llm_cost_per_call", "third_party_cost_per_call", "browser_share",
            "failure_rate", "avg_calls_per_paying_dev_month", "support_cost_per_paying_dev_month"]
    base_u = api_unit(p, 1)
    fixed = team_fixed(p, "low_resource", 1) + base_u["maint"]
    base_be = fixed / base_u["contrib"] if base_u["contrib"] > 0 else math.inf
    out = ["## 敏感性（模式 A，基准情景，低资源团队）：单个参数 ±50% 对盈亏平衡调用量的影响\n",
           "| 参数 | -50% | 基准 | +50% |", "|---|---|---|---|"]
    for k in keys:
        cells = []
        for m in (0.5, 1.5):
            q = copy.deepcopy(p)
            q["api_usage"][k]["value"][1] *= m
            u = api_unit(q, 1)
            f = team_fixed(q, "low_resource", 1) + u["maint"]
            cells.append(num(f / u["contrib"]) if u["contrib"] > 0 else "不可达")
        out.append(f"| {k} | {cells[0]} | {num(base_be)} | {cells[1]} |")
    out.append("")
    return out


def arch_section(p):
    import copy
    arch = p.get("architectures", {})
    out = ["## 架构对比（模式 A，基准单价与需求，覆盖成本参数）\n",
           "| 架构 | 每次有效调用成本 | 毛利率 | 盈亏平衡月调用（低资源） | 盈亏平衡月调用（少量融资） | 按成本 3 倍定价的最低单价 / 1k |",
           "|---|---|---|---|---|---|"]
    for name, ov in arch.items():
        if name.startswith("_"):
            continue
        q = copy.deepcopy(p)
        for k, val in ov.items():
            q["api_usage"][k]["value"][1] = val
        u = api_unit(q, 1)
        be = []
        for team in ("low_resource", "funded"):
            f = team_fixed(q, team, 1) + u["maint"]
            be.append(num(f / u["contrib"]) if u["contrib"] > 0 else "不可达")
        out.append(f"| {name} | {yen(u['cost'])} | {u['gm']*100:.0f}% | {be[0]} | {be[1]} | {yen(u['cost']*3*1000)} |")
    out.append("")
    return out


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "params.json")
    p = load(path)
    lines = ["# 单位经济模型输出（自动生成，勿手改）\n",
             f"参数文件：`{os.path.basename(path)}`。运行 `python3 unit_economics.py > results.md` 重新生成。",
             "除标 V 的参数外全部是**待测试假设**；结果只用于判断量级和敏感参数，不是预测。\n"]
    a, _ = api_section(p)
    lines += a
    lines += arch_section(p)
    lines += sensitivity(p)
    lines += sub_section(p, "subscription_dev", "模式 B：开发者 / 团队订阅（托管 MCP + 授权 + 监控）")
    lines += sub_section(p, "subscription_site", "模式 C：网站 / 服务商 Agent-ready SaaS")
    lines += ent_section(p)
    print("\n".join(lines))


if __name__ == "__main__":
    main()
