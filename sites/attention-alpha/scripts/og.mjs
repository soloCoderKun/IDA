// OG 画像・ロゴ PNG を生成する（node scripts/og.mjs）。出力は src/assets/ に置き、Worker が静的に返す。
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const brand = readFileSync(here("../../../src/components/brand.ts"), "utf8");
const pick = (k) => new RegExp(`${k} = "([^"]+)"`).exec(brand)[1];
const L = pick("LEFT_BRACKET"), R = pick("RIGHT_BRACKET"), VB = pick("MARK_VIEWBOX");
const DOT = /DOT = \{ cx: ([\d.]+), cy: ([\d.]+), r: ([\d.]+) \}/.exec(brand).slice(1);
const AA = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" stroke-linecap="round"><path d="M24 24C30 13 43 13 43 24S30 35 24 24 5 13 5 24 18 35 24 24Z" stroke="#7f93a0" stroke-width="2.2"/><path d="M24 24C29 31 40 32 40 24S29 17 24 24 8 31 8 24 19 17 24 24Z" stroke="#c48b7e" stroke-width="2.2"/></svg>`;
const FONTS = `<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;1,400&family=Inter:wght@400;500&family=Zen+Old+Mincho:wght@500&display=block" rel="stylesheet">`;
// 背景の点：主页の網と同じく、静かな点と、ところどころ灯る線
function dots(seed) {
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const pts = Array.from({ length: 46 }, () => [620 + r() * 560, 40 + r() * 550, r()]);
  let out = "";
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    const [a, b] = [pts[i], pts[j]], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (d < 92) out += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${(i + j) % 7 === 0 ? "#c48b7e" : "#1e1d1f"}" stroke-opacity="${(i + j) % 7 === 0 ? 0.55 : 0.09}" stroke-width="1"/>`;
  }
  for (const [x, y, k] of pts) out += `<circle cx="${x}" cy="${y}" r="${k > 0.86 ? 4.5 : 2.4}" fill="${k > 0.86 ? (k > 0.93 ? "#c48b7e" : "#7f93a0") : "#1e1d1f"}" fill-opacity="${k > 0.86 ? 0.9 : 0.28}"/>`;
  return `<svg width="1200" height="630" style="position:absolute;inset:0">${out}</svg>`;
}
const base = `*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:#f5f4f2;color:#1e1d1f;position:relative;overflow:hidden;font-family:Inter,sans-serif}`;
const pages = {
  og: `<style>${base}.c{position:absolute;left:84px;top:80px;bottom:76px;display:flex;flex-direction:column;justify-content:space-between}.b{display:flex;align-items:center;gap:14px;font:400 30px "EB Garamond"}h1{font:400 92px/1.02 "EB Garamond";letter-spacing:-.015em;max-width:9.5ch}h1 em{color:#c48b7e}.e{font-size:17px;letter-spacing:.18em;text-transform:uppercase;color:#8d8a8f}</style>${dots(7)}<div class="c"><div class="b">${AA(44)}Attention Alpha</div><h1>Attention is all <em>we</em> have.</h1><div class="e">AI lab &amp; studio · Tokyo</div></div>`,
  "og-ida": `<style>${base}body{background:#f6f3f1}.c{position:absolute;left:84px;top:80px;bottom:76px;right:84px;display:flex;flex-direction:column;justify-content:space-between}.l{display:flex;align-items:center;gap:26px}.w{font:400 96px "EB Garamond";color:#2b2627;letter-spacing:.02em}.k{font:500 40px "Zen Old Mincho";color:#5e5455}h1{font:500 56px/1.45 "Zen Old Mincho";color:#2b2627}.e{display:flex;justify-content:space-between;font-size:17px;letter-spacing:.14em;text-transform:uppercase;color:#8d8a8f}.big{position:absolute;right:40px;top:50%;transform:translateY(-50%);opacity:.08}</style><svg class="big" width="520" height="520" viewBox="${VB}"><path d="${L}${R}" fill="#3e3436"/></svg><div class="c"><div class="l"><svg width="104" height="104" viewBox="${VB}"><path d="${L}${R}" fill="#3e3436"/><circle cx="${DOT[0]}" cy="${DOT[1]}" r="${DOT[2]}" fill="#b5776a"/></svg><span class="w">IDA</span><span class="k">あいだ</span></div><h1>誰かと、話してみたくなる。</h1><div class="e"><span>Introductions that start from what you want to talk about</span><span>Invite-only · 18+</span></div></div>`,
};
const icon = (s, pad) => `<style>*{margin:0}body{width:${s}px;height:${s}px;background:#f5f4f2;display:grid;place-items:center}</style>${AA(s - pad * 2)}`;
const browser = await chromium.launch();
const shot = async (name, html, w, h) => {
  const p = await browser.newPage({ viewport: { width: w, height: h } });
  await p.setContent(`<!doctype html><meta charset="utf-8">${FONTS}${html}`, { waitUntil: "networkidle" });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: here(`../src/assets/${name}.png`) });
  await p.close();
};
for (const [k, v] of Object.entries(pages)) await shot(k, v, 1200, 630);
await shot("logo", icon(512, 48), 512, 512);
await shot("apple-touch-icon", icon(180, 22), 180, 180);
await browser.close();
