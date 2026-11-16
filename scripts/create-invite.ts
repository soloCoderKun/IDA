// 招待コードを発行する（ローカル SQLite 用）。使い方:
//   node --experimental-strip-types scripts/create-invite.ts <pool_id> "<pool name>" <CODE> [max_uses]
// Cloudflare D1 では: npx wrangler d1 execute ida --remote --command "INSERT INTO pools ...; INSERT INTO invites ..."
import { run } from "../src/lib/db.ts";

const [poolId, poolName, code, maxUses = "20"] = process.argv.slice(2);
if (!poolId || !poolName || !code) {
  console.error('usage: create-invite.ts <pool_id> "<pool name>" <CODE> [max_uses]');
  process.exit(1);
}
await run("INSERT OR IGNORE INTO pools (id, name) VALUES (?, ?)", poolId, poolName);
await run("INSERT INTO invites (code, pool_id, max_uses) VALUES (?, ?, ?)", code.toUpperCase(), poolId, Number(maxUses));
console.log(`invite ${code.toUpperCase()} → pool ${poolId} (max ${maxUses})`);
