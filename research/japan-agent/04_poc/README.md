# POC：日本公共数据最小 MCP Server（只读、无需 API key）

日期：2026-12-04。只在本地沙盒运行，未部署，没有注册任何服务。

## 内容
- `server.py`：3 个工具
  - `jma_find_office`：按名称查 気象庁 府県予報区代码（area.json，缓存 24h）
  - `jma_forecast`：短期天气预报，输出结构化结果，附带出处、取得时间、许可说明
  - `jgrants_search`：jGrants 公开 API 补助金检索
- `tests/`：用 httpx MockTransport 回放 fixture 的离线测试，另有一个 MCP 内存客户端的协议测试（tools/list、tools/call）。
- **fixture 是合成样例，不是实测响应。** 字段名按 デジタル庁官方 `digital-go-jp/jgrants-mcp-server`（`jgrants_mcp_server/core.py`，经 raw.githubusercontent.com 读取，2026-12-04）和常见的 気象庁 JSON 结构整理。

## 运行
```bash
python -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python -m pytest -q tests      # 结果：5 passed
.venv/bin/python server.py               # stdio MCP server
```

## 结论（事实 / 推断分开）
**事实（本次实测）**
1. 沙盒的出站代理拦截 `www.jma.go.jp`、`api.jgrants-portal.go.jp`、`api.e-stat.go.jp`、`houjin-bangou.nta.go.jp` 等日本政府域名（CONNECT 403），WebFetch 也是 ENOTFOUND。所以**没能测到真实的限流、延迟和数据质量**，live 调用只返回结构化的 `network` 错误（这一路径本身按设计工作）。
2. 用官方 Python SDK 写一个可用的只读 MCP Server，加上测试约 200 行，花了不到 1 小时。技术门槛很低。
3. 维护信号：PyPI 上 `mcp` 已发布 2.x（安装时为 2.3.0），`mcp.server.fastmcp` 改名为 `MCPServer`，v1 代码会直接 ImportError。本 POC 因此固定 `mcp<2`（1.30.0）。也就是说，即使上游数据接口不变，SDK 层的破坏性变更也会带来维护成本。
4. GitHub 上 気象庁 JSON 的 MCP 至少有 8 个，jGrants 的至少 6 个，其中包括デジタル庁官方的 `digital-go-jp/jgrants-mcp-server`（MIT，★51，created 2025-08-28）。见 04_tools_feasibility.md §2。

**推断**
- 「把一个无需 key 的公开 API 包成 MCP」不构成产品壁垒：复制成本按小时计，而且政府自己也在发布官方 MCP。
- 真正花工作量的地方不在协议层，而在：①上游非正式接口（気象庁 bosai JSON 无 SLA）的结构变化监测；②出处和许可的正确表示（政府標準利用規約 / PDL1.0 要求标注出处，且不得让人误认为是政府提供）；③跨数据源的实体对齐（法人番号 ↔ EDINET ↔ gBizINFO ↔ インボイス）；④日语地名/住所的规范化。
- 天气：若对外提供的是「自己生成的预报」，可能触及気象業務法 17 条（予報業務許可）。原样转发气象庁的预报一般不属于此，但要由专业人士确认（见主文档 §5）。

## 需要 key 而跳过的 API（申请条件见主文档 §2）
- 法人番号 Web-API：需申请アプリケーションID（国税庁审核）
- e-Stat API：需免费注册取得 appId
- gBizINFO API：需申请 API token
- EDINET API v2：需 Subscription-Key
- 不動産情報ライブラリ API：需申请 API key（审核）
- ODPT：需开发者注册（审核）
