// Research opt-in against a running server: off by default; opting in stores a snapshot once the report unlocks;
// opting out or deleting the page removes it. Needs STATS_KEY. Usage: BASE=http://localhost:8799 STATS_KEY=… node test/e2e/research.mjs
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require("/opt/node22/lib/node_modules/playwright")); }
const BASE = process.env.BASE || "http://localhost:8799";
const SHOTS = process.env.SHOTS || "";
const L = process.env.LANG_CODE || "zh";
const browser = await chromium.launch();
const errors = [];
async function newPage() {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && !/ERR_TUNNEL|cloudflareinsights/.test(m.text() + (m.location()?.url || "")) && errors.push(m.text()));
  return page;
}
async function play(page, picks, shotName) {
  for (let i = 0; i < 8; i++) {
    if (SHOTS && shotName && i === 1) await page.screenshot({ path: `${SHOTS}/${shotName}` });
    await page.locator(".step.on .choice").nth(picks[i]).click();
    await page.waitForTimeout(480);
  }
  await page.click(".step.on [data-submit]");
}
const KEY = process.env.STATS_KEY;
const fails = [];
const check = (ok, what) => { if (!ok) fails.push(what); };
const statsLine = async (p) => { await p.goto(`${BASE}/stats?key=${encodeURIComponent(KEY)}`); return (await p.locator("body").innerText()).match(/Research opt-ins: (\d+) \(snapshots (\d+)/); };
const me = await newPage();
const before = await statsLine(me);
await me.goto(`${BASE}/${L}`);
await me.click("a.mode.main"); await me.fill("#nick", "研究测试"); await me.click("[data-next]");
await play(me, [2, 1, 0, 0, 3, 1, 0, 2]);
await me.waitForURL(/\/me\//);
const ownerUrl = me.url().replace("?new=1", "");
check(await me.locator('form[action$="/research"] input[value="1"]').count() === 1, "research is off by default (agree button shown)");
const invite = await me.locator("#invite input[type=text]").inputValue();
await me.click('form[action$="/research"] button'); await me.waitForURL(/research=1/);
check(/谢谢|ありがとう|Thank/.test(await me.locator("body").innerText()), "opt-in confirmation shown");
let s = await statsLine(me);
check(+s[1] === +before[1] + 1 && +s[2] === +before[2], "opt-in counted, no snapshot before unlock");
for (const g of [[1, 1, 3, 1, 1, 1, 2, 1], [2, 1, 0, 3, 1, 1, 2, 1]]) {
  const p = await newPage(); await p.goto(invite); await p.locator(".step.on .chip").nth(0).click(); await p.click("[data-next]");
  await play(p, g); await p.waitForURL(/thanks/); await p.context().close();
}
await me.goto(ownerUrl); await me.waitForTimeout(800);
s = await statsLine(me);
check(+s[2] === +before[2] + 1, "snapshot stored after unlock");
await me.goto(ownerUrl); await me.click('form[action$="/research"] button');
s = await statsLine(me);
check(+s[1] === +before[1] && +s[2] === +before[2], "opting out deletes the snapshot");
await me.goto(ownerUrl); await me.click('form[action$="/research"] button'); await me.goto(ownerUrl); await me.waitForTimeout(800);
s = await statsLine(me); check(+s[2] === +before[2] + 1, "snapshot again after re-joining");
await me.goto(ownerUrl); me.on("dialog", (d) => d.accept());
await me.locator("details.danger summary").click(); await me.click('form[action$="/delete"] button'); await me.waitForTimeout(500);
s = await statsLine(me); check(+s[1] === +before[1] && +s[2] === +before[2], "deleting the page deletes the snapshot");
console.log("research e2e:", fails.length ? "FAILED " + fails.join("; ") : "ok", "| page errors:", errors.length ? errors : "none");
await browser.close();
process.exitCode = fails.length || errors.length ? 1 : 0;
