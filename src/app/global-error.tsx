"use client";

// ルートレイアウト自体が失敗したとき用（レイアウトの CSS が使えないので最小限のスタイル）
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="ja">
      <body style={{ margin: 0, background: "#f6f3f1", color: "#2b2627", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ maxWidth: 520, margin: "0 auto", padding: "64px 20px" }}>
          <h1 style={{ fontSize: 24 }}>うまく表示できませんでした。</h1>
          <p>少し時間をおいて、もう一度お試しください。</p>
          <p>
            <button onClick={() => reset()} style={{ padding: "12px 20px", background: "#9a5f53", color: "#fff", border: 0, borderRadius: 6 }}>
              もう一度試す
            </button>{" "}
            <a href="/" style={{ marginLeft: 12 }}>トップへ戻る</a>
          </p>
        </main>
      </body>
    </html>
  );
}
