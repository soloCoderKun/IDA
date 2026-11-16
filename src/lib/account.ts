import { newId, now, one, run, tx } from "./db.ts";
import type { Gender, Intent } from "./users.ts";
import { logEvent } from "./log.ts";

export type JoinError = "invite" | "adult" | "nickname" | "intents" | "romance" | "range";

export interface JoinInput {
  invite: string;
  nickname: string;
  age: number;
  adult: boolean;
  intents: Intent[];
  gender: Gender | null;
  seeking: Gender[];
  ageMin: number;
  ageMax: number;
}

const GENDERS: Gender[] = ["female", "male", "other"];

export function validateJoin(i: JoinInput): JoinError | null {
  if (!i.adult || !Number.isInteger(i.age) || i.age < 18 || i.age > 99) return "adult";
  const nick = i.nickname.trim();
  if (nick.length < 1 || nick.length > 20) return "nickname";
  if (!i.intents.length || i.intents.some((x) => x !== "romance" && x !== "friend")) return "intents";
  if (i.intents.includes("romance") && (!i.gender || !i.seeking.length)) return "romance";
  if (i.gender && !GENDERS.includes(i.gender)) return "romance";
  if (i.seeking.some((g) => !GENDERS.includes(g))) return "romance";
  if (!(i.ageMin >= 18 && i.ageMax <= 99 && i.ageMin <= i.ageMax)) return "range";
  return null;
}

/** 招待コードを消費してユーザーを作る。招待グループ（pool）への所属はここでのみ決まる。 */
export function joinWithInvite(i: JoinInput): { userId: string } | { error: JoinError } {
  const err = validateJoin(i);
  if (err) return { error: err };
  return tx(() => {
    const code = i.invite.trim().toUpperCase();
    const inv = one<{ pool_id: string; uses: number; max_uses: number }>(
      "SELECT pool_id, uses, max_uses FROM invites WHERE code = ?",
      code,
    );
    if (!inv || inv.uses >= inv.max_uses) return { error: "invite" as const };
    run("UPDATE invites SET uses = uses + 1 WHERE code = ?", code);
    const userId = newId("u");
    run(
      `INSERT INTO users (id, pool_id, nickname, age, intents, gender, seeking, age_min, age_max, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      userId,
      inv.pool_id,
      i.nickname.trim(),
      i.age,
      JSON.stringify([...new Set(i.intents)]),
      i.gender,
      JSON.stringify(i.intents.includes("romance") ? [...new Set(i.seeking)] : []),
      i.ageMin,
      i.ageMax,
      now(),
    );
    logEvent("user.joined", { user: userId, pool: inv.pool_id });
    return { userId };
  });
}
