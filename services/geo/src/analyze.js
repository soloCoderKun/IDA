// Network side: fetch the page and the site-level files, then hand everything to evaluate().
// Subrequest budget: page (≤6) + GPTBot page (≤6) + robots/llms/sitemap (≤6 each) + 1 declared sitemap ≈ 31 worst case.
import { safeFetch, tryFetch, Budget, FetchError, UA, GPTBOT_UA, BROWSER_UA } from "./fetcher.js";
import { checkUrl } from "./ssrf.js";
import { parseRobots } from "./robots.js";
import { evaluate, score } from "./checks.js";

export async function analyze(input, { allowLocal = false, fetchImpl = fetch, now = new Date() } = {}) {
  const check = checkUrl(input, { allowLocal });
  if (!check.ok) throw new FetchError("blocked", check.reason);
  const budget = new Budget();
  const common = { budget, allowLocal, fetchImpl };

  const [page, bot] = await Promise.all([
    safeFetch(check.url.href, { ...common, ua: BROWSER_UA }),
    tryFetch(check.url.href, { ...common, ua: GPTBOT_UA, readBody: false }),
  ]);
  if (page.status >= 400) throw new FetchError("status", page.status);
  const ctype = page.headers.get("content-type") || "";
  if (ctype && !/html|xml/i.test(ctype)) throw new FetchError("not_html", ctype.split(";")[0]);

  const final = new URL(page.url);
  const origin = final.origin;
  const site = { ...common, ua: UA, sameHost: final.hostname, accept: "text/plain,text/markdown,application/xml,text/xml,*/*;q=0.5" };
  const [robots, llms, sitemap] = await Promise.all([
    // RFC 9309: crawlers follow robots.txt redirects (up to 5), even to another host — so do we (each hop still SSRF-checked).
    tryFetch(origin + "/robots.txt", { ...site, sameHost: null, maxBytes: 512 * 1024 }),
    tryFetch(origin + "/llms.txt", { ...site, maxBytes: 512 * 1024 }),
    tryFetch(origin + "/sitemap.xml", site),
  ]);
  let sm = sitemap;
  if (robots.status === 200) {
    const declared = parseRobots(robots.text).sitemaps.find((s) => { try { return new URL(s).hostname === final.hostname; } catch { return false; } });
    const smOk = sitemap.status === 200 && /<(urlset|sitemapindex)\b/i.test(sitemap.text || "");
    if (declared && !smOk && new URL(declared).pathname !== "/sitemap.xml") sm = await tryFetch(declared, site);
  }

  const cdn = /cloudflare/i.test(page.headers.get("server") || "") || !!page.headers.get("cf-ray");
  const raw = {
    url: check.url.href,
    final: page.url,
    status: page.status,
    headers: page.headers,
    html: page.text,
    truncated: page.truncated,
    bot: bot.error ? { error: bot.error } : { status: bot.status, mitigated: /challenge/i.test(bot.headers.get("cf-mitigated") || "") },
    robots: robots.error ? { error: robots.error } : { status: robots.status, text: robots.text },
    llms: llms.error ? { error: llms.error } : { status: llms.status, text: llms.text, contentType: llms.headers.get("content-type") || "" },
    sitemap: sm.error ? { error: sm.error } : { status: sm.status, text: sm.text },
    now,
  };
  const result = evaluate(raw);
  // A 403 for a GPTBot UA from a non-OpenAI IP on Cloudflare may just be spoofing protection — soften to a warning.
  const bs = result.checks.find((c) => c.id === "bot_status");
  if (bs && bs.status === "fail" && cdn) { bs.status = "warn"; bs.d.cdn = true; }
  const s = score(result.checks);
  const fetched = { page: page.status, bot: bot.error || bot.status, robots: robots.error || robots.status, llms: llms.error || llms.status, sitemap: sm.error || sm.status };
  return { ...result, score: s, url: check.url.href, analyzedAt: now.toISOString(), fetched, subrequests: 40 - budget.left };
}
