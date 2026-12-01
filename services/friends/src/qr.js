// QR codes, computed on the server: an SVG for the page and a compact matrix for the client-side share image.
import qrcode from "qrcode-generator";

/** text → array of strings of "0"/"1", one per row (no quiet zone). */
export function qrMatrix(text) {
  const q = qrcode(0, "M");
  q.addData(text, "Byte");
  q.make();
  const n = q.getModuleCount();
  const rows = [];
  for (let r = 0; r < n; r++) {
    let s = "";
    for (let c = 0; c < n; c++) s += q.isDark(r, c) ? "1" : "0";
    rows.push(s);
  }
  return rows;
}

/** Matrix → SVG markup with a 4-module quiet zone. */
export function qrSvg(rows, { label = "QR code", fg = "#1E1B2E" } = {}) {
  const n = rows.length;
  const size = n + 8;
  let d = "";
  rows.forEach((row, r) => {
    for (let c = 0; c < n; c++) {
      if (row[c] !== "1") continue;
      let w = 1;
      while (c + w < n && row[c + w] === "1") w++;
      d += `M${c + 4} ${r + 4}h${w}v1h-${w}z`;
      c += w - 1;
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="${label}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="${fg}"/></svg>`;
}
