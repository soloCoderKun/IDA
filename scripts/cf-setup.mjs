// Cloudflare（無料枠）の初回セットアップ：D1 データベースを作り、wrangler.jsonc に ID を書き込む。
// 前提: `npx wrangler login` 済み、または環境変数 CLOUDFLARE_API_TOKEN（Workers / D1 の編集権限）
// 使い方: npm run cf:setup  →  npm run cf:deploy
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const wr = (...args) => execFileSync("npx", ["wrangler", ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });

const list = JSON.parse(wr("d1", "list", "--json"));
let db = list.find((d) => d.name === "ida");
if (!db) {
  console.log("creating D1 database 'ida' …");
  wr("d1", "create", "ida");
  db = JSON.parse(wr("d1", "list", "--json")).find((d) => d.name === "ida");
}
if (!db) throw new Error("could not find D1 database 'ida'");
const id = db.uuid ?? db.database_id ?? db.id;

const file = "wrangler.jsonc";
const src = readFileSync(file, "utf8");
const next = src.replace(/"database_id":\s*"[^"]*"/, `"database_id": "${id}"`);
writeFileSync(file, next);
console.log(`D1 'ida' = ${id} → ${file}`);
console.log("next: npm run cf:deploy");
