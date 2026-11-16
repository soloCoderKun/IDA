import type { Intent, User } from "./users.ts";

// 双方が明示した「硬い条件」。AI ではなくプログラムだけで判定する。

export type HardCheck =
  | { ok: true; intent: Intent }
  | { ok: false; reason: "pool" | "intent" | "age" | "gender" };

function ageFits(viewer: User, other: User) {
  return other.age >= viewer.ageMin && other.age <= viewer.ageMax;
}

function romanceFits(a: User, b: User) {
  return !!a.gender && !!b.gender && a.seeking.includes(b.gender) && b.seeking.includes(a.gender);
}

export function checkHardConditions(a: User, b: User): HardCheck {
  if (a.poolId !== b.poolId) return { ok: false, reason: "pool" };
  if (!ageFits(a, b) || !ageFits(b, a)) return { ok: false, reason: "age" };
  const overlap = a.intents.filter((i) => b.intents.includes(i));
  if (overlap.length === 0) return { ok: false, reason: "intent" };
  if (overlap.includes("romance") && romanceFits(a, b)) return { ok: true, intent: "romance" };
  if (overlap.includes("friend")) return { ok: true, intent: "friend" };
  return { ok: false, reason: "gender" };
}

// ---- 会話の手がかりになりそうな相手を先に試すための、軽い文字 bigram 類似度 ----

export function bigrams(text: string): Set<string> {
  const s = text.normalize("NFKC").toLowerCase().replace(/[\s、。，．,.!?！？「」『』（）()・…ー]/g, "");
  const out = new Set<string>();
  for (let i = 0; i < s.length - 1; i++) out.add(s.slice(i, i + 2));
  return out;
}

export function similarity(a: string, b: string): number {
  const A = bigrams(a);
  const B = bigrams(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return inter / Math.sqrt(A.size * B.size);
}
