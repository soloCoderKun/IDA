// 离线走查：用 file:// 打开 dist/index.html，任何网络请求或页面报错都算失败。
// 第一台手机装了容器接口桩（模拟 window.xhs.miniTool），检查 Storage、相册、发笔记、评论区；
// 第二台手机没有容器接口，检查降级；最后用第一局的起点码在第二台手机复现同一个出生。
// 用法：node marketing/life-sim/xhs-minitool/test.mjs [截图目录]
import { createRequire } from "module";
import path from "path";
import { fileURLToPath } from "url";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const here = path.dirname(fileURLToPath(import.meta.url));
const url = "file://" + path.join(here, "dist", "index.html");
const shots = process.argv[2];
const problems = [];
const store = {};
const calls = [];

async function phone(browser, withStub) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route("**/*", (r) => (r.request().url().startsWith("file://") ? r.continue() : (problems.push("网络请求：" + r.request().url()), r.abort())));
  const p = await ctx.newPage();
  p.on("pageerror", (e) => problems.push("页面报错：" + e.message));
  if (withStub) {
    await p.exposeFunction("__stub", (name, arg) => {
      calls.push(name);
      if (name === "setStorage") { store[arg.key] = arg.data; return { errMsg: "setStorage:ok" }; }
      if (name === "getStorage") { if (!(arg.key in store)) throw { errMsg: "getStorage:fail" }; return { errMsg: "getStorage:ok", data: store[arg.key] }; }
      if (name === "writeTempFile") return { filePath: "/tmp/x.png" };
      if (name === "interactionOpenApi") return { routed: true };
      if (name === "getWindowInfo") return { errMsg: "getWindowInfo:ok", windowWidth: 390, windowHeight: 844, statusBarHeight: 44, safeArea: { left: 0, top: 44, right: 390, bottom: 810, width: 390, height: 766 }, menuButtons: { capsule: { left: 296, top: 50, right: 382, bottom: 82, width: 86, height: 32 }, back: null, me: null, share: null } };
      return { errMsg: name + ":ok" };
    });
    await p.addInitScript(() => {
      const m = {};
      ["getStorage", "setStorage", "writeTempFile", "saveImageToPhotosAlbum", "postNote", "interactionOpenApi", "getWindowInfo"].forEach((n) => (m[n] = (a) => window.__stub(n, a)));
      window.xhs = { launchOptions: { miniToolEnv: { buildVersion: 9550001 } }, miniTool: m };
    });
  }
  await p.goto(url);
  return p;
}

async function live(p, tag) {
  await p.click("#go");
  for (let i = 0; i < 6000; i++) {
    if (await p.$("#cardc")) break;
    const intro = await p.$("#okintro"); if (intro) { await intro.click(); continue; }
    const o = await p.$$("[data-o]"); if (o.length) { await o[i % o.length].click(); continue; }
    if (i % 11 === 0) { const k = await p.$$('[data-k][data-d="1"]'); if (k.length) await k[i % k.length].click().catch(() => {}); const c = await p.$$("#chips button:not([disabled])"); if (c.length) await c[0].click().catch(() => {}); }
    if (shots && tag === "a" && i === 140) await p.screenshot({ path: path.join(shots, "flow.png"), fullPage: true });
    if (i > 150) await p.click("#scene").catch(() => {});
    await p.waitForTimeout(90);
  }
  if (!(await p.$("#cardc"))) problems.push(tag + "：没有走到结局");
  return (await p.textContent("#code")).trim();
}

const browser = await chromium.launch();
const a = await phone(browser, true);
await a.waitForSelector("#skip");
if (shots) await a.screenshot({ path: path.join(shots, "intro.png"), fullPage: true });
await a.click("#skip");
await a.click("#rand");
await a.click("#twb"); await a.waitForSelector("#go", { state: "visible" });
const birthA = await a.textContent("#twb");
const padTop = await a.evaluate(() => getComputedStyle(document.querySelector(".wrap")).paddingTop);
if (padTop !== "92px") problems.push("顶部没有避让胶囊（padding-top = " + padTop + "）");
const markBox = await a.evaluate(() => document.querySelector(".top").getBoundingClientRect().top);
if (markBox < 82) problems.push("标题仍在胶囊区域内（top = " + markBox + "）");
const codeA = await live(a, "a");
await a.waitForTimeout(500);
if (shots) await a.screenshot({ path: path.join(shots, "end.png"), fullPage: true });
await a.click("#savec"); await a.waitForTimeout(400);
await a.click("#postc"); await a.waitForTimeout(400);
await a.click("#cmtc"); await a.waitForTimeout(400);
for (const n of ["setStorage", "saveImageToPhotosAlbum", "postNote", "interactionOpenApi", "writeTempFile"]) if (!calls.includes(n)) problems.push("没有调用 " + n);
await a.reload(); await a.waitForTimeout(800);
if (await a.$("#skip")) problems.push("第二次打开仍然播放开场");
const shelf = await a.$$(".pc");
if (shelf.length !== 1) problems.push("重新打开后没有恢复记录（看到 " + shelf.length + " 条）");

const b = await phone(browser, false);
await b.click("#skip");
await b.click("#usecode");
await b.fill("#codein", codeA.toLowerCase().replace(/-/g, " "));
await b.click("#codego");
await b.click("#twb"); await b.waitForSelector("#go", { state: "visible" });
const birthB = await b.textContent("#twb");
if (birthA !== birthB) problems.push("起点码复现失败：" + birthA + " / " + birthB);
await live(b, "b");
await b.click("#savec"); await b.waitForTimeout(300);
const msg = await b.textContent("#sharemsg");
if (!/截图/.test(msg)) problems.push("无容器接口时没有降级提示：" + msg);
await b.click("#home");
if (!(await b.isVisible("#storenote"))) problems.push("无 Storage 时没有显示提示");
await browser.close();
console.log("出生：" + birthA + "\n起点码：" + codeA + "\n容器接口调用：" + [...new Set(calls)].join("、"));
if (problems.length) { console.log("✗\n" + problems.join("\n")); process.exit(1); }
console.log("✓ 离线走查通过");
