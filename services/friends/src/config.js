// Brand, domain and product constants. Everything a rename / domain move touches lives here.
// The page origin is taken from the request (works on any domain); set the CANONICAL_ORIGIN var in
// wrangler.jsonc to pin canonical / hreflang / share links to one domain.

export const YEAR = 2026; // "FBTI 2026 年度调查报告" packaging

export const BRAND = {
  zh: { name: "FBTI", full: "FBTI 朋友调查局", tagline: `FBTI · ${YEAR} 年度朋友眼中的我`, short: "FBTI", report: `FBTI ${YEAR} 年度调查报告` },
  ja: { name: "FBTI", full: "FBTI 友だち調査局", tagline: `FBTI · 友だちから見た私 ${YEAR}`, short: "FBTI", report: `FBTI ${YEAR} 年間調査レポート` },
  en: { name: "FBTI", full: "FBTI · Friends' Bureau of Type Investigation", tagline: `FBTI · Me, through my friends' eyes (${YEAR})`, short: "FBTI", report: `FBTI ${YEAR} Annual Investigation Report` },
};

export const CONTACT_EMAIL = "hello@attention-alpha.com";
export const OPERATOR = { name: "Attention Alpha", url: "https://attention-alpha.com" };

export const LANGS = ["zh", "ja", "en"];
export const DEFAULT_LANG = "zh";
export const MODES = ["game", "classic"]; // game = scene cards (main), classic = questionnaire

// Unlock tiers by number of friends who actually answered (never by shares).
export const TEASER_MIN = 1; // a teaser on the owner page
export const UNLOCK_MIN = 2; // full report (protects raters' anonymity: only aggregates are shown)
export const HIDDEN_MIN = 3; // hidden titles
export const MIN_RATINGS = UNLOCK_MIN;
export const MAX_RATINGS = 100; // per page
export const LIMITS = { self: 20, rate: 40, ratePerPage: 3, email: 10, ev: 300, name: 20 }; // per IP per day

export const COOKIE = { lang: "fr_lang", owner: "fr_owner", rater: "fr_r", rated: "fr_rated", ref: "fr_ref" };
export const CHANNELS = ["wx", "xhs", "line", "x", "qr", "card", "link", "text", "share"]; // ?ch= on invite links
