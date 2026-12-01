// End-to-end flow against a running server: self quiz → 3 friends rate → result unlocked → share image.
// Usage: BASE=http://localhost:8799 SHOTS=/path node test/e2e/flow.mjs
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require("/opt/node22/lib/node_modules/playwright")); }
const BASE = process.env.BASE || "http://localhost:8799";
const SHOTS = process.env.SHOTS || "";
const LANG = process.env.LANG_CODE || "zh";
const browser = await chromium.launch();
const errors = [];
async function newPage(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, ...opts });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && !/ERR_TUNNEL|cloudflareinsights/.test(m.text() + (m.location()?.url || "")) && errors.push(m.text()));
  return page;
}
async function answerAll(page, pattern, n) {
  for (let i = 0; i < n; i++) {
    const r = page.locator(".step.on input[type=range]");
    if (i === 1 && SHOTS && process.env.SHOT_SLIDER) await page.screenshot({ path: `${SHOTS}/slider-${LANG}.png` });
    await r.fill(String(pattern[i % pattern.length]));
    await page.waitForTimeout(520);
  }
  const chips = page.locator(".step.on .chip");
  for (const k of [0, 9, 15]) await chips.nth(k).click();
}
const me = await newPage();
await me.goto(`${BASE}/${LANG}`);
if (SHOTS) await me.screenshot({ path: `${SHOTS}/home-${LANG}-m.png`, fullPage: true });
await me.click(`a[href="/${LANG}/classic"]`);
await me.fill("#nick", process.env.NICK || "小林");
await me.click("[data-next]");
await answerAll(me, [20, 30, 80, 70, 85, 60, 25, 10], 32);
await me.click("[data-submit]");
await me.waitForURL(/\/me\//);
const ownerUrl = me.url();
if (SHOTS) await me.screenshot({ path: `${SHOTS}/me-locked-${LANG}.png`, fullPage: true });
const invite = await me.locator("#invite input[type=text]").inputValue();
console.log("owner", ownerUrl, "invite", invite);
for (let f = 0; f < 3; f++) {
  const p = await newPage();
  await p.goto(invite);
  if (SHOTS && f === 0) await p.screenshot({ path: `${SHOTS}/rate-${LANG}.png`, fullPage: true });
  await p.locator(".step.on .chip").nth(f).click();
  await p.click("[data-next]");
  if (SHOTS && f === 0) await p.screenshot({ path: `${SHOTS}/rate-q-${LANG}.png` });
  await answerAll(p, f === 2 ? [70, 45, 40, 30, 30, 55, 60, 70] : [95, 30, 25, 5, 5, 70, 75, 95], 16);
  await p.click("[data-submit]");
  await p.waitForURL(/thanks/);
  if (SHOTS && f === 2) await p.screenshot({ path: `${SHOTS}/thanks-${LANG}.png`, fullPage: true });
  // Second visit: already rated
  await p.goto(invite);
  if (!(await p.content()).includes("already") && !(await p.locator("h1").innerText()).length) throw new Error("no already state");
  await p.context().close();
}
await me.goto(ownerUrl.replace("?new=1", ""));
if (SHOTS) await me.screenshot({ path: `${SHOTS}/me-result-${LANG}.png`, fullPage: true });
await me.click('[data-card="result"]');
await me.waitForSelector("#cardModal.on");
await me.waitForTimeout(500);
const src = await me.locator("#cardImg").getAttribute("src");
if (SHOTS) {
  const b64 = src.split(",")[1];
  (await import("node:fs")).writeFileSync(`${SHOTS}/card-result-${LANG}.png`, Buffer.from(b64, "base64"));
}
await me.click("[data-close]");
await me.click('[data-card="invite"]');
await me.waitForTimeout(500);
const src2 = await me.locator("#cardImg").getAttribute("src");
if (SHOTS) (await import("node:fs")).writeFileSync(`${SHOTS}/card-invite-${LANG}.png`, Buffer.from(src2.split(",")[1], "base64"));
// Owner opening own invite link
await me.goto(invite);
const own = await me.locator("h1").innerText();
console.log("own-link:", own);
console.log("errors:", errors.length ? errors : "none");
await browser.close();
if (errors.length) process.exit(1);
