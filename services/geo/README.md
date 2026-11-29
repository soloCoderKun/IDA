# Attention Alpha GEO

Free report on how visible a website is to AI search (ChatGPT, Claude, Perplexity, Google AI).
A standalone Cloudflare Worker. **Rule-based only — no LLM API calls.**

- Production: https://geo.attention-alpha.com (Worker `geo`, D1 `geo`) — created after approval
- Preview: https://preview-geo.attention-alpha.com (Worker `geo-preview`, D1 `geo-preview`, noindex)

## What it does
Visitor enters a URL → the Worker fetches the page (browser UA and GPTBot UA), `robots.txt`, `llms.txt`
and the sitemap → ~30 checks in 5 weighted categories (access 25 · discovery 15 · structured data 20 ·
content 25 · trust 15) → score /100, grade, top 3 fixes, and per-item “why / how to fix” in en / ja / zh.
Results are cached for 1 hour (result only, not page content). `?format=json` returns the raw result.

Languages: `/`, `/ja`, `/zh`, or `?lang=`; `/` follows the `geo_lang` cookie, then Accept-Language.

## Layout
```
src/worker.js     routing, rate limit, contact form, cache, site files (robots/llms/sitemap)
src/analyze.js    network: what to fetch (≤ ~31 subrequests worst case)
src/fetcher.js    safe fetch: manual redirects (≤5, each re-checked), 2 MB cap, 8 s timeout, budget
src/ssrf.js       URL guard: http/https, standard ports, no credentials, no localhost/private/reserved IPs
src/robots.js     RFC 9309 robots.txt parser; list of 11 AI crawlers
src/html.js       small HTML extractor (raw HTML, as a non-JS crawler sees it)
src/checks.js     the checks and scoring (pure functions)
src/i18n*.js      copy (UI + every check) in en / ja / zh
src/page.js       HTML rendering (all external values escaped)
migrations/       D1 schema: usage (rate limit), reports (domain, score, lang, time), leads
```

## Privacy & safety
- Rate limit: 10 reports and 5 contact submissions per IP per day. Keys are
  `sha256(RL_SALT | day | scope | ip)` — raw IPs are never stored and keys rotate daily.
- `reports` stores only domain, score, language, time. Page content is never stored.
- Contact form: honeypot field, Origin check, rate limit, length limits. No email notifications yet.
- `ALLOW_LOCAL_TARGETS=1` disables the loopback block **for e2e tests only**; it is never set in `wrangler.jsonc`.

## Develop / test / deploy
```
npm install
npm test                      # unit tests (node:test): rules, SSRF, fetcher, robots, rate limit
npm run e2e                   # fixture site + wrangler dev (local D1) + Playwright
npm run deploy:preview        # migrations + deploy to preview-geo.attention-alpha.com
npm run deploy:production     # only after approval
```
Secret: `RL_SALT` (random; `openssl rand -hex 32 | npx wrangler secret put RL_SALT [--env preview]`).

## Reading leads
Cloudflare dashboard → Storage & Databases → D1 → `geo` (or `geo-preview`) → Console:
```sql
SELECT created_at, name, email, company, website, score, lang, message FROM leads ORDER BY id DESC;
```
or `npx wrangler d1 execute geo --remote --command "SELECT * FROM leads ORDER BY id DESC LIMIT 50"`.

## Sources & credits
- Aggarwal et al., “GEO: Generative Engine Optimization”, KDD 2024 (arXiv:2311.09735) — statistics,
  quotations and cited sources as visibility levers (trust category).
- Checklist structure informed by [Auriti-Labs/geo-optimizer-skill](https://github.com/Auriti-Labs/geo-optimizer-skill) (MIT)
  and [cloudapp-dev/awesome-open-geo](https://github.com/cloudapp-dev/awesome-open-geo). Ideas only; no code was copied.
- robots.txt semantics: RFC 9309. llms.txt: https://llmstxt.org
