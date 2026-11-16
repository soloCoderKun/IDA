import { batch, newId, now, sql } from "./db.ts";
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
  const userId = newId("u");
  // ユーザー作成と招待の消費を 1 つの原子的なバッチで（上限は INSERT の条件で判定）
  const [created] = await batch([
    sql(
      `INSERT INTO users (id, pool_id, nickname, age, intents, gender, seeking, age_min, age_max, created_at)
       SELECT ?, pool_id, ?, ?, ?, ?, ?, ?, ?, ? FROM invites WHERE code = ? AND uses < max_uses`,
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
    ),
    sql("UPDATE invites SET uses = uses + 1 WHERE code = ? AND EXISTS (SELECT 1 FROM users WHERE id = ?)", code, userId),
  ]);
  if (!created.changes) return { error: "invite" };
  logEvent("user.joined", { user: userId });
  return { userId };
}
