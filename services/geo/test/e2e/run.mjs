// End-to-end: a fixture website on 127.0.0.1 + `wrangler dev` (local D1) + Playwright.
// Usage: npm run e2e   (SHOTS=dir to also save screenshots)
import { spawn, execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync, mkdtempSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require("/opt/node-tools/node_modules/playwright")); }

const root = new URL("../..", import.meta.url).pathname;
const fx = (n) => readFileSync(join(root, "test/fixtures", n), "utf8");

// ---- fixture site ----
const site = createServer((req, res) => {
  const ua = req.headers["user-agent"] || "";
  const send = (code, body, type = "text/html; charset=utf-8") => { res.writeHead(code, { "content-type": type }); res.end(body); };
  if (req.url.startsWith("/walled") && /GPTBot/.test(ua)) return send(403, "denied");
  if (req.url === "/robots.txt") return send(200, "User-agent: *\nAllow: /\nSitemap: http://127.0.0.1/sitemap.xml\n", "text/plain");
  if (req.url === "/llms.txt") return send(200, "# Example\n\n> Accounting.\n\n- [Pricing](https://example.com/pricing)\n", "text/plain");
  if (req.url === "/sitemap.xml") return send(200, '<?xml version="1.0"?><urlset><url><loc>https://example.com/</loc></url></urlset>', "application/xml");
  if (req.url === "/spa") return send(200, fx("spa.html"));
  if (req.url === "/file.pdf") return send(200, "%PDF", "application/pdf");
  if (req.url === "/" || req.url.startsWith("/walled")) return send(200, fx("good.html"));
  send(404, "nope");
});
await new Promise((r) => site.listen(0, "127.0.0.1", r));
const SITE = `http://127.0.0.1:${site.address().port}`;

// ---- worker ----
// Pick a port nobody is listening on (a leftover `wrangler dev` would otherwise answer with stale state).
let PORT;
for (;;) { PORT = 8790 + Math.floor(Math.random() * 200); try { await fetch(`http://127.0.0.1:${PORT}/`); } catch { break; } }
const persist = mkdtempSync(join(tmpdir(), "geo-e2e-"));
const wr = (args) => execFileSync("npx", ["wrangler", ...args], { cwd: root, stdio: "pipe", env: { ...process.env, CI: "1" } });
wr(["d1", "migrations", "apply", "geo-preview", "--local", "--env", "preview", "--persist-to", persist]);
const dev = spawn("npx", ["wrangler", "dev", "--env", "preview", "--port", String(PORT), "--ip", "127.0.0.1", "--persist-to", persist, "--var", "ALLOW_LOCAL_TARGETS:1", "--var", "RL_SALT:e2e"], { cwd: root, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, CI: "1" } });
let log = "";
dev.stdout.on("data", (d) => (log += d)); dev.stderr.on("data", (d) => (log += d));
const BASE = `http://127.0.0.1:${PORT}`;
for (let i = 0; i < 120; i++) {
  try { if ((await fetch(BASE + "/healthz")).ok) break; } catch {}
  await new Promise((r) => setTimeout(r, 500));
  if (i === 119) { console.error(log); throw new Error("wrangler dev did not start"); }
}

const shots = process.env.SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
const browser = await chromium.launch();
let failed = 0, pageRef = null;
async function step(name, fn) {
  try { await fn(); console.log("ok   " + name); }
  catch (e) {
    failed++;
    const err = await pageRef?.locator(".error").first().innerText({ timeout: 500 }).catch(() => "");
    console.log("FAIL " + name + "\n     " + String(e?.message || e).split("\n")[0] + (err ? "\n     page error: " + err : ""));
  }
}

try {
  const ctx = await browser.newContext({ locale: "en-US", viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  pageRef = page;
  page.setDefaultTimeout(15000);

  await step("landing renders in English", async () => {
    await page.goto(BASE + "/");
    assert.match(await page.locator("h1").innerText(), /Can AI/);
    assert.equal(await page.getAttribute("html", "lang"), "en");
  });

  await step("a good site gets a full report (only HTTPS fails on the http fixture)", async () => {
    await page.fill("input[name=url]", SITE + "/");
    await Promise.all([page.waitForURL(/\/report\?url=/), page.click("form.scan button")]);
    assert.equal(await page.locator(".ring .num").innerText(), "95");
    assert.equal(await page.locator(".grade b").innerText(), "A");
    assert.equal(await page.locator(".item .st.fail").count(), 1);
    assert.match(await page.locator("#c-https .st").innerText(), /fix/i);
    assert.ok((await page.locator(".item").count()) >= 25);
    assert.equal(await page.getAttribute('meta[name="robots"]', "content"), "noindex, nofollow");
    if (shots) await page.screenshot({ path: join(shots, "e2e-report-en.png"), fullPage: true });
  });

  await step("an SPA with noindex scores low and lists 3 fixes", async () => {
    await page.goto(BASE + "/report?url=" + encodeURIComponent(SITE + "/spa"));
    const n = Number(await page.locator(".ring .num").innerText());
    assert.ok(n < 60, `score ${n}`);
    assert.equal(await page.locator(".top3 li").count(), 3);
    await page.click(".top3 li a >> nth=0");
    assert.equal(await page.locator("details[open]").count() >= 1, true);
  });

  await step("CDN blocking GPTBot is detected", async () => {
    await page.goto(BASE + "/report?url=" + encodeURIComponent(SITE + "/walled"));
    assert.match(await page.locator("#c-bot_status .st").innerText(), /fix/i);
  });

  await step("report: content visible without scrolling (screenshots/print), CTA, services, fix-for-me links", async () => {
    await page.goto(BASE + "/en/report?url=" + encodeURIComponent(SITE + "/spa"));
    const hidden = await page.evaluate(() => [...document.querySelectorAll(".sec, .plans, form.lead, .contact > div")].filter((e) => getComputedStyle(e).opacity !== "1").length);
    assert.equal(hidden, 0, "report sections must be visible without scrolling");
    await page.emulateMedia({ media: "print" });
    assert.equal(await page.evaluate(() => [...document.querySelectorAll(".reveal")].filter((e) => getComputedStyle(e).opacity !== "1").length), 0);
    await page.emulateMedia({ media: "screen" });
    assert.match(await page.locator("aside.cta b").innerText(), /only checks the public signals/);
    assert.equal(await page.locator("#services .plan").count(), 3);
    assert.ok(await page.locator(".fixme").count() >= 5);
    assert.equal(await page.locator("#c-img_alt .fixme").count(), 0, "passing items have no fix-for-me link");
  });

  await step("private addresses are refused (SSRF)", async () => {
    for (const u of ["http://10.0.0.1/", "http://169.254.169.254/", "file:///etc/passwd", "http://[::1]/", "https://example.com:8443/"]) {
      const r = await page.goto(BASE + "/report?url=" + encodeURIComponent(u));
      assert.equal(r.status(), 400, u);
      assert.match(await page.locator(".error").innerText(), /public websites/);
    }
  });

  await step("non-HTML is refused", async () => {
    const r = await page.goto(BASE + "/report?url=" + encodeURIComponent(SITE + "/file.pdf"));
    assert.equal(r.status(), 422);
  });

  await step("Japanese and Chinese via path, Accept-Language and ?lang=", async () => {
    await page.goto(BASE + "/ja");
    assert.equal(await page.getAttribute("html", "lang"), "ja");
    assert.match(await page.locator("h1").innerText(), /AIに/);
    await page.goto(BASE + "/zh/report?url=" + encodeURIComponent(SITE + "/"));
    assert.match(await page.locator(".top3 h2").innerText(), /最该先改/);
    const ja = await browser.newContext({ locale: "ja-JP" });
    const p2 = await ja.newPage();
    await p2.goto(BASE + "/");
    assert.match(p2.url(), /\/ja$/);
    // Regression: with a Japanese browser, clicking EN must show English (and keep it), not bounce back to /ja.
    await p2.click("details.lang summary");
    assert.equal(await p2.locator("details.lang[open] .lang-menu a").count(), 3, "dropdown lists 3 languages");
    assert.equal(await p2.getAttribute('.lang-menu a[aria-current="true"]', "lang"), "ja");
    await p2.keyboard.press("Escape");
    assert.equal(await p2.locator("details.lang[open]").count(), 0, "Esc closes the menu");
    await p2.click("details.lang summary");
    await p2.click('.lang-menu a[lang="en"]');
    assert.equal(new URL(p2.url()).pathname, "/en");
    assert.equal(await p2.getAttribute("html", "lang"), "en", "EN link shows English");
    assert.match(await p2.getAttribute("link[rel=canonical]", "href"), /\/$/, "/en canonicalises to /");
    await p2.goto(BASE + "/");
    assert.equal(new URL(p2.url()).pathname, "/");
    assert.equal(await p2.getAttribute("html", "lang"), "en", "cookie keeps English after choosing EN");
    await p2.goto(BASE + "/?lang=zh");
    assert.equal(await p2.getAttribute("html", "lang"), "zh-Hans");
    await ja.close();
  });

  await step("language precedence: path > ?lang= > cookie > Accept-Language", async () => {
    const get = (path, headers) => fetch(BASE + path, { headers, redirect: "manual" });
    const langOf = async (r) => /<html lang="([^"]+)"/.exec(await r.text())?.[1];
    let r = await get("/?lang=en", { "accept-language": "ja" });
    assert.equal(r.status, 200); assert.equal(await langOf(r), "en");
    assert.match(r.headers.get("set-cookie") || "", /geo_lang=en/);
    r = await get("/", { "accept-language": "ja", cookie: "geo_lang=en" });
    assert.equal(r.status, 200); assert.equal(await langOf(r), "en");
    r = await get("/en", { "accept-language": "zh-CN" });
    assert.equal(r.status, 200); assert.equal(await langOf(r), "en");
    r = await get("/", { "accept-language": "ja" });
    assert.equal(r.status, 302); assert.equal(r.headers.get("location"), "/ja");
    r = await get("/zh", { "accept-language": "ja", cookie: "geo_lang=en" });
    assert.equal(await langOf(r), "zh-Hans", "path beats cookie");
    r = await get("/report?url=x&lang=ja", { cookie: "geo_lang=zh" });
    assert.equal(r.status, 400); assert.equal(await langOf(r), "ja", "?lang= beats cookie");
  });

  await step("contact form stores a lead (and the honeypot drops bots)", async () => {
    await page.goto(BASE + "/en/report?url=" + encodeURIComponent(SITE + "/"));
    await page.fill("form.lead input[name=name]", "Test Person");
    await page.fill("form.lead input[name=email]", "test@example.com");
    await page.fill("form.lead input[name=company]", "Example");
    await page.fill("form.lead textarea", "Hello");
    await page.click("aside.cta a.btn");
    assert.equal(await page.isChecked('form.lead input[value="full"]'), true, "CTA pre-selects the full audit");
    await page.check('form.lead input[value="implement"]');
    await page.fill("form.lead input[name=time]", "weekday afternoons");
    await page.click("form.lead button");
    await page.waitForFunction(() => document.querySelector("form.lead .msg").textContent.length > 0);
    assert.match(await page.locator("form.lead .msg").innerText(), /Thank you/);
    const bad = await fetch(BASE + "/contact", { method: "POST", headers: { accept: "application/json" }, body: new URLSearchParams({ name: "x", email: "nope", lang: "en" }) });
    assert.equal(bad.status, 400);
    const bot = await fetch(BASE + "/contact", { method: "POST", headers: { accept: "application/json" }, body: new URLSearchParams({ name: "bot", email: "b@b.co", fax: "spam", lang: "en" }) });
    assert.equal((await bot.json()).ok, true);
    const rows = JSON.parse(wr(["d1", "execute", "geo-preview", "--local", "--env", "preview", "--persist-to", persist, "--json", "--command", "SELECT name, email, plans, preferred_time, score FROM leads"]).toString());
    assert.deepEqual(rows[0].results.map((r) => [r.name, r.plans, r.preferred_time, r.score]), [["Test Person", "full,implement", "weekday afternoons", 95]]);
  });

  await step("site files: robots, llms.txt, sitemap; preview is noindex", async () => {
    const r = await fetch(BASE + "/robots.txt");
    assert.match(await r.text(), /Disallow: \//);
    assert.equal(r.headers.get("x-robots-tag"), "noindex, nofollow");
    assert.match(await (await fetch(BASE + "/llms.txt")).text(), /^# Attention Alpha GEO/);
    assert.match(await (await fetch(BASE + "/sitemap.xml")).text(), /<urlset/);
  });

  await step("rate limit: 10 reports per IP per day, then 429", async () => {
    const codes = [];
    for (let i = 0; i < 11 && codes.at(-1) !== 429; i++) codes.push((await fetch(BASE + "/report?url=" + encodeURIComponent(SITE + "/"))).status);
    assert.equal(codes.at(-1), 429);
    const rows = JSON.parse(wr(["d1", "execute", "geo-preview", "--local", "--env", "preview", "--persist-to", persist, "--json", "--command", "SELECT MAX(count) AS c FROM usage"]).toString());
    assert.equal(rows[0].results[0].c, 11, "10 allowed + the refused one");
  });

  await step("reports table keeps only domain, score, lang, time", async () => {
    const rows = JSON.parse(wr(["d1", "execute", "geo-preview", "--local", "--env", "preview", "--persist-to", persist, "--json", "--command", "SELECT * FROM reports LIMIT 1"]).toString());
    assert.deepEqual(Object.keys(rows[0].results[0]).sort(), ["created_at", "domain", "id", "lang", "score"]);
  });

  await step("privacy policy in three languages, linked from form and footer; fonts self-hosted", async () => {
    await page.goto(BASE + "/en");
    assert.ok(await page.locator('form.lead ~ * a[href="/privacy"], .contact .privacy a[href="/privacy"]').count() >= 1);
    assert.ok(await page.locator('footer a[href="/privacy"]').count() === 1);
    assert.ok(await page.locator('footer .flinks a[href="https://attention-alpha.com"]').count() === 1);
    const html = await page.content();
    assert.ok(!/googleapis|gstatic/.test(html), "no Google Fonts");
    const css = await fetch(BASE + "/fonts/base.css");
    assert.equal(css.status, 200);
    const font = /url\((\/fonts\/[^)]+)\)/.exec(await css.text())[1];
    assert.equal((await fetch(BASE + font)).status, 200);
    for (const [path, re] of [["/privacy", /Privacy policy/], ["/ja/privacy", /プライバシーポリシー/], ["/zh/privacy", /隐私政策/]]) {
      await page.goto(BASE + path);
      assert.match(await page.locator("h1").innerText(), re);
      assert.match(await page.locator(".policy").innerText(), /hello@attention-alpha\.com/);
    }
    assert.match(await page.locator(".policy").innerText(), /以日文版为准/);
  });

  await step("standalone contact page with prefill, in three languages", async () => {
    await page.goto(BASE + "/contact?url=" + encodeURIComponent("https://acme.example/") + "&score=42&plan=monitor");
    assert.equal(await page.inputValue("form.lead input[name=website]"), "https://acme.example/");
    assert.equal(await page.inputValue("form.lead input[name=score]"), "42");
    assert.equal(await page.isChecked('form.lead input[value="monitor"]'), true);
    for (const [p, re] of [["/ja/contact", /改善をおまかせ/], ["/zh/contact", /交给我们/]]) { await page.goto(BASE + p); assert.match(await page.locator("#contact h1").innerText(), re); }
    await page.goto(BASE + "/en");
    assert.equal(await page.locator('footer a[href="/contact"]').count(), 1);
    assert.equal(await page.locator('.hero .more a[href="#services"]').count(), 1);
  });

  await step("mobile layout has no horizontal scroll", async () => {
    const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const p = await m.newPage();
    await p.goto(BASE + "/");
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await m.close();
  });
} finally {
  await browser.close();
  dev.kill("SIGTERM");
  site.close();
}
console.log(failed ? `\n${failed} step(s) failed` : "\nall e2e steps passed");
process.exit(failed ? 1 : 0);
