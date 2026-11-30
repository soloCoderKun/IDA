import { ja, type Messages } from "./ja.ts";
import { en } from "./en.ts";
import { zh } from "./zh.ts";
import { defaultLocale, type Locale } from "./core.ts";

// IDA の言語：日本語（基準）・英語・中国語（簡体字）。
// 決め方（src/lib/i18n/server.ts）：URL の ?lang= → 本人が選んだ cookie（ida_lang）→ ブラウザの言語 → 日本語

export * from "./core.ts";
export type { Messages };

const dictionaries: Record<Locale, Messages> = { ja, en, zh };

export function getMessages(locale: Locale = defaultLocale): Messages {
  return dictionaries[locale] ?? ja;
}
