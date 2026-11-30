// 言語まわりの共通部分（辞書を読み込まないので、クライアントからも軽く使える）
export const locales = ["ja", "en", "zh"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "ja";
export const LANG_COOKIE = "ida_lang";

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (locales as readonly string[]).includes(v);
}

/** <html lang> などに使う BCP 47 のタグ */
export const htmlLang: Record<Locale, string> = { ja: "ja", en: "en", zh: "zh-Hans" };
/** 日付・時刻の書式（Intl） */
export const intlLocale: Record<Locale, string> = { ja: "ja-JP", en: "en-US", zh: "zh-CN" };
/** 言語の切り替えに出す名前（それぞれの言語で） */
export const localeNames: Record<Locale, string> = { ja: "日本語", en: "English", zh: "中文" };

/** Accept-Language から対応する言語を選ぶ */
export function fromAcceptLanguage(header: string | null | undefined): Locale | null {
  for (const part of (header ?? "").split(",")) {
    const tag = part.split(";")[0].trim().toLowerCase();
    if (tag.startsWith("ja")) return "ja";
    if (tag.startsWith("zh")) return "zh";
    if (tag.startsWith("en")) return "en";
  }
  return null;
}

/** 文中の {name} などを差し込む */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

