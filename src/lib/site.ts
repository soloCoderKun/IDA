// 公開 URL と検索エンジン向けの設定。
// IDA_SITE_URL: 正規の URL（本番 https://ida.attention-alpha.com、プレビューは preview-ida…）
// IDA_INDEXING: "on" のときだけ検索エンジンに載せる（プレビュー・ローカルは載せない）

export function siteUrl(): string {
  return (process.env.IDA_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function indexingOn(): boolean {
  return process.env.IDA_INDEXING === "on";
}

/** 検索エンジンに載せてよいページ（ログイン前の公開ページだけ） */
export const PUBLIC_PATHS = ["/", "/about", "/privacy", "/terms"] as const;

/** 親会社サイトで公開している IDA 用の OG 画像 */
export const OG_IMAGE = "https://attention-alpha.com/og-ida.png";
