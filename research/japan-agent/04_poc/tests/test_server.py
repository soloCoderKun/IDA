"""离线测试：用 httpx.MockTransport 回放 fixture（fixture 为按公开实现整理的合成样例，非实测响应）。
另外通过 MCP 内存客户端验证 tools/list 与 tools/call 协议层。"""
import asyncio, json, pathlib, sys
import httpx

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
import server  # noqa: E402

FX = pathlib.Path(__file__).parent / "fixtures"
calls = []


def handler(req: httpx.Request) -> httpx.Response:
    calls.append(str(req.url))
    p = req.url.path
    if p.endswith("/common/const/area.json"):
        return httpx.Response(200, text=(FX / "area.json").read_text())
    if p.endswith("/forecast/130000.json"):
        return httpx.Response(200, text=(FX / "forecast_130000.json").read_text())
    if p.endswith("/forecast/999999.json"):
        return httpx.Response(404)
    if p.endswith("/forecast/111111.json"):
        return httpx.Response(200, json=[{"unexpected": True}])
    if p.endswith("/subsidies"):
        return httpx.Response(200, text=(FX / "jgrants_subsidies.json").read_text())
    return httpx.Response(500)


def setup():
    calls.clear()
    server.set_client(httpx.Client(transport=httpx.MockTransport(handler)))


def test_find_office_and_cache():
    setup()
    r1 = server.jma_find_office("東京"); r2 = server.jma_find_office("osaka")
    assert r1["ok"] and r1["results"][0]["office_code"] == "130000"
    assert r2["results"][0]["office_code"] == "270000"
    assert len(calls) == 1  # area.json 被缓存


def test_forecast_normalized():
    setup()
    r = server.jma_forecast("130000")
    assert r["ok"] and r["areas"][0]["days"][1]["weather"] == "晴れ 時々 くもり"
    assert "出典" in r["license_note"]


def test_errors():
    setup()
    assert server.jma_forecast("13")["error"]["kind"] == "invalid_input"
    e = server.jma_forecast("999999")["error"]; assert e["kind"] == "upstream_http" and not e["retryable"]
    assert server.jma_forecast("111111")["error"]["kind"] == "schema_changed"
    assert server.jgrants_search("I")["error"]["kind"] == "invalid_input"


def test_jgrants():
    setup()
    r = server.jgrants_search("IT", limit=1)
    assert r["ok"] and r["total"] == 2 and len(r["results"]) == 1
    assert "acceptance=1" in calls[0] and "keyword=IT" in calls[0]


def test_mcp_protocol():
    setup()
    from mcp.shared.memory import create_connected_server_and_client_session as connect

    async def run():
        async with connect(server.mcp._mcp_server) as s:
            tools = {t.name for t in (await s.list_tools()).tools}
            assert tools == {"jma_find_office", "jma_forecast", "jgrants_search"}
            res = await s.call_tool("jma_forecast", {"office_code": "130000"})
            payload = json.loads(res.content[0].text)
            assert payload["publishing_office"] == "気象庁"
    asyncio.run(run())
