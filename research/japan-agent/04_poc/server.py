"""最小 POC：日本公共数据 MCP Server（只读，无需 API key）。

数据源（均为公开、无需注册的接口）：
- 気象庁 防災情報 JSON（www.jma.go.jp/bosai/...）：非正式公开的网站内部 JSON，无 SLA，结构可能变更。
- デジタル庁 Jグランツ 公開 API（api.jgrants-portal.go.jp/exp/v1/public/...）：补助金检索。

设计要点（POC 想验证的内容，不是生产实现）：
- 输出带 source / fetched_at / license_note，便于 Agent 引用与核验；
- 统一错误结构，不把上游原始异常直接抛给模型；
- 对 area.json 做内存缓存，减少对官方服务器的访问；
- User-Agent 使用通用客户端名，不携带个人信息。
"""
from __future__ import annotations

import datetime as dt
import time
from typing import Any

import httpx
from mcp.server.fastmcp import FastMCP

JMA_BASE = "https://www.jma.go.jp/bosai"
JGRANTS_BASE = "https://api.jgrants-portal.go.jp/exp/v1/public"
UA = "jp-public-data-poc/0.1 (research prototype)"
JMA_NOTE = "出典：気象庁ホームページ（防災情報JSON）。政府標準利用規約に準拠した出典表示が必要。非公式JSONのため予告なく変更されうる。"
JGRANTS_NOTE = "出典：jGrants 公開API（デジタル庁）。利用規約の確認が必要。"

mcp = FastMCP("jp-public-data-poc")

_client: httpx.Client | None = None
_cache: dict[str, tuple[float, Any]] = {}


def client() -> httpx.Client:
    global _client
    if _client is None:
        _client = httpx.Client(timeout=10.0, headers={"User-Agent": UA})
    return _client


def set_client(c: httpx.Client) -> None:  # 测试注入
    global _client
    _client = c
    _cache.clear()


def _now() -> str:
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")


def _get_json(url: str, params: dict | None = None, ttl: float = 0) -> Any:
    key = url + repr(sorted((params or {}).items()))
    if ttl and key in _cache and time.time() - _cache[key][0] < ttl:
        return _cache[key][1]
    r = client().get(url, params=params)
    r.raise_for_status()
    data = r.json()
    if ttl:
        _cache[key] = (time.time(), data)
    return data


def _error(kind: str, message: str, retryable: bool) -> dict:
    return {"ok": False, "error": {"kind": kind, "message": message, "retryable": retryable}}


def _wrap(fn):
    try:
        return fn()
    except httpx.TimeoutException:
        return _error("upstream_timeout", "上游接口超时", True)
    except httpx.HTTPStatusError as e:
        code = e.response.status_code
        return _error("upstream_http", f"上游返回 HTTP {code}", code >= 500 or code == 429)
    except httpx.HTTPError as e:
        return _error("network", f"网络错误：{type(e).__name__}", True)
    except (KeyError, IndexError, TypeError, ValueError) as e:
        return _error("schema_changed", f"上游数据结构与预期不符：{type(e).__name__}: {e}", False)


@mcp.tool()
def jma_find_office(query: str) -> dict:
    """按名称（日文/英文，如「東京」「Osaka」）查找气象庁「府県予報区」代码 office_code，供 jma_forecast 使用。"""
    q = query.strip().lower()
    if not q:
        return _error("invalid_input", "query 不能为空", False)

    def run():
        areas = _get_json(f"{JMA_BASE}/common/const/area.json", ttl=86400)
        hits = [
            {"office_code": code, "name": o["name"], "en_name": o.get("enName")}
            for code, o in areas["offices"].items()
            if q in o["name"].lower() or q in (o.get("enName") or "").lower()
        ]
        return {"ok": True, "results": hits[:10], "source": f"{JMA_BASE}/common/const/area.json",
                "fetched_at": _now(), "license_note": JMA_NOTE}
    return _wrap(run)


@mcp.tool()
def jma_forecast(office_code: str) -> dict:
    """取得气象庁的短期天气预报（今明后天）。office_code 为 6 位数字，例如 东京都=130000。"""
    if not (office_code.isdigit() and len(office_code) == 6):
        return _error("invalid_input", "office_code 必须是 6 位数字，例如 130000", False)

    def run():
        url = f"{JMA_BASE}/forecast/data/forecast/{office_code}.json"
        data = _get_json(url, ttl=600)
        short = data[0]
        ts0 = short["timeSeries"][0]
        areas = []
        for a in ts0["areas"]:
            days = [
                {"date": t[:10], "weather": w.replace("　", " ")}
                for t, w in zip(ts0["timeDefines"], a.get("weathers", []))
            ]
            areas.append({"area": a["area"]["name"], "area_code": a["area"]["code"], "days": days})
        return {"ok": True, "publishing_office": short["publishingOffice"],
                "report_datetime": short["reportDatetime"], "areas": areas,
                "source": url, "fetched_at": _now(), "license_note": JMA_NOTE}
    return _wrap(run)


@mcp.tool()
def jgrants_search(keyword: str, accepting_only: bool = True, limit: int = 10) -> dict:
    """检索 jGrants 上的补助金（関键词至少 2 个字符）。accepting_only=True 只返回募集中。"""
    if len(keyword.strip()) < 2:
        return _error("invalid_input", "keyword 至少 2 个字符（jGrants API 的限制）", False)
    limit = max(1, min(limit, 50))

    def run():
        params = {"keyword": keyword.strip(), "sort": "created_date", "order": "DESC",
                  "acceptance": "1" if accepting_only else "0"}
        data = _get_json(f"{JGRANTS_BASE}/subsidies", params=params, ttl=600)
        items = [
            {"id": s.get("id"), "title": s.get("title"), "max_limit_yen": s.get("subsidy_max_limit"),
             "target_area": s.get("target_area_search"),
             "acceptance_end": s.get("acceptance_end_datetime")}
            for s in data.get("result", [])[:limit]
        ]
        return {"ok": True, "total": data.get("metadata", {}).get("resultset", {}).get("count", len(data.get("result", []))),
                "results": items, "source": f"{JGRANTS_BASE}/subsidies", "fetched_at": _now(),
                "license_note": JGRANTS_NOTE}
    return _wrap(run)


if __name__ == "__main__":
    mcp.run()  # stdio
