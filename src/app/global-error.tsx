"use client";
import { useEffect, useState } from "react";

// ルートレイアウト自体が失敗したとき用（レイアウトの CSS も辞書も使えないので、最小限の 3 言語の文言をここに置く）
const TEXT = {
  ja: { lang: "ja", title: "うまく表示できませんでした。", body: "少し時間をおいて、もう一度お試しください。", retry: "もう一度試す", home: "トップへ戻る" },
  en: { lang: "en", title: "Something went wrong.", body: "Please try again in a little while.", retry: "Try again", home: "Back to the top" },
  zh: { lang: "zh-Hans", title: "页面没能正常显示。", body: "请稍后再试。", retry: "再试一次", home: "回到首页" },
} as const;

function pick(): keyof typeof TEXT {
  const saved = document.cookie.match(/(?:^|; )ida_lang=(ja|en|zh)/)?.[1] as keyof typeof TEXT | undefined;
  if (saved) return saved;
  const nav = (navigator.language || "").toLowerCase();
  return nav.startsWith("zh") ? "zh" : nav.startsWith("en") ? "en" : "ja";
}

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [l, setL] = useState<keyof typeof TEXT>("ja");
  useEffect(() => setL(pick()), []);
  const x = TEXT[l];
  return (
    <html lang={x.lang}>
      <body style={{ margin: 0, background: "#f6f3f1", color: "#2b2627", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ maxWidth: 520, margin: "0 auto", padding: "64px 20px" }}>
          <h1 style={{ fontSize: 24 }}>{x.title}</h1>
          <p>{x.body}</p>
          <p>
            <button onClick={() => reset()} style={{ padding: "12px 20px", background: "#9a5f53", color: "#fff", border: 0, borderRadius: 6 }}>
              {x.retry}
            </button>{" "}
            <a href="/" style={{ marginLeft: 12 }}>{x.home}</a>
          </p>
        </main>
      </body>
    </html>
  );
}
