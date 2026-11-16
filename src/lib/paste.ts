/** 外部 AI の下書きを最大 3 項目に分ける（番号・箇条書き記号・括弧を外す） */
export function parseDraftPaste(raw: string, max = 3): string[] {
  return raw
    .normalize("NFKC")
    .split(/\r?\n/)
    .map((l) =>
      l
        .trim()
        .replace(/^(?:[-*・•●◯○]|\d+[.)）、:]|[①-⑩]|\(\d+\)|【\d+】)\s*/, "")
        .replace(/^["「『](.*)["」』]$/, "$1")
        .trim(),
    )
    .filter((l) => l.length > 0)
    .slice(0, max);
}
