// 生成上架用图：图标（1024 / 512 / 256）和 3:4 封面（1080×1440）。源文件在 src/，用预装的 Chromium 截图。
// 用法：node minitool/listing/render.mjs
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch (e) { ({ chromium } = require("/opt/node22/lib/node_modules/playwright")); }
const here = dirname(fileURLToPath(import.meta.url));
const b = await chromium.launch();
async function render(file, w, h, out, scale = 1) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  await p.goto(pathToFileURL(join(here, "src", file)).href); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
  const missing = await p.evaluate(() => document.fonts.check('700 40px "PG Sans"', document.body.innerText));
  if (!missing) console.log("WARN: some characters may not be in the font subset:", file);
  await p.screenshot({ path: join(here, out) }); await p.close();
}
await render("icon.html", 1024, 1024, "icon-1024.png");
await render("icon.html", 1024, 1024, "icon-512.png", 0.5);
await render("icon.html", 1024, 1024, "icon-256.png", 0.25);
await render("cover.html", 1080, 1440, "cover-3x4-1080x1440.png");
await b.close();
console.log("ok");
