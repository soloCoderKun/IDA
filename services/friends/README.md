# 朋友版人格测试 (working name) — friend-rated personality test

Rate yourself, let friends rate you anonymously, compare "the type you think you are" with "the type your friends see".
A standalone Cloudflare Worker + D1. **No LLM calls, no third-party scripts.**

- Preview: https://preview-friends.attention-alpha.com (Worker `friends-preview`, D1 `friends-preview`, noindex)
- Production: https://friends.attention-alpha.com (Worker `friends`, D1 `friends`) — created after the user approves
- Brand name, tagline, contact, unlock threshold and limits: `src/config.js`. Domain: taken from the request;
  set `CANONICAL_ORIGIN` in `wrangler.jsonc` to pin canonical / share links to one domain (e.g. after a domain move).

## Flow
1. `/{zh|ja|en}` home → `/{lang}/start`: nickname, 16 questions (4 dimensions × 4, 5-point agreement, half reverse-keyed),
   pick 3 of 24 positive/neutral words → creates a profile.
2. No account: the owner gets a private link `/me/{32-char key}` (cookie `fr_owner` + "save this link" box). Only `sha256(key)` is stored.
3. Invite link `/f/{8-char id}`: friend picks a relationship, answers the third-person version, picks 3 words. Anonymous.
   Then a thank-you page with the "rate yourself" CTA (`/{lang}/start?via=rate`; cookie `fr_ref` marks the conversion).
4. Results unlock at ≥ 3 ratings (`MIN_RATINGS`): self vs friends type, per-dimension bars + contrast lines, top 3 words,
   Johari window (open / blind / hidden), and a 1080×1440 share image drawn on `<canvas>` in the browser (QR = invite link).
   Only aggregates are ever shown.

## Layout
```
src/worker.js       routing, cookies, rate limits, D1
src/config.js       brand / domain / limits (rename here)
src/quiz.js         questions (zh/ja/en, self + third person), words, type nicknames, scoring, compare() — pure
src/i18n.js         UI copy (zh primary, ja, en) incl. share texts per platform
src/legal.js        research page (with DOIs), privacy policy, terms (ja authoritative)
src/page.js         HTML rendering (all user values escaped)   src/style.js  CSS
src/app.client.js   browser script (quiz stepper, copy/share, canvas share images, beacons) — imported as text
src/qr.js           QR matrix/SVG (qrcode-generator, MIT)       src/util.js   nickname cleaning
src/fonts/          self-hosted Inter + Noto Sans SC/JP subsets (`npm run fonts`, committed)
src/og/             link-preview images (`node scripts/build-og.mjs` against a dev server, committed)
migrations/         D1: profiles, ratings, usage (rate limit), daily (stats)
```

## Privacy & abuse
- No raw IPs: rate-limit keys are `sha256(RL_SALT | day | scope | ip)`, rotating daily. Limits/day/IP: 20 self tests,
  40 ratings, 3 ratings per page, 10 email saves.
- Double rating: cookie `fr_rated` + `UNIQUE(profile_id, sha256(salt | random browser id | profile))`. Owners can't rate themselves.
- Honeypot field, Origin check, max 100 ratings per page, no free text anywhere.
- Owner can delete everything from their page; pages unused for 12 months are pruned. Email is stored only (no sending yet).
- Security headers + CSP (`script-src 'self'` + Cloudflare Web Analytics only). `/me/*` is `Referrer-Policy: no-referrer`.

## Stats
`npm run stats:preview` / `npm run stats` (wrangler + D1, no secret needed): profiles, invite opens, ratings, unlocks,
rater→initiator conversion and K ≈ ratings per profile × conversion, plus daily counters (home_view, start_view, self_done,
invite_open, rating_done, rater_cta, converted, unlock, share/copy/card clicks).
Optional web view: `/stats?key=…` after `npx wrangler secret put STATS_KEY [--env preview]` with a passphrase of your choice.

## Develop / test / deploy
```
npm install && pip install fonttools brotli
npm test                                  # unit tests (scoring, compare, i18n completeness, font coverage, QR, escaping)
npm run db:local && npx wrangler dev --env preview --port 8799 --var CANONICAL_ORIGIN:http://localhost:8799
BASE=http://localhost:8799 node test/e2e/flow.mjs   # Playwright: self test → 3 friends → unlocked result → share images
npm run fonts                             # after changing any copy (a unit test fails if a character is missing)
npm run deploy:preview
```
Secret: `RL_SALT` (`openssl rand -hex 32 | npx wrangler secret put RL_SALT [--env preview]`).

## 正式部署 (production go-live) — only after the user approves
```bash
cd services/friends
export CLOUDFLARE_ACCOUNT_ID=49269bb120d4265b6c98d2de76246d55 CLOUDFLARE_API_TOKEN=proxy-injected \
       NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt CI=1
npm ci && npm test
npx wrangler d1 create friends --location apac        # put the id into the TOP-LEVEL d1_databases entry (TO_BE_CREATED), commit
openssl rand -hex 32 | npx wrangler secret put RL_SALT
npm run deploy:production                              # migrations + deploy → friends.attention-alpha.com
```
If the final brand/domain changes: edit `src/config.js` (names), `routes` + `CANONICAL_ORIGIN` in `wrangler.jsonc`,
then `npm run fonts` and regenerate `src/og/`.
