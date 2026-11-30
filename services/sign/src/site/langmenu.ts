// 语言切换（下拉）。与主页（sites/attention-alpha/src/langmenu.js）同样的样子和行为：
// <details> 无 JS 也能开合，项目是真正的 <a hreflang> 链接；/site/lang.js 只负责点外面或按 Esc 关闭。
// 规范见 docs/ui-language-switcher.md。选择的语言记在 cookie as_lang（/、/privacy 等按它跳转；隐私政策里写明）。
import type { Lang } from "./i18n";

const ORDER: Lang[] = ["en", "ja", "zh"];
const NAMES: Record<Lang, string> = { en: "English", ja: "日本語", zh: "中文" };
const SHORT: Record<Lang, string> = { en: "EN", ja: "日本語", zh: "中文" };
const LABEL: Record<Lang, string> = { en: "Language", ja: "言語", zh: "语言" };
const HREFLANG: Record<Lang, string> = { ja: "ja", en: "en", zh: "zh-Hans" };
export const GLOBE = `<svg class="globe" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.1"><circle cx="8" cy="8" r="6.5"/><path d="M1.5 8h13M8 1.5c2 2 2.8 4.2 2.8 6.5S10 12.5 8 14.5M8 1.5C6 3.5 5.2 5.7 5.2 8S6 12.5 8 14.5"/></svg>`;
export const CARET = `<svg class="caret" viewBox="0 0 10 10" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M2 3.5 5 6.5 8 3.5"/></svg>`;

export function langMenu(lang: Lang, hrefOf: (l: Lang) => string) {
  const items = ORDER.map(
    (l) => `<li><a href="${hrefOf(l)}" hreflang="${HREFLANG[l]}" lang="${l}" data-lang="${l}"${l === lang ? ' aria-current="true"' : ""}>${NAMES[l]}</a></li>`,
  ).join("");
  return `<details class="lang"><summary aria-label="${LABEL[lang]}: ${NAMES[lang]}">${GLOBE}<span>${SHORT[lang]}</span>${CARET}</summary><ul class="lang-menu">${items}</ul></details>`;
}

export const LANG_CSS = `
.lang{position:relative}
.lang summary{list-style:none;display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-size:13px;color:var(--ink-soft);padding:6px 2px;border-radius:6px;user-select:none}
.lang summary::-webkit-details-marker{display:none}
.lang summary:hover,.lang[open] summary{color:var(--ink)}
.lang summary:focus-visible{outline-offset:2px}
.lang .globe{width:14px;height:14px}
.lang .caret{width:9px;height:9px;transition:transform .2s ease}
.lang[open] .caret{transform:rotate(180deg)}
@media (prefers-reduced-motion:reduce){.lang .caret{transition:none}}
.lang-menu{position:absolute;right:0;top:calc(100% + 8px);min-width:150px;margin:0;padding:6px;list-style:none;background:var(--bg);border:1px solid var(--line);border-radius:10px;box-shadow:0 18px 40px -24px rgba(30,29,31,.35);z-index:30}
.lang-menu a{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:9px 10px;border-radius:6px;font-size:14px;color:var(--ink-soft);text-decoration:none}
.lang-menu a:hover,.lang-menu a:focus-visible{background:#ecebe7;color:var(--ink);outline:none}
.lang-menu a[aria-current="true"]{color:var(--ink)}
.lang-menu a[aria-current="true"]::after{content:"";width:6px;height:6px;border-radius:50%;background:var(--rose)}
`;

export const LANG_COOKIE = "as_lang";
/** /site/lang.js：点外面或按 Esc 关闭；点选时把语言记进 cookie（同源脚本，CSP 只放行 'self'）。 */
export const LANG_JS = `document.querySelectorAll("details.lang").forEach((d) => {
  const s = d.querySelector("summary");
  document.addEventListener("click", (e) => { if (d.open && !d.contains(e.target)) d.open = false; });
  d.addEventListener("keydown", (e) => { if (e.key === "Escape" && d.open) { d.open = false; s.focus(); } });
  d.querySelectorAll("a[data-lang]").forEach((a) => a.addEventListener("click", () => { document.cookie = "${"as_lang"}=" + a.dataset.lang + "; path=/; max-age=31536000; samesite=lax; secure"; }));
});
`;
