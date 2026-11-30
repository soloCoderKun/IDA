"use client";
import { useEffect, useRef } from "react";
import { htmlLang, localeNames, type Locale } from "@/lib/i18n/core";

// 言語の切り替え（ドロップダウン）。attention-alpha.com 共通の見た目（docs/ui-language-switcher.md）。
// <details> なので JS がなくても開閉でき、項目は本物の <a hreflang> リンク（?lang= を付けた同じページ）。
// 選んだ言語は middleware が cookie（ida_lang）に保存する。JS は「外側クリック・Esc で閉じる」だけ。

const ORDER: Locale[] = ["en", "ja", "zh"];
const SHORT: Record<Locale, string> = { en: "EN", ja: "日本語", zh: "中文" };
const LABEL: Record<Locale, string> = { en: "Language", ja: "言語", zh: "语言" };

export function LangMenu({ locale, path }: { locale: Locale; path: string }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const onClick = (e: MouseEvent) => {
      if (d.open && !d.contains(e.target as Node)) d.open = false;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && d.open) {
        d.open = false;
        d.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("click", onClick);
    d.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      d.removeEventListener("keydown", onKey);
    };
  }, []);
  return (
    <details className="lang" ref={ref}>
      <summary aria-label={`${LABEL[locale]}: ${localeNames[locale]}`}>
        <svg className="globe" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.1">
          <circle cx="8" cy="8" r="6.5" />
          <path d="M1.5 8h13M8 1.5c2 2 2.8 4.2 2.8 6.5S10 12.5 8 14.5M8 1.5C6 3.5 5.2 5.7 5.2 8S6 12.5 8 14.5" />
        </svg>
        <span>{SHORT[locale]}</span>
        <svg className="caret" viewBox="0 0 10 10" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2">
          <path d="M2 3.5 5 6.5 8 3.5" />
        </svg>
      </summary>
      <ul className="lang-menu">
        {ORDER.map((l) => (
          <li key={l}>
            <a href={`${path}?lang=${l}`} hrefLang={htmlLang[l]} lang={htmlLang[l]} aria-current={l === locale ? "true" : undefined}>
              {localeNames[l]}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
