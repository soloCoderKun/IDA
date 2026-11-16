import { all, newId, now, one, run, tx } from "./db.ts";
import { approveDraft, saveDraft, setDiscovery, type DraftItem } from "./profile.ts";
import { runDiscovery } from "./discovery.ts";
import { DEMO_TEXT } from "./ai/demo.ts";

// デモ用の架空メンバー。すべて架空で、デモ用の招待グループ（pool_demo）の中だけに存在する。

export const DEMO_POOL = "pool_demo";
export const DEMO_INVITE = "IDA-DEMO-2026";

export function demoModeOn() {
  return process.env.IDA_DEMO_MODE !== "off";
}

interface Persona {
  key: string;
  nickname: string;
  age: number;
  intents: ("romance" | "friend")[];
  gender: "female" | "male" | "other" | null;
  seeking: ("female" | "male" | "other")[];
  ageMin: number;
  ageMax: number;
  draft: DraftItem[];
  state: "draft" | "approved" | "paused";
  role: string; // デモでの役割（デモページに表示）
}

const topics = (texts: string[]): DraftItem[] => texts.map((text) => ({ kind: "topic", text }));

export const PERSONAS: Persona[] = [
  {
    key: "aoi",
    nickname: "葵",
    age: 29,
    intents: ["romance"],
    gender: "female",
    seeking: ["male"],
    ageMin: 27,
    ageMax: 38,
    draft: [...topics(DEMO_TEXT.aoi), { kind: "interests", text: "喫茶店、朝の散歩、古い団地の写真" }],
    state: "draft",
    role: "主人公 A：話題は下書き済み・未承認。承認から始める。",
  },
  {
    key: "ren",
    nickname: "蓮",
    age: 31,
    intents: ["romance"],
    gender: "male",
    seeking: ["female"],
    ageMin: 25,
    ageMax: 35,
    draft: [...topics(DEMO_TEXT.ren), { kind: "about", text: "福岡で3年暮らして、いまは東京で編集の仕事をしています。" }],
    state: "draft",
    role: "主人公 B：話題は下書き済み・未承認。A の後に承認する。",
  },
  {
    key: "ken",
    nickname: "健",
    age: 44,
    intents: ["romance"],
    gender: "male",
    seeking: ["female"],
    ageMin: 35,
    ageMax: 50,
    draft: topics(["週末は山小屋でアルバイトをしています。", "東京と長野の二拠点生活を三年続けています。"]),
    state: "approved",
    role: "年齢の条件が合わないため、葵さんには紹介されない。",
  },
  {
    key: "misaki",
    nickname: "美咲",
    age: 27,
    intents: ["friend"],
    gender: "female",
    seeking: [],
    ageMin: 22,
    ageMax: 40,
    draft: topics(["地方移住を考えている人と、情報交換がしたい。", "最近、近所の銭湯めぐりを始めました。"]),
    state: "approved",
    role: "友人のみ希望。恋愛のみの人とは意図が重ならない。",
  },
  {
    key: "saku",
    nickname: "朔",
    age: 33,
    intents: ["romance"],
    gender: "male",
    seeking: ["female"],
    ageMin: 30,
    ageMax: 38,
    draft: topics(DEMO_TEXT.saku),
    state: "approved",
    role: "千尋さんとの紹介が保留中。千尋さんが取り下げると失効する。",
  },
  {
    key: "chihiro",
    nickname: "千尋",
    age: 30,
    intents: ["romance", "friend"],
    gender: "female",
    seeking: ["male"],
    ageMin: 28,
    ageMax: 40,
    draft: topics(DEMO_TEXT.chihiro),
    state: "approved",
    role: "撤回のデモ用。設定から「話題を取り下げる」を押す。",
  },
  {
    key: "minato",
    nickname: "湊",
    age: 35,
    intents: ["romance", "friend"],
    gender: "male",
    seeking: ["female"],
    ageMin: 25,
    ageMax: 40,
    draft: topics(["子どもの頃に住んでいた町を、地図アプリで歩くのが好きです。", "引っ越しを七回した話なら、いくらでもできます。"]),
    state: "paused",
    role: "紹介をお休み中のため、誰にも紹介されない。",
  },
];

export function personaRole(key: string | null) {
  return PERSONAS.find((p) => p.key === key)?.role ?? null;
}

function wipeDemoPool() {
  const ids = all<{ id: string }>("SELECT id FROM users WHERE pool_id = ?", DEMO_POOL).map((r) => r.id);
  if (!ids.length) return;
  const q = ids.map(() => "?").join(",");
  const matchIds = all<{ id: string }>(`SELECT id FROM matches WHERE user_low IN (${q}) OR user_high IN (${q})`, ...ids, ...ids).map((r) => r.id);
  if (matchIds.length) {
    const mq = matchIds.map(() => "?").join(",");
    const roomIds = all<{ id: string }>(`SELECT id FROM rooms WHERE match_id IN (${mq})`, ...matchIds).map((r) => r.id);
    if (roomIds.length) {
      const rq = roomIds.map(() => "?").join(",");
      run(`DELETE FROM messages WHERE room_id IN (${rq})`, ...roomIds);
      run(`DELETE FROM room_members WHERE room_id IN (${rq})`, ...roomIds);
      run(`DELETE FROM rooms WHERE id IN (${rq})`, ...roomIds);
    }
    run(`DELETE FROM prechat_messages WHERE match_id IN (${mq})`, ...matchIds);
    run(`DELETE FROM match_sides WHERE match_id IN (${mq})`, ...matchIds);
    run(`DELETE FROM matches WHERE id IN (${mq})`, ...matchIds);
  }
  run(`DELETE FROM profile_items WHERE user_id IN (${q})`, ...ids);
  run(`DELETE FROM profile_versions WHERE user_id IN (${q})`, ...ids);
  run(`DELETE FROM profile_drafts WHERE user_id IN (${q})`, ...ids);
  run(`DELETE FROM sessions WHERE user_id IN (${q})`, ...ids);
  run(`DELETE FROM discovery_locks WHERE user_id IN (${q})`, ...ids);
  run(`DELETE FROM users WHERE id IN (${q})`, ...ids);
}

/** デモ用の招待グループを初期状態に戻す（他の招待グループには触れない） */
export async function resetDemo() {
  tx(() => {
    wipeDemoPool();
    run("INSERT OR IGNORE INTO pools (id, name) VALUES (?, ?)", DEMO_POOL, "デモ（架空のメンバー）");
    run(
      "INSERT INTO invites (code, pool_id, max_uses, uses) VALUES (?, ?, 1000, 0) ON CONFLICT(code) DO UPDATE SET uses = 0",
      DEMO_INVITE,
      DEMO_POOL,
    );
    PERSONAS.forEach((p, i) => {
      run(
        `INSERT INTO users (id, pool_id, nickname, age, intents, gender, seeking, age_min, age_max, is_fictional, demo_key, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        newId("u"),
        DEMO_POOL,
        p.nickname,
        p.age,
        JSON.stringify(p.intents),
        p.gender,
        JSON.stringify(p.seeking),
        p.ageMin,
        p.ageMax,
        p.key,
        now() + i,
      );
    });
  });
  for (const p of PERSONAS) {
    const id = demoUserId(p.key)!;
    saveDraft(id, p.draft);
    if (p.state !== "draft") approveDraft(id);
    if (p.state === "paused") setDiscovery(id, false);
  }
  // 朔さん × 千尋さんの保留中の紹介を、通常の発見処理で作っておく（撤回デモ用）
  await runDiscovery(demoUserId("saku")!);
}

export function demoUserId(key: string): string | undefined {
  return one<{ id: string }>("SELECT id FROM users WHERE demo_key = ?", key)?.id;
}

export async function ensureDemoSeeded() {
  if (!demoModeOn()) return;
  if (!one("SELECT 1 FROM users WHERE demo_key = 'aoi'")) await resetDemo();
}
