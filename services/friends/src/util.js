// Small pure helpers (unit-tested without the Worker runtime).

/** Clean a nickname: no control chars, collapsed spaces, 1–20 code points. */
export function cleanNickname(v) {
  const s = String(v ?? "").normalize("NFC").replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, "").replace(/\s+/g, " ").trim();
  const cps = [...s];
  return cps.length >= 1 && cps.length <= 20 ? s : null;
}
