// Play the built mini tool offline in phone-sized browsers (separate "phones" = separate contexts), both versions:
//  互动版: owner rates themself → FBTI-H code; two friends answer → ZC-H codes; owner collects → report.
//  标准版: owner answers 32 sliders → FBTI-B code; two friends answer 16 → ZC-B codes; owner collects → report.
//  Plus: mode-mix rejection, a third phone rebuilding a report from codes, the no-code friend mode, and one phone
//  with a stub of the container API (window.xhs.miniTool) to check Storage / comment / album / note calls.
// Any network request (anything not file:// or data:) or page error fails the test. Usage: node test.mjs [shotsDir]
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
const net = [], errors = [], fails = [];
const check = (ok, what) => { if (!ok) fails.push(what); };
let stems = 0;
// Every question must show its text (#stext) and, for scene cards, four non-empty options.
async function checkQuestion(p, where) {
  const q = await p.evaluate(() => ({ stem: document.getElementById("stext").textContent.trim(), count: document.getElementById("qcount").textContent,
    opts: Array.from(document.querySelectorAll("#opts .opt span")).map((s) => s.textContent.trim()), slider: !document.getElementById("slide").hidden }));
  stems++;
  check(q.stem.length > 0, `${where} ${q.count}: empty question text`);
  if (!q.slider) check(q.opts.length === 4 && q.opts.every(Boolean), `${where} ${q.count}: options missing`);
}
async function phone(init, keepIntro) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, offline: true });
  if (init) await ctx.addInitScript(init);
  const p = await ctx.newPage();
  p.on("request", (r) => { if (!/^(file|data):/.test(r.url())) net.push(r.url()); });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  p.on("dialog", (d) => d.accept());
  await p.goto(URL); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
  if (!keepIntro) await skipIntro(p);
  return p;
}
const achSeen = [];
// Close achievement pop-ups (recording their titles) so the flow can continue.
async function closeAch(p) {
  for (let k = 0; k < 6 && await p.locator("#ach").isVisible(); k++) {
    await p.waitForTimeout(250);
    achSeen.push((await p.locator("#ach-title").innerText()).trim());
    await p.click("#ach-next"); await p.waitForTimeout(150);
  }
}
async function addT(p, t) { await p.fill("#t-in", t); await p.click("#t-go"); await p.waitForTimeout(200); await closeAch(p); }
async function skipIntro(p) {
  const shown = await p.locator("#intro").isVisible();
  if (shown) { await p.click("#intro-skip"); await p.waitForSelector("#intro", { state: "hidden" }); }
  return shown;
}
const shot = async (p, n) => { if (!SHOTS) return; await p.waitForTimeout(350); await p.screenshot({ path: join(SHOTS, `mt-${n}.png`), fullPage: true }); };
const saveCard = async (p, n) => {
  await p.waitForSelector("#modal:not([hidden])"); await p.waitForTimeout(300);
  if (SHOTS && n) writeFileSync(join(SHOTS, `mt-${n}.png`), Buffer.from((await p.locator("#card-img").getAttribute("src")).split(",")[1], "base64"));
  await p.click("#close");
};
async function playH(p, picks, shotName, where = "互动版") {
  for (let i = 0; i < 8; i++) { await checkQuestion(p, where); if (shotName && i === 1) await shot(p, shotName); await p.locator(".opt").nth(picks[i]).click(); await p.waitForTimeout(330); }
}
async function playB(p, vals, shotName, where = "标准版") {
  for (let i = 0; i < vals.length; i++) {
    await checkQuestion(p, where);
    await p.evaluate((v) => { const r = document.getElementById("range"); r.value = v; r.dispatchEvent(new Event("input")); }, vals[i]);
    if (shotName && i === 2) await shot(p, shotName);
    await p.click("#next"); await p.waitForTimeout(320);
  }
}
const paste = (code) => " " + code.toLowerCase().replace(/-/g, " - ").replace(/(.{12})/, "$1\n") + "\n"; // messy copy from a comment
async function friend(code, name, play, shots) {
  const f = await phone();
  await f.click('[data-go="code"]'); await f.fill("#code-in", paste(code)); await f.click("#code-go");
  const masked = (await f.locator("#masked").innerText()).replace(/\n/g, " ");
  if (shots) { await shot(f, shots + "-code"); await f.click("#code-go"); check(await f.locator("#s-code.on").count() === 1, "friend nickname should be required"); }
  await f.fill("#code-nick", name); await f.click("#code-go");
  const badge = await f.locator("#q-badge").innerText();
  await play(f, shots ? shots + "-q" : null);
  await f.waitForSelector("#s-guessed.on"); await f.waitForTimeout(700); await closeAch(f);
  if (shots) {
    const combo = f.locator("#g-combine [data-combo]");
    if (await combo.isVisible()) await combo.click();
    await shot(f, shots + "-guessed"); await f.click("#make-agent"); await saveCard(f, shots + "-card");
  }
  const match = (await f.locator("#g-match").innerText()).replace(/\s/g, "");
  const t = (await f.locator("#g-code").innerText()).trim();
  await f.context().close();
  return { masked, badge, match, t };
}
async function collect(p, code, tcodes, shotName) {
  await p.click('[data-go="collect"]');
  if (code) await p.fill("#p-in", code);
  for (const t of tcodes) await addT(p, t);
  const combo = p.locator("#c-combine [data-combo]");
  if (await combo.isVisible()) await combo.click();
  if (shotName) await shot(p, shotName);
}

// ===== Opening animation: plays on first open, every step has its text, skip / start close it, replay from home =====
{
  const p = await phone(null, true);
  check(await p.locator("#intro").isVisible(), "intro plays on first open");
  const seen = [];
  for (const [ms, sel, name] of [[700, ".l1", "0a-intro-1"], [2100, ".l2", "0b-intro-2"], [3900, ".l3", "0c-intro-3"], [5600, ".l4", "0d-intro-4"], [7500, ".finale", "0e-intro-5"]]) {
    await p.waitForTimeout(ms - (seen.length ? seen[seen.length - 1] : 0)); seen.push(ms);
    const op = await p.locator(`#intro ${sel}`).evaluate((e) => Number(getComputedStyle(e).opacity));
    check(op > 0.9, `intro step ${sel} visible`);
    if (SHOTS) await p.screenshot({ path: join(SHOTS, `mt-${name}.png`) });
  }
  await p.click("#intro-go"); await p.waitForSelector("#intro", { state: "hidden" });
  await p.click("#why"); check(await p.locator("#intro").isVisible(), "intro replays from home");
  await p.click("#intro-skip"); await p.waitForSelector("#intro", { state: "hidden" });
  await p.context().close();
}

// ===== 互动版 =====
const owner = await phone();
await shot(owner, "1-home");
await owner.click('[data-go="self"]'); await owner.fill("#nick", "小林"); await owner.click("#name-go");
await playH(owner, [1, 0, 2, 0, 3, 1, 0, 2], "2-card");
await owner.waitForSelector("#s-result.on"); await shot(owner, "3-result");
const hCode = (await owner.locator("#r-code").innerText()).trim();
check(hCode.startsWith("FBTI-H-"), "互动版 code prefix");
await owner.click("#make-card"); await saveCard(owner, "4-card");
const hf = [await friend(hCode, "阿杰", (f, s) => playH(f, [1, 0, 2, 1, 3, 1, 0, 2], s), "5h"), await friend(hCode, "Momo 🐱", (f) => playH(f, [0, 2, 1, 0, 3, 3, 0, 1]))];
check(hf.every((x) => x.t.startsWith("ZC-H-")), "互动版 testimony prefix");
check(/互动版档案/.test(hf[0].masked) && /互动版档案/.test(hf[0].badge), "互动版 badge on friend pages");
await owner.click("[data-home]"); await owner.click('[data-go="collect"]');
check((await owner.inputValue("#p-in")).trim() === hCode, "collect prefilled with own code");
await owner.fill("#t-in", hf[0].t.slice(0, -2)); await owner.click("#t-go");
const truncated = await owner.locator("#t-err").innerText();
for (const x of hf) await addT(owner, x.t);
await owner.fill("#t-in", hf[0].t); await owner.click("#t-go");
const dup = await owner.locator("#t-err").innerText();
const hList = (await owner.locator("#c-list").innerText()).replace(/\n+/g, " | ");
await shot(owner, "6h-report"); await owner.click("#make-report"); await saveCard(owner, "7h-report-card");
const hReport = (await owner.locator("#c-report").innerText()).replace(/\s+/g, " ").slice(0, 100);

// ===== 标准版 =====
await owner.click("#s-collect [data-back]"); await owner.click('[data-mode="B"]');
check((await owner.locator("#go-self").innerText()).includes("标准版"), "mode switch label");
check(await owner.locator("#go-friend").isHidden(), "no-code friend mode hidden for 标准版");
await shot(owner, "8b-home");
await owner.click('[data-go="self"]'); await owner.fill("#nick", "小林"); await owner.click("#name-go");
const ownB = [100, 75, 25, 100, 50, 0, 75, 100, 0, 25, 75, 0, 25, 100, 50, 0, 75, 50, 25, 100, 100, 0, 75, 75, 25, 50, 100, 0, 0, 75, 25, 100];
await playB(owner, ownB, "9b-q");
await owner.waitForSelector("#s-result.on"); await shot(owner, "10b-result");
const bCode = (await owner.locator("#r-code").innerText()).trim();
check(bCode.startsWith("FBTI-B-"), "标准版 code prefix");
await owner.click("#make-card"); await saveCard(owner, "11b-card");
const bf = [
  await friend(bCode, "阿杰", (f, s) => playB(f, [75, 25, 75, 100, 25, 75, 25, 0, 100, 50, 75, 0, 25, 50, 75, 25], s), "12b"),
  await friend(bCode, "Momo 🐱", (f) => playB(f, [25, 50, 25, 50, 75, 25, 75, 50, 0, 75, 25, 100, 75, 25, 50, 75])),
];
check(bf.every((x) => x.t.startsWith("ZC-B-")), "标准版 testimony prefix");
check(/标准版档案/.test(bf[0].masked) && /标准版档案/.test(bf[0].badge), "标准版 badge on friend pages");
// Owner: both own codes offered; a 互动版 testimony is refused on the 标准版 profile
await owner.click("[data-home]"); await owner.click('[data-go="collect"]');
const mineBtns = await owner.locator("#p-mine [data-own]").count();
check(mineBtns === 2, "both own codes offered on collect");
check((await owner.inputValue("#p-in")).trim() === bCode, "collect prefilled with the most recent own code");
await owner.fill("#t-in", hf[0].t); await owner.click("#t-go");
const mixErr = await owner.locator("#t-err").innerText();
await owner.fill("#t-in", bCode); await owner.click("#t-go");
const kindErr = await owner.locator("#t-err").innerText();
for (const x of bf) await addT(owner, x.t);
await owner.locator("#c-combine [data-combo]").click();
await shot(owner, "13b-report");
const bList = (await owner.locator("#c-list").innerText()).replace(/\n+/g, " | ");
const bReport = (await owner.locator("#c-report").innerText()).replace(/\s+/g, " ").slice(0, 160);
await owner.click("#make-report"); await saveCard(owner, "14b-report-card");
await owner.fill("#p-in", bf[0].t); // a testimony code pasted into the profile box
const pKind = await owner.locator("#p-err").innerText();

// ===== Third phone rebuilds the 标准版 report from codes; testimony on another profile is refused =====
const viewer = await phone();
check(await viewer.locator("#store-note").isVisible(), "storage note visible without container Storage");
await collect(viewer, bCode, bf.map((x) => x.t.replace(/-/g, " ")));
const viewerSame = (await viewer.locator("#c-report").innerText()).replace(/\s+/g, " ").slice(0, 160) === bReport;
await viewer.click("#s-collect [data-back]"); await viewer.click('[data-mode="B"]'); await viewer.click('[data-go="self"]'); await viewer.fill("#nick", "小林"); await viewer.click("#name-go");
await playB(viewer, Array(32).fill(50)); await viewer.waitForSelector("#s-result.on");
await viewer.click('[data-comment="profile"]'); await viewer.waitForTimeout(200);
const fallbackSel = await viewer.evaluate(() => String(window.getSelection()).trim());
await viewer.click("[data-home]"); await viewer.click('[data-go="collect"]');
await viewer.fill("#t-in", bf[0].t); await viewer.click("#t-go");
const crossErr = await viewer.locator("#t-err").innerText();

// ===== No-code friend mode (互动版) =====
await owner.click("#s-collect [data-back]"); await owner.click('[data-mode="H"]'); await owner.click('[data-go="friend"]'); await owner.fill("#nick", "阿杰"); await owner.click("#name-go");
await playH(owner, [0, 1, 2, 3, 0, 1, 2, 3]); await owner.waitForSelector("#s-result.on");

// ===== Container API stub: Storage persists across reloads; comment / album / note calls =====
const stub = () => {
  const calls = (window.__calls = JSON.parse(sessionStorage.getItem("calls") || "[]"));
  const rec = (name, arg) => { calls.push([name, arg]); sessionStorage.setItem("calls", JSON.stringify(calls)); };
  window.xhs = { launchOptions: { miniToolEnv: { buildVersion: 9550001 } }, miniTool: {
    getStorage: async ({ key }) => ({ errMsg: "getStorage:ok", data: sessionStorage.getItem("xhs:" + key) }),
    setStorage: async ({ key, data }) => { rec("setStorage", key); sessionStorage.setItem("xhs:" + key, data); return { errMsg: "setStorage:ok" }; },
    writeTempFile: async ({ data }) => { rec("writeTempFile", data.slice(0, 22)); return { errMsg: "writeTempFile:ok", filePath: "xhsfile://tmp/1.png" }; },
    saveImageToPhotosAlbum: async (a) => { rec("saveImageToPhotosAlbum", a); return { errMsg: "saveImageToPhotosAlbum:ok" }; },
    postNote: async (a) => { rec("postNote", { title: a.title, content: a.content, n: a.mediaInfo.image_resources.length, url: a.mediaInfo.image_resources[0].url }); return { errMsg: "postNote:ok" }; },
    interactionOpenApi: async (a) => { rec("interactionOpenApi", a); return { routed: true }; },
  } };
};
const xp = await phone(stub);
check(await xp.locator("#store-note").isHidden(), "storage note hidden when container Storage is available");
await xp.click('[data-go="self"]'); await xp.fill("#nick", "小林"); await xp.click("#name-go");
await playH(xp, [1, 0, 2, 0, 3, 1, 0, 2]); await xp.waitForSelector("#s-result.on");
const xCode = (await xp.locator("#r-code").innerText()).trim();
await xp.click('[data-comment="profile"]'); await xp.waitForTimeout(800);
await xp.click("#make-card"); await xp.waitForSelector("#modal:not([hidden])"); await xp.click("#save-img"); await xp.waitForTimeout(300);
const saveHint = await xp.locator("#modal-hint").innerText();
await xp.click("#post-note"); await xp.waitForTimeout(300); await xp.click("#close");
// Report note with several pictures: two friends' testimonies made in-page, then 发笔记 from the report card
const xt = await xp.evaluate(() => { const K = window.FBTI_CODES, p = K.readProfile(document.getElementById("r-code").textContent); return [[2, 3, 0, 3, 0, 2, 3, 1], [2, 3, 0, 3, 0, 2, 3, 0]].map((a, i) => K.makeTestimony(p, a, ["阿杰", "Momo"][i])); });
await xp.click("[data-home]"); await xp.click('[data-go="collect"]');
for (const t of xt) await addT(xp, t);
await xp.click("#make-report"); await xp.waitForSelector("#modal:not([hidden])"); await xp.click("#post-note"); await xp.waitForTimeout(1200);
const noteHint = await xp.locator("#modal-hint").innerText(); await xp.click("#close"); await closeAch(xp);
await xp.waitForTimeout(500); await xp.reload(); await xp.waitForFunction(() => !document.getElementById("last").hidden, null, { timeout: 5000 }).catch(() => {});
check(await xp.locator("#intro").isHidden(), "intro not replayed after it was seen (container Storage)");
const persisted = (await xp.locator("#last").innerText()).includes("小林");
const calls = await xp.evaluate(() => window.__calls);
const names = calls.map((c) => c[0]);
const comment = calls.find((c) => c[0] === "interactionOpenApi");
check(names.includes("setStorage"), "Storage used"); check(persisted, "Storage persists across reloads");
check(comment && comment[1].payload.action === "post_comment" && comment[1].payload.content.includes(xCode) && comment[1].payload.media_bean[0].cover_image_url === "xhsfile://tmp/1.png", "comment carries the code and the card image");
check(names.includes("saveImageToPhotosAlbum") && /已保存/.test(saveHint), "save to album");
check(names.includes("postNote"), "post note");
const notes = calls.filter((c) => c[0] === "postNote").map((c) => c[1]);
const reportNote = notes[notes.length - 1];
check(reportNote && reportNote.n >= 2 && reportNote.n <= 18 && reportNote.title.length <= 20 && reportNote.content.length <= 1000 && /朋友认证我是/.test(reportNote.content), "report note carries 2–18 pictures and a summary");
console.log("notes:", notes.map((n) => n.n + " 张图 · 标题 " + n.title.length + " 字 · 正文 " + n.content.length + " 字").join(" | "), "|", noteHint);
console.log("report note text:", reportNote && reportNote.content.replace(/\n/g, " / "));
check(viewerSame, "third phone report"); check(/标准版/.test(mixErr), "mode mix message"); check(/证词码对不上/.test(crossErr), "cross-profile message");
check(/档案暗号/.test(kindErr) && /证词码/.test(pKind), "wrong-box messages"); check(fallbackSel.startsWith("FBTI-B-"), "comment fallback selects the code");

console.log("互动版:", hCode, "| testimonies:", hf.map((x) => x.t).join(", "), "| matches:", hf.map((x) => x.match).join(", "));
console.log("  friend sees:", hf[0].masked, "| quiz badge:", hf[0].badge);
console.log("  truncated →", truncated, "| duplicate →", dup);
console.log("  list:", hList);
console.log("  report:", hReport);
console.log("标准版:", bCode, "| testimonies:", bf.map((x) => x.t).join(", "), "| 吻合度:", bf.map((x) => x.match).join(", "));
console.log("  friend sees:", bf[0].masked, "| quiz badge:", bf[0].badge);
console.log("  own-code buttons on collect:", mineBtns, "| 互动版 testimony on 标准版 profile →", mixErr);
console.log("  profile code in testimony box →", kindErr, "| testimony code in profile box →", pKind);
console.log("  list:", bList);
console.log("  report:", bReport);
console.log("third phone rebuilds same 标准版 report:", viewerSame, "| testimony on another profile →", crossErr, "| comment fallback selects:", fallbackSel.slice(0, 12) + "…");
console.log("container stub calls:", [...new Set(names)].join(", "), "| persisted after reload:", persisted);
console.log("achievements shown:", achSeen.join(" / "));
check(achSeen.includes("第一位证人") && achSeen.includes("真相解锁"), "owner achievements (first witness, truth unlocked)");
check(achSeen.includes("灵魂复印件"), "friend achievement (soulmate) for a high match");
console.log("question texts checked:", stems, "(every question in 互动版 self / friend-with-code / friend-without-code, 标准版 self / friend)");
console.log("network requests:", net.length ? net : "none", "| errors:", errors.length ? errors : "none", "| failed checks:", fails.length ? fails : "none");
await browser.close();
process.exitCode = net.length || errors.length || fails.length ? 1 : 0;
