import { all, one } from "./db.ts";

export type Intent = "romance" | "friend";
export type Gender = "female" | "male" | "other";

export interface UserRow {
  id: string;
  pool_id: string;
  nickname: string;
  age: number;
  intents: string;
  gender: string | null;
  seeking: string;
  age_min: number;
  age_max: number;
  is_fictional: number;
  demo_key: string | null;
  discovery_enabled: number;
  current_version_id: string | null;
  last_discovery_at: number;
  last_discovery_outcome: string | null;
  created_at: number;
  terms_version: string | null;
  terms_accepted_at: number | null;
}

export interface User {
  id: string;
  poolId: string;
  nickname: string;
  age: number;
  intents: Intent[];
  gender: Gender | null;
  seeking: Gender[];
  ageMin: number;
  ageMax: number;
  isFictional: boolean;
  demoKey: string | null;
  discoveryEnabled: boolean;
  currentVersionId: string | null;
  lastDiscoveryAt: number;
  lastDiscoveryOutcome: string | null;
  /** 同意した利用規約・プライバシーポリシーの版（未同意なら null） */
  termsVersion: string | null;
}

export function toUser(r: UserRow): User {
  return {
    id: r.id,
    poolId: r.pool_id,
    nickname: r.nickname,
    age: r.age,
    intents: JSON.parse(r.intents),
    gender: (r.gender as Gender | null) ?? null,
    seeking: JSON.parse(r.seeking),
    ageMin: r.age_min,
    ageMax: r.age_max,
    isFictional: r.is_fictional === 1,
    demoKey: r.demo_key,
    discoveryEnabled: r.discovery_enabled === 1,
    currentVersionId: r.current_version_id,
    lastDiscoveryAt: r.last_discovery_at,
    lastDiscoveryOutcome: r.last_discovery_outcome,
    termsVersion: r.terms_version ?? null,
  };
}

export async function getUser(id: string): Promise<User | undefined> {
  const r = await one<UserRow>("SELECT * FROM users WHERE id = ?", id);
  return r ? toUser(r) : undefined;
}

export async function listPoolUsers(poolId: string): Promise<User[]> {
  return (await all<UserRow>("SELECT * FROM users WHERE pool_id = ? ORDER BY created_at", poolId)).map(toUser);
}
