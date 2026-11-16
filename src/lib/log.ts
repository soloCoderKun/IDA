// 運用ログ。会話本文・プロフィール本文・モデル入出力は絶対にここへ渡さない。
// イベント名と ID・件数・エラー種別だけを記録する。

type Fields = Record<string, string | number | boolean | null | undefined>;

export function logEvent(event: string, fields: Fields = {}) {
  if (process.env.IDA_LOG === "off") return;
  const safe: Fields = {};
  for (const [k, v] of Object.entries(fields)) {
    // 念のため長い文字列は切り詰める（ID・種別以外が紛れ込んでも本文を残さない）
    safe[k] = typeof v === "string" && v.length > 64 ? `${v.slice(0, 16)}…(${v.length})` : v;
  }
  console.info(JSON.stringify({ at: new Date().toISOString(), event, ...safe }));
}
