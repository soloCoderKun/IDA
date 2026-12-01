// Screenshots for the review checklist: 3 languages × mobile (390) / desktop (1440). Usage: BASE=… SHOTS=… OWNER=/me/key node test/e2e/shots.mjs
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require("/opt/node22/lib/node_modules/playwright")); }
const BASE = process.env.BASE || "http://localhost:8799";
const SHOTS = process.env.SHOTS;
const OWNER = process.env.OWNER || "";
const browser = await chromium.launch();
for (const [vp, w, h] of [["m", 390, 844], ["d", 1440, 900]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  for (const l of ["zh", "ja", "en"]) {
    for (const p of ["", "/research", "/privacy"]) {
      await page.goto(`${BASE}/${l}${p}`);
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      if (overflow) console.log("HORIZONTAL OVERFLOW", vp, l, p);
      await page.screenshot({ path: `${SHOTS}/${vp}-${l}${p.replace("/", "-") || "-home"}.png`, fullPage: true });
    }
    if (OWNER) {
      await page.goto(`${BASE}${OWNER}?lang=${l}`);
      await page.evaluate(() => document.fonts.ready);
      if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) console.log("HORIZONTAL OVERFLOW", vp, l, "owner");
      await page.screenshot({ path: `${SHOTS}/${vp}-${l}-result.png`, fullPage: true });
    }
  }
  await ctx.close();
}
await browser.close();
console.log("done");
