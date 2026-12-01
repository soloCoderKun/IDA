// Going back must not force a new answer: "Next" works and re-tapping the chosen option moves on.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require("/opt/node22/lib/node_modules/playwright")); }
const BASE = process.env.BASE || "http://localhost:8799";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const step = () => page.locator(".step.on legend").first().innerText();
const fail = (m) => { console.error("FAIL", m); process.exitCode = 1; };
// Game
await page.goto(`${BASE}/zh/game`);
await page.fill("#nick", "回退测试");
await page.click("[data-next]");
for (let i = 0; i < 3; i++) { await page.locator(".step.on .choice").nth(1).click(); await page.waitForTimeout(480); }
await page.click(".step.on [data-back]"); await page.waitForTimeout(150);
await page.click(".step.on [data-back]"); await page.waitForTimeout(150);
if (!(await step()).includes("2 / 8")) fail("game back → card 2, got " + (await step()));
if (!(await page.locator(".step.on .nextbtn").isVisible())) fail("game next button hidden on answered card");
await page.locator(".step.on .choice").nth(1).click(); await page.waitForTimeout(250);
if (!(await step()).includes("3 / 8")) fail("re-tap chosen option should advance, got " + (await step()));
await page.click(".step.on [data-next]"); await page.waitForTimeout(150);
if (!(await step()).includes("4 / 8")) fail("next button should advance, got " + (await step()));
// Classic
await page.goto(`${BASE}/zh/classic`);
await page.fill("#nick", "回退测试");
await page.click("[data-next]");
for (let i = 0; i < 3; i++) { await page.locator(".step.on input[type=range]").fill("80"); await page.waitForTimeout(520); }
await page.click(".step.on [data-back]"); await page.waitForTimeout(150);
const before = await step();
await page.click(".step.on [data-next]"); await page.waitForTimeout(150);
if ((await step()) === before) fail("classic next after back did not advance");
console.log(process.exitCode ? "back test failed" : "back test ok");
await browser.close();
