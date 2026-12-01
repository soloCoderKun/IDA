// Print growth stats from D1 via wrangler (no secret needed). Usage: npm run stats:preview | npm run stats
import { execFileSync } from "node:child_process";
const preview = process.argv.includes("--env") && process.argv.includes("preview");
const db = preview ? "friends-preview" : "friends";
const q = (sql) => JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", db, "--remote", "--json", "--command", sql, ...(preview ? ["--env", "preview"] : [])], { encoding: "utf8" }))[0].results;
const [t] = q(`SELECT (SELECT COUNT(*) FROM profiles) AS profiles, (SELECT COUNT(*) FROM ratings) AS ratings,
  (SELECT COUNT(*) FROM profiles WHERE rating_count >= 2) AS unlocked, (SELECT COUNT(*) FROM profiles WHERE ref IS NOT NULL) AS converted,
  (SELECT COALESCE(SUM(opens),0) FROM profiles) AS opens, (SELECT COUNT(*) FROM profiles WHERE email IS NOT NULL) AS emails`);
const perProfile = t.profiles ? t.ratings / t.profiles : 0;
const conv = t.ratings ? t.converted / t.ratings : 0;
console.log(`profiles ${t.profiles} · invite opens ${t.opens} · ratings ${t.ratings} · unlocked ${t.unlocked} · emails ${t.emails}`);
console.log(`ratings/profile ${perProfile.toFixed(2)} · rater→initiator ${(conv * 100).toFixed(1)}% · K ≈ ${(perProfile * conv).toFixed(2)}`);
console.table(q("SELECT day, metric, n FROM daily WHERE day >= date('now','-14 days') ORDER BY day DESC, metric"));
