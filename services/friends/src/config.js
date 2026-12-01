// Brand, domain and product constants. Everything a rename / domain move touches lives here.
// The page origin is taken from the request (works on any domain); set the CANONICAL_ORIGIN var in
// wrangler.jsonc to pin canonical / hreflang / share links to one domain.

export const BRAND = {
  zh: { name: "朋友版人格测试", tagline: "朋友眼中的你，是哪种人格？", short: "朋友版人格测试" },
  ja: { name: "ともだち性格診断", tagline: "友だちから見たあなたは、どのタイプ？", short: "ともだち性格診断" },
  en: { name: "Friend-Rated Personality", tagline: "Which personality type do your friends see in you?", short: "Friend-Rated" },
};

export const CONTACT_EMAIL = "hello@attention-alpha.com";
export const OPERATOR = { name: "Attention Alpha", url: "https://attention-alpha.com" };

export const LANGS = ["zh", "ja", "en"];
export const DEFAULT_LANG = "zh";

export const MIN_RATINGS = 3; // results unlock at this many ratings (protects raters' anonymity)
export const MAX_RATINGS = 100; // per page
export const LIMITS = { self: 20, rate: 40, ratePerPage: 3, email: 10, ev: 300 }; // per IP per day

export const COOKIE = { lang: "fr_lang", owner: "fr_owner", rater: "fr_r", rated: "fr_rated", ref: "fr_ref" };
