import { ja, type Messages } from "./ja.ts";

// v0.1 は日本語のみ。将来はリクエストの言語設定から選ぶ。
const dictionaries: Record<string, Messages> = { ja };

export const defaultLocale = "ja";

export function getMessages(locale: string = defaultLocale): Messages {
  return dictionaries[locale] ?? ja;
}

export const t = getMessages();
