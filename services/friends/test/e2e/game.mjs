// Game mode end-to-end: self (8 scene cards) → title → 3 friends guess (1 joins the board) → report → share cards.
// Usage: BASE=http://localhost:8799 SHOTS=/path LANG_CODE=zh NICK=小林 node test/e2e/game.mjs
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
const save = (name, src) => SHOTS && writeFileSync(`${SHOTS}/${name}`, Buffer.from(src.split(",")[1], "base64"));

const me = await newPage();
await me.goto(`${BASE}/${L}`);
if (SHOTS) await me.screenshot({ path: `${SHOTS}/g-home-${L}.png`, fullPage: true });
await me.click(`a.mode.main`);
await me.fill("#nick", process.env.NICK || "小林");
await me.click("[data-next]");
const self = [2, 1, 0, 0, 3, 1, 0, 2]; // I N T J -ish
await play(me, self, `g-scene-${L}.png`);
await me.waitForURL(/\/me\//);
const ownerUrl = me.url().replace("?new=1", "");
if (SHOTS) await me.screenshot({ path: `${SHOTS}/g-me-new-${L}.png`, fullPage: true });
await me.click('[data-card="a"]');
await me.waitForSelector("#cardModal.on"); await me.waitForTimeout(400);
save(`g-card-a-${L}.png`, await me.locator("#cardImg").getAttribute("src"));
await me.click("[data-close]");
const invite = (await me.locator("#invite input[type=text]").inputValue()).replace("?ch=link", "?ch=wx");
const guesses = [[1, 1, 3, 1, 1, 1, 2, 1], [2, 1, 0, 3, 1, 1, 2, 1], [1, 3, 2, 1, 1, 0, 2, 3]];
for (let f = 0; f < 3; f++) {
  const p = await newPage();
  await p.goto(invite);
  if (SHOTS && f === 0) await p.screenshot({ path: `${SHOTS}/g-rate-${L}.png`, fullPage: true });
  await p.locator(".step.on .chip").nth(f).click();
  await p.click("[data-next]");
  await play(p, guesses[f], f === 0 ? `g-rate-scene-${L}.png` : "");
  await p.waitForURL(/thanks/);
  const num = await p.locator(".mnum").first().innerText();
  if (f === 0) {
    await p.fill('input[name="name"]', process.env.FRIEND || "阿杰");
    await p.click('form[action$="/name"] button');
    await p.waitForURL(/thanks/);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/g-thanks-${L}.png`, fullPage: true });
  }
  console.log("friend", f + 1, "match", num.replace(/\s/g, ""));
  if (f === 0) {
    await me.goto(ownerUrl);
    if (SHOTS) await me.screenshot({ path: `${SHOTS}/g-me-teaser-${L}.png`, fullPage: true });
  }
  await p.context().close();
}
await me.goto(ownerUrl);
if (SHOTS) await me.screenshot({ path: `${SHOTS}/g-me-report-${L}.png`, fullPage: true });
await me.click('.report [data-card="result"]:not([data-noqr])');
await me.waitForSelector("#cardModal.on"); await me.waitForTimeout(400);
save(`g-card-b-${L}.png`, await me.locator("#cardImg").getAttribute("src"));
await me.click("[data-close]");
await me.click('[data-card="result"][data-noqr]');
await me.waitForTimeout(500);
save(`g-card-b-noqr-${L}.png`, await me.locator("#cardImg").getAttribute("src"));
console.log("owner", ownerUrl);
console.log("errors:", errors.length ? errors : "none");
await browser.close();
if (errors.length) process.exit(1);
