import { cookies, headers } from "next/headers";
import { defaultLocale, fromAcceptLanguage, getMessages, isLocale, LANG_COOKIE, type Locale } from "./index.ts";

/** いまのリクエストの言語：?lang=（middleware が x-ida-lang に載せる）→ cookie → Accept-Language → 日本語 */
export async function getLocale(): Promise<Locale> {
  const h = await headers();
  const param = h.get("x-ida-lang");
  if (isLocale(param)) return param;
  const saved = (await cookies()).get(LANG_COOKIE)?.value;
  if (isLocale(saved)) return saved;
  return fromAcceptLanguage(h.get("accept-language")) ?? defaultLocale;
}

/** サーバー側で使う辞書 */
export async function getT() {
  return getMessages(await getLocale());
}
