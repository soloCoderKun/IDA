// Play the built mini tool offline in a phone-sized browser: self mode, share card, friend mode, saved results.
// Any network request (anything not file://) fails the test. Usage: node marketing/fbti/xhs-minitool/test.mjs [shotsDir]
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require("/opt/node22/lib/node_modules/playwright")); }
const here = dirname(fileURLToPath(import.meta.url));
const SHOTS = process.argv[2] || "";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, offline: true });
const p = await ctx.newPage();
const net = [], errors = [];
p.on("request", (r) => { if (!r.url().startsWith("file:") && !r.url().startsWith("data:")) net.push(r.url()); });
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
const shot = async (n) => SHOTS && (await p.waitForTimeout(350), await p.screenshot({ path: join(SHOTS, `mt-${n}.png`), fullPage: true }));
await p.goto(pathToFileURL(join(here, "dist/index.html")).href);
await p.evaluate(() => document.fonts.ready);
await shot("1-home");
// self
await p.click('[data-go="self"]'); await p.fill("#nick", "小林"); await p.click("#name-go");
for (let i = 0; i < 8; i++) { if (i === 1) await shot("2-card"); await p.locator(".opt").nth([1, 0, 2, 0, 3, 1, 0, 2][i]).click(); await p.waitForTimeout(330); }
await p.waitForSelector("#s-result.on"); await shot("3-result");
const title = await p.locator("#r-title").innerText();
await p.click("#make-card"); await p.waitForSelector("#modal:not([hidden])"); await p.waitForTimeout(300);
const src = await p.locator("#card-img").getAttribute("src");
if (SHOTS) writeFileSync(join(SHOTS, "mt-4-card.png"), Buffer.from(src.split(",")[1], "base64"));
await p.click("#close"); await p.click("[data-home]");
// friend
await p.click('[data-go="friend"]'); await p.fill("#nick", "阿杰"); await p.click("#name-go");
const prompt = await p.locator("#prompt").innerText();
for (let i = 0; i < 8; i++) { await p.locator(".opt").nth(i % 4).click(); await p.waitForTimeout(330); }
await p.waitForSelector("#s-result.on"); await shot("5-friend-result");
await p.click("[data-home]"); await shot("6-home-saved");
const last = await p.locator("#last").innerText();
console.log("self title:", title, "| friend prompt:", prompt, "| saved:", last.replace(/\n/g, " / "));
console.log("network requests:", net.length ? net : "none", "| errors:", errors.length ? errors : "none");
await browser.close();
process.exitCode = net.length || errors.length ? 1 : 0;
