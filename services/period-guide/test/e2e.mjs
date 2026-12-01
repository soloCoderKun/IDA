// 端到端：离线打开 minitool/dist/index.html（file://，拦截任何网络请求），把 8 关 + 番外全部闯完，生成装备卡。
//  - mobile：装了容器接口桩（模拟 window.xhs.miniTool），检查 Storage 持久化（重开后进度还在）、存相册、发笔记、振动调用
//  - desktop：没有容器接口，进度只在内存，检查首页提示
// 用法：node scripts/build-minitool.mjs && OUT=截图目录 node test/e2e.mjs
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch (e) { ({ chromium } = require("/opt/node22/lib/node_modules/playwright")); }
const URL0 = process.env.BASE || "file://" + new URL("../minitool/dist/index.html", import.meta.url).pathname;
const OUT = process.env.OUT || ".";
const errors = [];

// 容器接口桩：存储和调用记录放在 Node 侧（exposeFunction），模拟「关掉再打开」后容器 Storage 仍在（仅测试用）
const STUB = `
(() => {
  const log = (n, a) => window.__stubLog(n, a ? JSON.stringify(a).slice(0, 80) : "");
  const W = window.innerWidth;
  const capsule = { left: W - 97, top: 51, right: W - 10, bottom: 83, width: 87, height: 32 };
  const info = { pixelRatio: 3, windowWidth: W, windowHeight: window.innerHeight, statusBarHeight: 47, safeArea: { left: 0, top: 47, right: W, bottom: window.innerHeight - 34, width: W, height: window.innerHeight - 81 },
    gestureArea: { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }, menuButtons: { capsule, back: null, me: null, share: null } };
  window.__capsule = capsule;
  window.xhs = { launchOptions: { miniToolEnv: { buildVersion: 9551003, windowInfo: info } }, miniTool: {
    getWindowInfo: () => { log("getWindowInfo"); return Promise.resolve(Object.assign({ errMsg: "getWindowInfo:ok" }, info)); },
    getStorage: (o) => { log("getStorage", o); return window.__stubGet(o.key).then((d) => ({ errMsg: "getStorage:ok", data: d || "" })); },
    setStorage: (o) => { log("setStorage", { key: o.key }); return window.__stubSet(o.key, o.data).then(() => ({ errMsg: "setStorage:ok" })); },
    writeTempFile: (o) => { log("writeTempFile", { len: o.data.length }); return Promise.resolve({ errMsg: "writeTempFile:ok", filePath: "/tmp/card.png" }); },
    saveImageToPhotosAlbum: (o) => { log("saveImageToPhotosAlbum", o); return Promise.resolve({ errMsg: "saveImageToPhotosAlbum:ok" }); },
    postNote: (o) => { log("postNote", { title: o.title, n: o.mediaInfo.image_resources.length }); return Promise.resolve({ errMsg: "postNote:ok" }); },
    vibrateShort: (o) => { log("vibrateShort", o); return Promise.resolve({ errMsg: "vibrateShort:ok" }); },
  } };
  document.addEventListener("DOMContentLoaded", () => {
    const c = document.createElement("div");
    c.setAttribute("style", "position:fixed;z-index:999;left:" + capsule.left + "px;top:" + capsule.top + "px;width:87px;height:32px;border-radius:16px;background:rgba(0,0,0,.55);color:#fff;font:14px/32px sans-serif;text-align:center;pointer-events:none");
    c.textContent = "··· ⨉";
    const n = document.createElement("div");
    n.setAttribute("style", "position:fixed;z-index:998;left:0;right:0;top:0;height:47px;background:rgba(0,0,0,.08);pointer-events:none");
    document.body.appendChild(c); document.body.appendChild(n);
  });
})();`;

async function overflow(page, where) {
  const o = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (o > 0) errors.push(`${where}: horizontal overflow ${o}px`);
}
async function checkBar(page, where, stub) {
  const r = await page.evaluate(() => { const b = [...document.querySelectorAll(".screen.on .back")][0]; if (!b) return null; const x = b.getBoundingClientRect(); return { top: x.top, left: x.left, right: x.right, bottom: x.bottom, w: x.width, h: x.height, cap: window.__capsule || null }; });
  if (!r) return;
  if (r.w < 44 || r.h < 44) errors.push(`${where}: back button smaller than 44×44 (${r.w}×${r.h})`);
  if (stub) {
    if (r.top < 47) errors.push(`${where}: back button under the status bar (top ${r.top})`);
    const c = r.cap; if (c && !(r.bottom <= c.top || r.top >= c.bottom || r.right <= c.left || r.left >= c.right)) errors.push(`${where}: back button overlaps the capsule`);
  }
}
async function playLevel(page, name, shots) {
  for (let guard = 0; guard < 80; guard++) {
    if (await page.locator("#v-level .win").count()) return;
    const next = page.locator("#v-level .footer .btn.big");
    if (await next.isEnabled()) {
      if (shots[guard]) { await page.waitForTimeout(450); await page.screenshot({ path: `${OUT}/${name}-${shots[guard]}.png` }); await overflow(page, shots[guard]); }
      await next.click(); continue;
    }
    // 需要先完成页面里的操作
    const items = page.locator("#v-level .item:not(.seen)");
    if (await items.count()) {
      await items.first().click();
      if (shots.sheet && !shots._sheet) { shots._sheet = 1; await page.waitForTimeout(450); await page.screenshot({ path: `${OUT}/${name}-${shots.sheet}.png` }); }
      await page.click("#sheet-close"); continue;
    }
    if (await page.locator("#v-level .opt:not(.picked)").count() === 5) { await page.click('#v-level .opt[data-g="tampon"]'); continue; }
    if (await page.locator("#v-level .fold").count()) { for (let i = 0; i < 3; i++) await page.locator("#v-level .fold").nth(i).click(); continue; }
    if (await page.locator("#v-level .slots").count()) {
      await page.evaluate(() => {
        const which = document.querySelector("#v-level .bar h2").textContent.indexOf("棉条") >= 0 ? "tampon" : "cup";
        for (const s of window.PG_DATA.ORDERS[which].steps) {
          const t = s.replace(/\[(\d+)\]/g, "$1");
          const b = [...document.querySelectorAll("#v-level .pool button")].find((x) => !x.hidden && x.textContent === t);
          b.click();
        }
      });
      if (shots.order && !shots._order) { shots._order = 1; await page.waitForTimeout(450); await page.screenshot({ path: `${OUT}/${name}-${shots.order}.png`, fullPage: true }); }
      continue;
    }
    if (await page.locator("#v-level .duo").count()) { await page.locator("#v-level .duo .btn").nth(1).click(); if (shots.myth && !shots._myth) { shots._myth = 1; await page.waitForTimeout(450); await page.screenshot({ path: `${OUT}/${name}-${shots.myth}.png` }); } continue; }
    if (await page.locator("#v-level .trio").count()) { await page.locator("#v-level .trio .btn").nth(1).click(); continue; }
    const dayBtn = page.locator("#v-level .event .btn").first();
    if (await dayBtn.count()) { await dayBtn.click(); if (shots.day && !shots._day) { shots._day = 1; await page.waitForTimeout(450); await page.screenshot({ path: `${OUT}/${name}-${shots.day}.png` }); } continue; }
    throw new Error(`${name}: stuck in level (no action found)`);
  }
  throw new Error(`${name}: level did not finish`);
}

async function run(name, viewport, scale, stub, quick) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: scale });
  const calls = [], store = {};
  if (stub) {
    await ctx.exposeFunction("__stubLog", (n) => { calls.push(n); });
    await ctx.exposeFunction("__stubGet", (k) => store[k] || "");
    await ctx.exposeFunction("__stubSet", (k, v) => { store[k] = v; });
    await ctx.addInitScript(STUB);
  }
  const page = await ctx.newPage();
  const net = [];
  await page.route("**/*", (r) => { const u = r.request().url(); if (u.startsWith("file:") || u.startsWith("data:") || u.startsWith("blob:")) r.continue(); else { net.push(u); r.abort(); } });
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${name}: console ${m.text()}`); });
  page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  page.on("dialog", (d) => d.accept());
  await page.goto(URL0);
  await page.waitForTimeout(400);
  await page.waitForTimeout(450); await page.screenshot({ path: `${OUT}/${name}-01-home.png` }); await overflow(page, name + " home");
  if (!stub) { const note = await page.textContent("#home-note"); if (!/无法保存进度/.test(note)) errors.push(`${name}: memory-only note missing (${note})`); }
  await page.click('[data-go="map"]');
  await page.waitForTimeout(450); await page.screenshot({ path: `${OUT}/${name}-02-map.png` }); await overflow(page, name + " map");
  await checkBar(page, name + " map", stub);
  // 顺序解锁：第 2 关、番外、装备卡一开始是锁着的，点了留在地图
  if ((await page.locator("#v-map .node.locked").count()) !== 9) errors.push(`${name}: expected 9 locked nodes at start, got ${await page.locator("#v-map .node.locked").count()}`);
  await page.locator("#v-map .node").nth(1).click(); await page.waitForTimeout(300);
  if (!(await page.locator("#v-map.on").count()) || !/先完成上一关/.test(await page.textContent("#toast"))) errors.push(`${name}: locked level 2 opened or no toast`);
  await page.waitForTimeout(450); await page.screenshot({ path: `${OUT}/${name}-02b-locked.png` });
  if (quick) {
    await page.locator("#v-map .node").nth(0).click(); await page.waitForTimeout(450);
    await page.screenshot({ path: `${OUT}/${name}-10-body-diagram.png` }); await overflow(page, name + " level"); await checkBar(page, name + " level", stub);
    console.log(name, "ok (quick)"); await ctx.close(); return;
  }
  const plan = [
    ["body", { 0: "10-body-diagram" }], ["gear", { sheet: "11-gear-sheet" }], ["scene", { 1: "12-scene-feedback" }], ["tampon", { 1: "13-direction", order: "14-order" }],
    ["cup", { 1: "15-cup-folds" }], ["myth", { myth: "16-myth" }], ["time", { day: "17-day" }], ["doctor", { 18: "18-doctor-list" }], ["cost", { 0: "19-cost" }],
  ];
  for (const [id, shots] of plan) {
    await page.locator("#v-map .node").nth(plan.findIndex((p) => p[0] === id)).click();
    if (id === "cost") await page.fill("#c-pad", "1.5");
    if (id === "body") await checkBar(page, name + " level", stub);
    await playLevel(page, name, shots);
    await page.waitForTimeout(reducedWait);
    if (id === "body" || id === "doctor") { await page.waitForTimeout(450); await page.screenshot({ path: `${OUT}/${name}-20-win-${id}.png` }); await overflow(page, name + " win"); }
    await page.click('#v-level .win [data-go="map"]');
  }
  await page.waitForTimeout(450); await page.screenshot({ path: `${OUT}/${name}-03-map-done.png` });
  const prog = await page.textContent("#v-map .prog");
  if (!/8 \/ 8/.test(prog)) errors.push(`${name}: map progress ${prog}`);
  await page.click('#v-map [data-go="bag"]');
  await page.waitForTimeout(450); await page.screenshot({ path: `${OUT}/${name}-04-bag.png` }); await overflow(page, name + " bag");
  await page.click('#v-bag [data-go="card"]');
  await page.click('#v-card .chip:nth-child(3)');
  await page.click("#v-card .btn.big");
  await page.waitForSelector("#v-card .card-out img");
  await page.waitForTimeout(450); await page.screenshot({ path: `${OUT}/${name}-05-card.png`, fullPage: true }); await overflow(page, name + " card");
  const src = await page.getAttribute("#v-card .card-out img", "src");
  writeFileSync(`${OUT}/${name}-card-output.png`, Buffer.from(src.split(",")[1], "base64"));
  await page.click("#v-card .row2 .btn:nth-child(1)"); await page.waitForTimeout(200);
  const saveMsg = await page.textContent("#v-card .card-out + .row2 + p");
  await page.click("#v-card .row2 .btn:nth-child(2)"); await page.waitForTimeout(200);
  // 出处弹层 + 参考资料
  await page.click('#v-card [data-go="back"]'); await page.waitForTimeout(100);
  await page.goto(URL0); await page.waitForTimeout(500);
  await page.click('[data-go="refs"]');
  await page.waitForTimeout(450); await page.screenshot({ path: `${OUT}/${name}-06-refs.png` }); await overflow(page, name + " refs");
  if (stub) {
    for (const n of ["getWindowInfo", "getStorage", "setStorage", "saveImageToPhotosAlbum", "postNote", "vibrateShort", "writeTempFile"]) if (calls.indexOf(n) < 0) errors.push(`${name}: container API not called: ${n}`);
    if (!/已保存到相册/.test(saveMsg)) errors.push(`${name}: save message: ${saveMsg}`);
    // 重开后进度还在（容器 Storage）
    await page.click('[data-go="back"]'); await page.click('[data-go="map"]'); await page.waitForTimeout(200);
    const p2 = await page.textContent("#v-map .prog");
    if (!/8 \/ 8/.test(p2)) errors.push(`${name}: progress not restored from container storage: ${p2}`);
  } else if (!/不支持保存到相册/.test(saveMsg)) errors.push(`${name}: save fallback message: ${saveMsg}`);
  if (net.length) errors.push(`${name}: network requests attempted: ${net.join(", ")}`);
  console.log(name, "ok", stub ? "(container stub)" : "(no container API)");
  await ctx.close();
}
const reducedWait = 900;
const browser = await chromium.launch();
await run("mobile", { width: 390, height: 844 }, 2, true);
await run("small", { width: 375, height: 667 }, 2, true, true);
await run("desktop", { width: 1280, height: 860 }, 1, false);
await browser.close();
console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "OK no errors");
process.exit(errors.length ? 1 : 0);
