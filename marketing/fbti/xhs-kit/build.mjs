// FBTI 小红书图文素材生成器（本地运行，不联网、不部署）
// 输出：marketing/fbti/xhs-kit/slides/01-cover.png … 09-end.png（1080×1440，无二维码、无链接）
// 用法：cd services/friends && npm install   （需要 @fontsource 字体）
//       node ../../marketing/fbti/xhs-kit/build.mjs
// 称号、滤镜档位、默契档位、场景卡直接读取产品代码（services/friends/src/content.js），保证和网站一致。
import { writeFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "../../..");
const friends = join(repo, "services/friends");
const { TITLES, FILTER_TIERS, MATCH_TIERS, SCENES } = await import(pathToFileURL(join(friends, "src/content.js")).href);
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require("/opt/node22/lib/node_modules/playwright")); }

const fonts = ["inter/400.css", "inter/800.css", "noto-sans-sc/400.css", "noto-sans-sc/700.css", "noto-sans-sc/900.css"]
  .map((f) => `<link rel="stylesheet" href="${pathToFileURL(join(friends, "node_modules/@fontsource", f)).href}">`).join("");

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const TOTAL = 9;
const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1440px}
body{font-family:"Inter","Noto Sans SC",sans-serif;color:#1E1B2E;background:#FBF7F2;-webkit-font-smoothing:antialiased}
.s{position:relative;width:1080px;height:1440px;padding:96px 84px 120px;overflow:hidden;
  background:radial-gradient(circle at 10% 8%,rgba(242,96,62,.30),transparent 42%),radial-gradient(circle at 92% 94%,rgba(91,75,219,.28),transparent 48%),#FBF7F2}
.top{display:flex;align-items:center;justify-content:space-between;margin-bottom:56px}
.brand{display:flex;align-items:center;gap:14px;font-weight:900;font-size:34px}
.brand i{display:inline-block;width:56px;height:40px;position:relative}
.brand i:before,.brand i:after{content:"";position:absolute;top:0;width:40px;height:40px;border-radius:50%}
.brand i:before{left:0;background:#F2603E}.brand i:after{left:16px;background:#5B4BDB;opacity:.85}
.stamp{border:4px solid #F2603E;color:#F2603E;font-weight:900;font-size:26px;padding:6px 16px;border-radius:10px;transform:rotate(8deg)}
.foot{position:absolute;left:84px;right:84px;bottom:56px;display:flex;justify-content:space-between;font-size:24px;color:#6B6578}
.kicker{display:inline-block;background:#E7E4FF;color:#5B4BDB;font-weight:900;font-size:28px;padding:8px 20px;border-radius:999px;margin-bottom:28px}
h1{font-size:96px;line-height:1.18;font-weight:900;letter-spacing:-.01em}
h2{font-size:64px;line-height:1.25;font-weight:900;margin-bottom:36px}
.sub{font-size:38px;line-height:1.6;color:#45405A;margin-top:30px}
.card{background:#fff;border-radius:40px;padding:34px 38px;box-shadow:0 24px 50px -30px rgba(30,27,46,.45)}
.grad{background:linear-gradient(120deg,#F2603E,#C2479B 55%,#5B4BDB);color:#fff}
.small{font-size:28px;color:#6B6578}
.code{font-family:Inter;font-weight:800;letter-spacing:.14em;font-size:24px;opacity:.6}
`;
const page = (n, inner, { stamp = "仅供娱乐" } = {}) => `<!doctype html><html lang="zh-Hans"><head><meta charset="utf-8">${fonts}<style>${CSS}</style></head><body><div class="s">
<div class="top"><div class="brand"><i></i>FBTI 朋友调查局</div><div class="stamp">${stamp}</div></div>${inner}
<div class="foot"><span>FBTI · 2026 年度调查报告</span><span>${n} / ${TOTAL}</span></div></div></body></html>`;

const t = (code) => TITLES[code].zh;
const slides = [];

// 1 封面
slides.push(["01-cover", page(1, `
<div class="kicker">FBTI 2026 年度调查报告</div>
<h1>这次，<br>换朋友<br>来查你。</h1>
<p class="sub">测人格总是自己给自己打分。<br>今年，让朋友当探员，鉴定一下真实的你。</p>
<div style="position:absolute;left:84px;right:84px;bottom:170px;display:flex;gap:28px">
  <div class="card" style="flex:1;transform:rotate(-3deg)"><p class="small" style="color:#F2603E;font-weight:700">我以为我是</p><p style="font-size:40px;font-weight:900;color:#F2603E;margin-top:8px;white-space:nowrap">「${t("ENFP")[0]}」</p></div>
  <div class="card" style="flex:1;transform:rotate(3deg)"><p class="small" style="color:#5B4BDB;font-weight:700">朋友认证</p><p style="font-size:40px;font-weight:900;color:#5B4BDB;margin-top:8px;white-space:nowrap">「${t("ISFP")[0]}」</p></div>
</div>`)]);

// 2 玩法
const steps = [
  ["交自述", "8 张生活场景卡，凭第一反应选。30 秒拿到你的年度称号。"],
  ["派探员", "把调查链接甩给朋友。TA 们猜你会怎么选，顺便测测有多懂你。"],
  ["出报告", "2 位朋友交完证词，揭晓「朋友认证称号」和你的自我滤镜厚度。"],
];
slides.push(["02-how", page(2, `<h2>调查流程<br><span style="font-size:40px;color:#6B6578;font-weight:700">三步，不用注册，朋友全程匿名</span></h2>
${steps.map(([h, s], i) => `<div class="card" style="display:flex;gap:30px;align-items:flex-start;margin-bottom:30px">
<div style="flex:none;width:92px;height:92px;border-radius:50%;background:#1E1B2E;color:#fff;font:800 48px Inter;display:grid;place-items:center">${i + 1}</div>
<div><p style="font-size:46px;font-weight:900">${h}</p><p style="font-size:32px;line-height:1.55;color:#45405A;margin-top:8px">${s}</p></div></div>`).join("")}
<p class="small" style="margin-top:20px">报告只显示朋友们的汇总，谁选了什么一律保密。</p>`)]);

// 3–4 称号墙
const wall = (codes, n, title) => page(n, `<h2>${title}</h2>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:22px">${codes.map((c, i) => `<div class="card" style="padding:26px 28px;${i % 2 ? "background:#F3F0FF" : "background:#FFF3EE"}">
<p style="font-size:38px;font-weight:900;line-height:1.3">${esc(t(c)[0])}</p><p class="code" style="margin:4px 0 10px">${c}</p><p style="font-size:25px;line-height:1.55;color:#45405A">${esc(t(c)[1])}</p></div>`).join("")}</div>`);
slides.push(["03-titles-a", wall(["ISTJ", "ISFJ", "INFJ", "INTJ", "ISTP", "ISFP", "INFP", "INTP"], 3, "16 个年度称号（上）")]);
slides.push(["04-titles-b", wall(["ESTP", "ESFP", "ENFP", "ENTP", "ESTJ", "ESFJ", "ENFJ", "ENTJ"], 4, "16 个年度称号（下）")]);

// 5 滤镜指数
slides.push(["05-filter", page(5, `<h2 style="font-size:58px">你的自我滤镜有多厚？</h2>
<p class="small" style="margin:-16px 0 30px">「你眼中的你」和「朋友眼中的你」差多少，滤镜就有多厚。</p>
${FILTER_TIERS.map((f, i) => `<div class="card" style="display:flex;gap:26px;align-items:center;margin-bottom:16px;padding:20px 28px">
<div style="flex:none;width:200px;white-space:nowrap;font:800 36px Inter;color:#F2603E">${i ? FILTER_TIERS[i - 1].max + 1 : 0}–${f.max}%</div>
<div><p style="font-size:34px;font-weight:900">${esc(f.zh[0])}</p><p style="font-size:23px;line-height:1.45;color:#45405A;margin-top:4px">${esc(f.zh[1])}</p></div></div>`).join("")}`)]);

// 6 默契度
slides.push(["06-match", page(6, `<h2 style="font-size:58px">朋友有多懂你？</h2>
<p class="small" style="margin:-16px 0 30px">朋友猜你会怎么选，猜中越多，默契度越高。</p>
${MATCH_TIERS.map((m, i) => `<div class="card" style="display:flex;gap:26px;align-items:center;margin-bottom:16px;padding:20px 28px;${i === 4 ? "background:#F3F0FF" : ""}">
<div style="flex:none;width:200px;white-space:nowrap;font:800 36px Inter;color:#5B4BDB">${i ? MATCH_TIERS[i - 1].max + 1 : 0}–${m.max}%</div>
<div><p style="font-size:34px;font-weight:900">${esc(m.zh[0])}</p><p style="font-size:23px;line-height:1.45;color:#45405A;margin-top:4px">${esc(m.zh[1])}</p></div></div>`).join("")}`)]);

// 7 场景卡示例
const sc = SCENES[2];
slides.push(["07-scene", page(7, `<h2>先来一张场景卡<br><span style="font-size:40px;color:#6B6578;font-weight:700">你会选哪个？评论区交自述 👇</span></h2>
<div class="card" style="transform:rotate(-1.5deg);margin-bottom:34px;background:linear-gradient(150deg,#fff,#FFF6F1)"><p style="font-size:48px;font-weight:900;line-height:1.45">${esc(sc.text.zh)}</p></div>
${sc.options.map((o, k) => `<div class="card" style="display:flex;gap:24px;align-items:flex-start;margin-bottom:18px;padding:24px 30px">
<div style="flex:none;width:56px;height:56px;border-radius:14px;background:#F1EDE6;font:800 30px Inter;display:grid;place-items:center">${"ABCD"[k]}</div>
<p style="font-size:32px;line-height:1.5">${esc(o.zh)}</p></div>`).join("")}`)]);

// 8 示例报告（虚构昵称、假数据）
slides.push(["08-sample", page(8, `<div class="kicker">示例报告 · 昵称与数据均为虚构</div>
<h2 style="font-size:56px">「橘子汽水」的年度调查报告</h2>
<div style="display:flex;gap:24px;margin-bottom:28px">
  <div class="card" style="flex:1;background:#FFE6DE;transform:rotate(-2deg)"><p class="small" style="color:#B23A1E;font-weight:700">我以为自己是</p><p style="font-size:46px;font-weight:900;color:#F2603E;margin:10px 0 6px">${esc(t("INTJ")[0])}</p><p class="code" style="color:#B23A1E">INTJ</p></div>
  <div class="card" style="flex:1;background:#E7E4FF;transform:rotate(2deg)"><p class="small" style="color:#3B2DB0;font-weight:700">朋友认证</p><p style="font-size:46px;font-weight:900;color:#5B4BDB;margin:10px 0 6px">${esc(t("ENFP")[0])}</p><p class="code" style="color:#3B2DB0">ENFP</p></div>
</div>
<div class="card" style="text-align:center;margin-bottom:24px"><p class="small" style="font-weight:700">自我滤镜厚度</p><p style="font:800 150px/1 Inter;color:#F2603E;margin:14px 0">65%</p><p style="font-size:40px;font-weight:900">${esc(FILTER_TIERS[3].zh[0])}</p></div>
<div class="card" style="display:flex;justify-content:space-between;align-items:center"><p style="font-size:34px;font-weight:700">朋友平均默契度</p><p style="font:800 64px Inter;color:#5B4BDB">72%</p></div>
<p class="small" style="margin-top:22px;text-align:center">“滤镜可以骗过自己，骗不过一起吃过饭的人。”</p>`)]);

// 9 结尾
slides.push(["09-end", page(9, `
<div style="position:absolute;left:84px;right:84px;top:300px;text-align:center">
<p style="font-size:44px;font-weight:700;color:#45405A">想知道朋友眼中的你？</p>
<div class="card grad" style="margin:50px auto;padding:56px 40px;border-radius:48px"><p style="font-size:40px;font-weight:700;opacity:.9">搜一搜</p><p style="font:800 150px/1.1 Inter;margin-top:10px">FBTI</p><p style="font-size:44px;font-weight:900;margin-top:14px">朋友调查局</p></div>
<p style="font-size:34px;line-height:1.7;color:#45405A">30 秒交自述，再派朋友当探员<br>看看你的滤镜有多厚 🕵️</p>
<p class="small" style="margin-top:60px;line-height:1.6">FBTI 是娱乐测试，不具有心理学诊断意义。<br>不用注册，朋友作答全程匿名。</p></div>`, { stamp: "FBTI · 2026" })]);

const out = join(here, "slides");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 1080, height: 1440 } });
for (const [name, html] of slides) {
  const file = join(out, `${name}.html`);
  writeFileSync(file, html);
  await p.goto(pathToFileURL(file).href);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  await p.screenshot({ path: join(out, `${name}.png`) });
}
await browser.close();
console.log(`slides: ${slides.length} → ${out}`);
