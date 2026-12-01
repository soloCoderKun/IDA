// "Save image" must actually produce a PNG file (desktop), and in WeChat the page must point to long-press instead.
// Usage: BASE=… OWNER=/me/<key> node test/e2e/save.mjs
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let chromium, devices;
try { ({ chromium, devices } = require("playwright")); } catch { ({ chromium, devices } = require("/opt/node22/lib/node_modules/playwright")); }
const BASE = process.env.BASE || "http://localhost:8799";
const OWNER = process.env.OWNER;
const browser = await chromium.launch();
let bad = 0;
// 1) Desktop: real download
{
  const ctx = await browser.newContext({ acceptDownloads: true });
  const p = await ctx.newPage();
  await p.goto(BASE + OWNER);
  for (const sel of ['[data-card="a"]', '.report [data-card="result"]:not([data-noqr])']) {
    if (!(await p.locator(sel).count())) continue;
    await p.locator(sel).first().click();
    await p.waitForSelector("#cardModal.on"); await p.waitForTimeout(300);
    const [dl] = await Promise.all([p.waitForEvent("download", { timeout: 8000 }), p.click("#cardSave")]);
    const path = await dl.path();
    const head = (await import("node:fs")).readFileSync(path).subarray(0, 8).toString("hex");
    const ok = head === "89504e470d0a1a0a" && dl.suggestedFilename().endsWith(".png");
    console.log("desktop", sel, dl.suggestedFilename(), ok ? "PNG ok" : "NOT PNG");
    if (!ok) bad++;
    await p.click("[data-close]");
  }
  await ctx.close();
}
// 2) WeChat UA: save button hidden, long-press hint shown, image is a data: URL (long-press savable)
{
  const ctx = await browser.newContext({ ...devices["iPhone 13"], userAgent: devices["iPhone 13"].userAgent + " MicroMessenger/8.0.50(0x18003231) NetType/WIFI Language/zh_CN" });
  const p = await ctx.newPage();
  await p.goto(BASE + OWNER);
  await p.locator('[data-card="a"]').first().click();
  await p.waitForSelector("#cardModal.on"); await p.waitForTimeout(300);
  const hint = await p.locator("#cardTipWx").isVisible();
  const saveHidden = !(await p.locator("#cardSave").isVisible());
  const src = (await p.locator("#cardImg").getAttribute("src")).slice(0, 22);
  console.log("wechat hint", hint, "save hidden", saveHidden, src);
  if (!hint || !saveHidden || !src.startsWith("data:image/png")) bad++;
  await ctx.close();
}
await browser.close();
console.log(bad ? "save test FAILED" : "save test ok");
process.exitCode = bad ? 1 : 0;
