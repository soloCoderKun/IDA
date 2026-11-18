import type { Metadata, Viewport } from "next";
import "./globals.css";
import { t } from "@/lib/i18n";
import { Header } from "@/components/Header";
import { ensureDemoSeeded } from "@/lib/seed";
import { currentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: t.meta.title,
  description: t.meta.description,
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "IDA", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f7f5f0",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await ensureDemoSeeded();
  const user = await currentUser();
  return (
    <html lang="ja">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif&family=Noto+Sans+JP:wght@400;500&family=Shippori+Mincho:wght@500;600&display=swap"
        />
      </head>
      <body className={user ? "has-tabbar" : undefined}>
        <Header user={user} />
        <main>
          <div className="wrap">{children}</div>
        </main>
      </body>
    </html>
  );
}
