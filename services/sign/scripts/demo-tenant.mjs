// 开一个本地测试公司，打印测试台网址。先在另一个终端运行 npm run dev。
import { readFileSync, writeFileSync } from "node:fs";

const vars = Object.fromEntries(
  readFileSync(".dev.vars", "utf8")
    .split("\n")
    .filter((l) => l.includes("="))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
);
const name = process.argv[2] ?? "テスト株式会社";
const id = `demo-${Date.now().toString(36)}`;
const response = await fetch(`${vars.PUBLIC_ORIGIN}/admin/tenants`, {
  method: "POST",
  headers: { Authorization: `Bearer ${vars.ADMIN_TOKEN}`, "Content-Type": "application/json" },
  body: JSON.stringify({ id, name }),
});
if (!response.ok) throw new Error(`${response.status} ${await response.text()}`);
const { apiKey } = await response.json();
writeFileSync(".dev.demo.json", JSON.stringify({ id, name, apiKey }, null, 2), { mode: 0o600 });
console.log(`公司：${name}（${id}）\n测试台：${vars.PUBLIC_ORIGIN}/console/#${apiKey}`);
