// 端到端：把所有关卡玩一遍，检查知识卡 8/8、装备卡生成、无横向滚动、无控制台错误、字体加载。
// BASE=http://localhost:8790 OUT=截图目录 node test/e2e.mjs
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require("/opt/node22/lib/node_modules/playwright")); }
const BASE = process.env.BASE || "http://localhost:8790";
const OUT = process.env.OUT || ".";
const browser = await chromium.launch();
const errors = [];
async function run(name, viewport, scale) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: scale });
  page.on("console", (m) => m.type() === "error" && errors.push(`${name}: ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  const res = await page.goto(BASE + "/", { waitUntil: "networkidle" });
  console.log(name, "status", res.status(), "robots:", res.headers()["x-robots-tag"] || "(none)");
  await page.screenshot({ path: `${OUT}/${name}-top.png` });
  // 1
  await page.click('[data-unlock="body"]');
  // 2
  for (const g of ["pad", "liner", "tampon", "cup", "pants"]) await page.click(`.gear-tabs [data-gear="${g}"]`);
  await page.click('.gear-tabs [data-gear="tampon"]');
  await page.locator("#s2").screenshot({ path: `${OUT}/${name}-gear.png` });
  // 3
  for (let i = 0; i < 6; i++) {
    await page.click('#game-scene .opt[data-g="tampon"]');
    if (i === 2) await page.locator("#s3").screenshot({ path: `${OUT}/${name}-scene.png` });
    await page.click("#game-scene .stepper .btn:last-child");
  }
  // 4 排序：按正确顺序点
  const src = (await import("node:fs")).readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
  const [tam, cup] = [...src.matchAll(/steps: (\[.*?\]),/g)].map((m) => JSON.parse(m[1]));
  await page.evaluate((o) => (window.__ORD = o), { tampon: tam, cup });
  for (const which of ["卫生棉条（导管式）", "月经杯"]) {
    await page.click(`#game-order .seg button:has-text("${which}")`);
    if (which === "月经杯") await page.click("#game-order .fold >> nth=1");
    const n = await page.locator("#game-order .order-pool button").count();
    // 正确顺序取自 app.js 的 steps 数组
    for (let k = 0; k < n; k++) {
      const pool = page.locator("#game-order .order-pool button:visible");
      const m = await pool.count();
      for (let j = 0; j < m; j++) {
        const txt = await pool.nth(j).innerText();
        if (await page.evaluate(([t, k, w]) => (w === "月经杯" ? window.__ORD.cup : window.__ORD.tampon)[k] === t, [txt, k, which])) { await pool.nth(j).click(); break; }
      }
    }
    await page.locator("#s4").screenshot({ path: `${OUT}/${name}-order-${which === "月经杯" ? "cup" : "tampon"}.png` });
  }
  // 5 迷思
  for (let i = 0; await page.locator("#game-myth .btn.false").count(); i++) { await page.click("#game-myth .btn.false"); if (i === 0) await page.locator("#s5").screenshot({ path: `${OUT}/${name}-myth.png` }); await page.click("#game-myth .verdict + p .btn"); }
  // 6 一天
  for (let i = 0; i < 6; i++) {
    const btn = page.locator("#game-day .event .btns .btn").first();
    await btn.click();
    if (i === 1) await page.locator("#s6").screenshot({ path: `${OUT}/${name}-day.png` });
    await page.click("#game-day .event button.btn.small:not(.ghost) >> text=/继续|总结/");
  }
  // 7 红绿灯
  for (let i = 0; i < 9; i++) { await page.click("#game-light .l-doc"); await page.click("#game-light .verdict + p .btn"); }
  // 8 卡片
  await page.click('#picker .chip:has-text("卫生棉条")');
  await page.click("#make-card");
  await page.waitForSelector("#card-out img");
  const prog = await page.textContent("#prog-text");
  console.log(name, "progress:", prog);
  if (prog !== "知识卡 8/8") errors.push(`${name}: progress ${prog}`);
  await page.locator("#s9").screenshot({ path: `${OUT}/${name}-card.png` });
  const dataUrl = await page.getAttribute("#card-out img", "src");
  const fs = await import("node:fs");
  fs.writeFileSync(`${OUT}/${name}-card-output.png`, Buffer.from(dataUrl.split(",")[1], "base64"));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (overflow > 0) errors.push(`${name}: horizontal overflow ${overflow}px`);
  const fontsOk = await page.evaluate(() => document.fonts.check('16px "PG Sans"', "经期小百科"));
  console.log(name, "overflow", overflow, "PG Sans loaded", fontsOk);
  await page.screenshot({ path: `${OUT}/${name}-full.png`, fullPage: true });
  await page.close();
}
await run("mobile", { width: 390, height: 844 }, 2);
await run("desktop", { width: 1440, height: 900 }, 1);
await browser.close();
console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "OK no errors");
process.exit(errors.length ? 1 : 0);
