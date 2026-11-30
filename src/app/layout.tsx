import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getMessages, htmlLang } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { I18nProvider } from "@/components/I18nProvider";
import { Header } from "@/components/Header";
import { ensureDemoSeeded } from "@/lib/seed";
import { currentUser } from "@/lib/auth";
import { siteUrl } from "@/lib/site";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { needsConsent } from "@/lib/account";
import { rememberLocale } from "@/lib/users";
import { Footer } from "@/components/Footer";
import { FONT_CSS } from "@/lib/fonts.generated";

/** 同意前でも見られるページ（同意画面そのもの、規約、公開ページ） */
const CONSENT_FREE = ["/consent", "/privacy", "/terms", "/about", "/", "/demo", "/join"];

// 既定では検索エンジンに載せない（ログイン後の画面など）。公開ページ（/、/about）だけが個別に index を許可する
export async function generateMetadata(): Promise<Metadata> {
  const t = getMessages(await getLocale());
  return {
    metadataBase: new URL(siteUrl()),
    title: t.meta.title,
    description: t.meta.description,
    icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
    appleWebApp: { capable: true, title: "IDA", statusBarStyle: "default" },
    robots: { index: false, follow: false },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f6f3f1",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await ensureDemoSeeded();
  const user = await currentUser();
  const h = await headers();
  const path = h.get("x-ida-path") ?? "";
  if (user && needsConsent(user) && !CONSENT_FREE.includes(path)) redirect("/consent");
  const lang = await getLocale();
  // AI が作る紹介カードを読み手の言語で書けるよう、本人の言語を覚えておく（変わったときだけ書き込む）
  if (user && user.locale !== lang && !user.isFictional) await rememberLocale(user.id, lang);
  return (
    <html lang={htmlLang[lang]}>
      <head>
        {/* フォントはこのサイトから配信する（外部のフォントサービスに接続しない） */}
        <link rel="stylesheet" href={FONT_CSS.ja} />
        {lang === "zh" && <link rel="stylesheet" href={FONT_CSS.zh} />}
      </head>
      <body className={user ? "has-tabbar" : undefined}>
        <I18nProvider locale={lang} messages={getMessages(lang)}>
          <Header user={user} locale={lang} path={path} />
          <main>
            <div className="wrap">{children}</div>
          </main>
          <Footer lang={lang} />
        </I18nProvider>
      </body>
    </html>
  );
}
