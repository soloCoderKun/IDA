// 生成本地用的 .dev.vars（随机密钥，不进仓库）。已存在就不动。
import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";

if (!existsSync(".dev.vars")) {
  const secret = () => randomBytes(32).toString("base64url");
  writeFileSync(
    ".dev.vars",
    [
      "ENVIRONMENT=local",
      "PUBLIC_ORIGIN=http://localhost:8799",
      "MAIL_MODE=local",
      "CONSOLE_ENABLED=true",
      `MASTER_KEY=${secret()}`,
      `ADMIN_TOKEN=${secret()}`,
      "",
    ].join("\n"),
    { mode: 0o600 },
  );
  console.log("已生成 .dev.vars（本地随机密钥）");
}
