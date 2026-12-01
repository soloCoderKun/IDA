// The combined profile stays hidden until the person taps the button (owner report and friend page).
// Usage: BASE=… OWNER=/me/<key> [SHOTS=…] node test/e2e/combine.mjs
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require("/opt/node22/lib/node_modules/playwright")); }
const BASE = process.env.BASE || "http://localhost:8799";
const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
await p.goto(BASE + process.env.OWNER);
const combo = p.locator("details.combine .combo").first();
let bad = 0;
if (await combo.isVisible()) { console.log("FAIL: combined profile visible before tapping"); bad++; }
await p.locator("details.combine summary").first().click();
await p.waitForTimeout(300);
if (!(await combo.isVisible())) { console.log("FAIL: not shown after tapping"); bad++; }
console.log("combined type:", (await p.locator(".combotype").first().innerText()).replace(/\s+/g, " "));
if (process.env.SHOTS) await p.locator("details.combine").first().screenshot({ path: `${process.env.SHOTS}/combine.png` });
await browser.close();
console.log(bad ? "combine test FAILED" : "combine test ok");
process.exitCode = bad ? 1 : 0;
