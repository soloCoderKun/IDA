import { newId, now, run } from "./db.ts";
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
export async function joinWithInvite(i: JoinInput): Promise<{ userId: string } | { error: JoinError }> {
  const err = validateJoin(i);
  if (err) return { error: err };
  const code = i.invite.trim().toUpperCase();
  // 使用回数の上限を条件付き UPDATE で原子的に消費する
  const used = await run("UPDATE invites SET uses = uses + 1 WHERE code = ? AND uses < max_uses", code);
  if (!used.changes) return { error: "invite" };
  const userId = newId("u");
  await run(
    `INSERT INTO users (id, pool_id, nickname, age, intents, gender, seeking, age_min, age_max, created_at)
     SELECT ?, pool_id, ?, ?, ?, ?, ?, ?, ?, ? FROM invites WHERE code = ?`,
    userId,
    i.nickname.trim(),
    i.age,
    JSON.stringify([...new Set(i.intents)]),
    i.gender,
    JSON.stringify(i.intents.includes("romance") ? [...new Set(i.seeking)] : []),
    i.ageMin,
    i.ageMax,
    now(),
    code,
  );
  logEvent("user.joined", { user: userId });
  return { userId };
}
