"use client";
import { createContext, useContext } from "react";
import type { Locale } from "@/lib/i18n/core";
import type { Messages } from "@/lib/i18n/ja";

const Ctx = createContext<{ locale: Locale; t: Messages } | null>(null);

/** レイアウトで選んだ言語の辞書を、クライアントのコンポーネントに渡す */
export function I18nProvider({ locale, messages, children }: { locale: Locale; messages: Messages; children: React.ReactNode }) {
  return <Ctx.Provider value={{ locale, t: messages }}>{children}</Ctx.Provider>;
}

export function useT(): Messages {
  const v = useContext(Ctx);
  if (!v) throw new Error("I18nProvider is missing");
  return v.t;
}

export function useLocale(): Locale {
  const v = useContext(Ctx);
  if (!v) throw new Error("I18nProvider is missing");
  return v.locale;
}
