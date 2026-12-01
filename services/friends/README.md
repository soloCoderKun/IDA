# FBTI — 朋友调查局 (Friends' Bureau of Type Investigation)

"FBTI 2026 年度调查报告": rate yourself, let friends investigate you anonymously, compare.
A standalone Cloudflare Worker + D1. **No LLM calls, no third-party scripts.**

- Preview: https://preview-friends.attention-alpha.com (Worker `friends-preview`, D1 `friends-preview`, noindex)
- Production: https://friends.attention-alpha.com (Worker `friends`, D1 `friends`) — created after the user approves
- Brand name, tagline, contact, unlock threshold and limits: `src/config.js`. Domain: taken from the request;
  set `CANONICAL_ORIGIN` in `wrangler.jsonc` to pin canonical / share links to one domain (e.g. after a domain move).

## Modes (one site, both linked from the home page)
- **Interactive** `/{lang}/game` (main): 8 scene cards (`src/content.js`, 4 options each, weights on the 4 axes) →
  instant original title + four-letter code + share card A. Friends play the same cards as "what would {n} pick?" →
  instantly see their **match %** (+ tier, agent rank, the title they gave), can opt in to the "who knows you best" board.
- **Classic** `/{lang}/classic`: 16 Likert questions + 3 words; friends answer the third-person version; Johari window.

Unlock tiers by real answers only (`src/config.js`): 1 friend → teaser · **2 → full report** (friend-certified title,
**self-filter index** = RMS gap between self and friends' average × 1.3, average match, dimension bars) · 3+ → hidden titles.
Only aggregates are shown; individual picks/matches are never shown to the owner unless a friend joins the board.
Share cards (canvas, 1080×1440): A (title + "how thick is my self-filter?"), B (self vs certified + filter + best match), each
also as a no-QR version for RED. Invite links carry `?ch=wx|xhs|line|x|qr|card|link|share` for channel stats.
Titles, tiers, scenes and quotes live in `src/content.js` so single items can be changed or taken down.

## Layout
```
src/worker.js       routing, cookies, rate limits, D1
src/config.js       brand / domain / limits (rename here)
src/quiz.js         classic questions + words, scoring for both modes, compare(), filter index, match, hidden titles — pure
src/content.js      scene cards, 16 titles, filter / match tiers, agent ranks, hidden titles, quotes (zh master; ja/en draft)
src/i18n.js         UI copy (zh primary, ja, en) incl. share texts per platform
src/legal.js        research page (with DOIs), privacy policy, terms (ja authoritative)
src/page.js         HTML rendering (all user values escaped)   src/style.js  CSS
src/app.client.js   browser script (quiz stepper, copy/share, canvas share images, beacons) — imported as text
src/qr.js           QR matrix/SVG (qrcode-generator, MIT)       src/util.js   nickname cleaning
src/fonts/          self-hosted Inter + Noto Sans SC/JP subsets (`npm run fonts`, committed)
src/og/             link-preview images (`node scripts/build-og.mjs` against a dev server, committed)
migrations/         D1: profiles, ratings, usage (rate limit), daily (stats); 0002 adds mode/choices/match/public_name
```

## Privacy & abuse
- No raw IPs: rate-limit keys are `sha256(RL_SALT | day | scope | ip)`, rotating daily. Limits/day/IP: 20 self tests,
  40 ratings, 3 ratings per page, 10 email saves.
- Double rating: cookie `fr_rated` + `UNIQUE(profile_id, sha256(salt | random browser id | profile))`. Owners can't rate themselves.
- Honeypot field, Origin check, max 100 ratings per page, no free text anywhere.
- Owner can delete everything from their page; pages unused for 12 months are pruned. Email is stored only (no sending yet).
- Security headers + CSP (`script-src 'self'` + Cloudflare Web Analytics only). `/me/*` is `Referrer-Policy: no-referrer`.

## Known limitations (accepted)
- Aggregates still move when a new answer arrives. Friends' dimension averages and the filter index are rounded to 5 %.
  The average match is shown as a number (user decision: friends rate friends, so partial back-calculation is accepted).
- An owner can answer their own link from another browser / private window (per-IP limit is 3 per page per day; shared
  dorm/office Wi-Fi makes stricter IP limits unfair). We never fabricate answers ourselves.
- `MAX_RATINGS` is checked without a lock; concurrent submits can exceed it by 1–2.
- Opening the private link sets the owner cookie, so someone who receives a leaked private link is treated as the owner.

## Stats
`npm run stats:preview` / `npm run stats` (wrangler + D1, no secret needed): profiles, invite opens, ratings, unlocks,
rater→initiator conversion and K ≈ ratings per profile × conversion, plus daily counters (home_view, start_view, self_done,
open_invite (+ per channel), start_friend, finish_friend, friend_to_self, unlock_tier:1/2/3, board_join, share_card_a/b, copy/share clicks).
Optional web view: `/stats?key=…` after `npx wrangler secret put STATS_KEY [--env preview]` with a passphrase of your choice.

## Develop / test / deploy
```
npm install && pip install fonttools brotli
npm test                                  # unit tests (scoring, compare, i18n completeness, font coverage, QR, escaping)
npm run db:local && npx wrangler dev --env preview --port 8799 --var CANONICAL_ORIGIN:http://localhost:8799
BASE=http://localhost:8799 node test/e2e/game.mjs   # interactive: self → 3 friends guess (1 joins the board) → report → cards
BASE=http://localhost:8799 node test/e2e/flow.mjs   # classic flow
# research opt-in (needs /stats, so start wrangler dev with an extra --var STATS_KEY:localtest):
BASE=http://localhost:8799 STATS_KEY=localtest node test/e2e/research.mjs   # off by default → opt in → snapshot after unlock → opt out / delete removes it
npm run fonts                             # after changing any copy (a unit test fails if a character is missing)
npm run deploy:preview
```
`test/e2e/research.mjs` reads `/stats`, so it only runs where `STATS_KEY` is set. Production has no `STATS_KEY`, so this test is for local dev only.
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
