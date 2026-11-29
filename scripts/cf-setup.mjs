// Cloudflare（無料枠）の初回セットアップ：D1 データベースを作り、wrangler.jsonc に ID を書き込む。
// 前提: `npx wrangler login` 済み、または環境変数 CLOUDFLARE_API_TOKEN（Workers / D1 の編集権限）
// 使い方: npm run cf:setup  →  npm run cf:deploy
//        プレビュー環境: npm run cf:setup -- --env preview  →  npm run cf:deploy:preview
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const wr = (...args) => execFileSync("npx", ["wrangler", ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });

const preview = process.argv.includes("--env") && process.argv[process.argv.indexOf("--env") + 1] === "preview";
const dbName = preview ? "ida-preview" : "ida";

const list = JSON.parse(wr("d1", "list", "--json"));
let db = list.find((d) => d.name === dbName);
if (!db) {
  console.log(`creating D1 database '${dbName}' …`);
  wr("d1", "create", dbName);
  db = JSON.parse(wr("d1", "list", "--json")).find((d) => d.name === dbName);
}
if (!db) throw new Error(`could not find D1 database '${dbName}'`);
const id = db.uuid ?? db.database_id ?? db.id;

const file = "wrangler.jsonc";
const src = readFileSync(file, "utf8");
// 対象の database_name の直後にある database_id だけを書き換える
const re = new RegExp(`("database_name":\\s*"${dbName}"[\\s\\S]*?"database_id":\\s*")[^"]*(")`);
if (!re.test(src)) throw new Error(`database_name '${dbName}' not found in ${file}`);
writeFileSync(file, src.replace(re, `$1${id}$2`));
console.log(`D1 '${dbName}' = ${id} → ${file}`);
console.log(preview ? "next: npm run cf:deploy:preview" : "next: npm run cf:deploy");
