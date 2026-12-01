// Play the built mini tool offline in phone-sized browsers (separate "phones" = separate contexts):
// owner rates themself → profile code; two friends enter the code, guess → testimony codes;
// owner collects them → report; plus share cards and the no-code "guess a friend" mode.
// Any network request (anything not file:// or data:) fails the test. Usage: node test.mjs [shotsDir]
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require("/opt/node22/lib/node_modules/playwright")); }
const here = dirname(fileURLToPath(import.meta.url));
const SHOTS = process.argv[2] || "";
const URL = pathToFileURL(join(here, "dist/index.html")).href;
const browser = await chromium.launch();
const net = [], errors = [];
async function phone() {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, offline: true });
  const p = await ctx.newPage();
  p.on("request", (r) => { if (!/^(file|data):/.test(r.url())) net.push(r.url()); });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await p.goto(URL); await p.evaluate(() => document.fonts.ready);
  return p;
}
const shot = async (p, n) => { if (!SHOTS) return; await p.waitForTimeout(350); await p.screenshot({ path: join(SHOTS, `mt-${n}.png`), fullPage: true }); };
const saveCard = async (p, n) => {
  await p.waitForSelector("#modal:not([hidden])"); await p.waitForTimeout(300);
  if (SHOTS) writeFileSync(join(SHOTS, `mt-${n}.png`), Buffer.from((await p.locator("#card-img").getAttribute("src")).split(",")[1], "base64"));
  await p.click("#close");
};
async function play(p, picks, shotName) {
  for (let i = 0; i < 8; i++) { if (shotName && i === 1) await shot(p, shotName); await p.locator(".opt").nth(picks[i]).click(); await p.waitForTimeout(330); }
}

// Owner
const owner = await phone();
await shot(owner, "1-home");
await owner.click('[data-go="self"]'); await owner.fill("#nick", "小林"); await owner.click("#name-go");
const own = [1, 0, 2, 0, 3, 1, 0, 2];
await play(owner, own, "2-card");
await owner.waitForSelector("#s-result.on"); await shot(owner, "3-result");
const code = (await owner.locator("#r-code").innerText()).trim();
await owner.click("#make-card"); await saveCard(owner, "4-card");

// Two friends on their own phones
const tcodes = [], matches = [];
let nickRequired = "";
for (const [k, picks, fname] of [[0, [1, 0, 2, 1, 3, 1, 0, 2], "阿杰"], [1, [0, 2, 1, 0, 3, 3, 0, 1], "Momo 🐱"]]) {
  const f = await phone();
  // paste with spaces / line breaks / lowercase, like a messy copy from a comment
  await f.click('[data-go="code"]'); await f.fill("#code-in", " " + code.toLowerCase().replace(/-/g, " - ").replace(/(.{12})/, "$1\n") + "\n"); await f.click("#code-go");
  const masked = await f.locator("#masked").innerText();
  if (k === 0) { await shot(f, "5-code"); await f.click("#code-go"); nickRequired = await f.locator("#s-code.on").count() ? "stays on code screen" : "NOT REQUIRED"; }
  await f.fill("#code-nick", fname); await f.click("#code-go");
  await play(f, picks);
  await f.waitForSelector("#s-guessed.on");
  if (k === 0) { await shot(f, "6-guessed"); await f.click("#make-agent"); await saveCard(f, "7-agent"); }
  matches.push((await f.locator("#g-match").innerText()).replace(/\s/g, ""));
  tcodes.push((await f.locator("#g-code").innerText()).trim());
  if (k === 0) console.log("friend sees:", masked);
  await f.context().close();
}

// Owner collects
await owner.click("[data-home]"); await owner.click('[data-go="collect"]');
const prefilled = (await owner.inputValue("#p-in")).trim() === code;
await owner.fill("#t-in", tcodes[0].slice(0, -2)); await owner.click("#t-go");
const bad = await owner.locator("#t-err").innerText();
await shot(owner, "8a-collect-empty");
for (const t of tcodes) { await owner.fill("#t-in", t); await owner.click("#t-go"); }
await owner.fill("#t-in", tcodes[0]); await owner.click("#t-go");
const dup = await owner.locator("#t-err").innerText();
const list = (await owner.locator("#c-list").innerText()).replace(/\n+/g, " | ");
await shot(owner, "8-report");
await owner.click("#make-report"); await saveCard(owner, "9-report-card");
const report = (await owner.locator("#c-report").innerText()).replace(/\s+/g, " ").slice(0, 120);
// A third "phone" pastes the owner's profile code + both testimonies → same report (viewing someone else's report)
const viewer = await phone();
await viewer.click('[data-go="collect"]'); await viewer.fill("#p-in", code);
for (const t of tcodes) { await viewer.fill("#t-in", t.replace(/-/g, " ")); await viewer.click("#t-go"); }
const viewerSame = (await viewer.locator("#c-report").innerText()).replace(/\s+/g, " ").slice(0, 120) === report;
// Testimony against a different profile code (same nickname) is rejected
await viewer.click("#s-collect [data-back]"); await viewer.click('[data-go="self"]'); await viewer.fill("#nick", "小林"); await viewer.click("#name-go");
await play(viewer, [3, 3, 3, 3, 3, 3, 3, 3]); await viewer.waitForSelector("#s-result.on");
await viewer.click("[data-home]"); await viewer.click('[data-go="collect"]');
await viewer.fill("#t-in", tcodes[0]); await viewer.click("#t-go");
const crossErr = await viewer.locator("#t-err").innerText();

// No-code friend mode
await owner.click("#s-collect [data-back]"); await owner.click('[data-go="friend"]'); await owner.fill("#nick", "阿杰"); await owner.click("#name-go");
await play(owner, [0, 1, 2, 3, 0, 1, 2, 3]); await owner.waitForSelector("#s-result.on");

console.log("profile code:", code, "| testimonies:", tcodes.join(", "), "| matches:", matches.join(", "));
console.log("friend nickname required:", nickRequired, "| collect prefilled with own code:", prefilled);
console.log("truncated code →", bad, "| duplicate →", dup, "| other profile →", crossErr);
console.log("list:", list);
console.log("third phone rebuilds same report:", viewerSame);
console.log("report:", report);
console.log("network requests:", net.length ? net : "none", "| errors:", errors.length ? errors : "none");
await browser.close();
process.exitCode = net.length || errors.length || !prefilled || !viewerSame || nickRequired !== "stays on code screen" || !crossErr ? 1 : 0;
