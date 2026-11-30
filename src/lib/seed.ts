import { batch, newId, now, one, run, sql, type Stmt } from "./db.ts";
import { CONSENT_SCOPE, normalizeDraft, type DraftItem, type ProfileItem } from "./profile.ts";
import { matchStmts } from "./discovery.ts";
import { checkHardConditions } from "./conditions.ts";
import { DEMO_TEXT, DemoModelService } from "./ai/demo.ts";
import { runPrechat } from "./ai/prechat.ts";
import type { User } from "./users.ts";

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

function wipeDemoPoolStmts(): Stmt[] {
  // 事前に読まずに、条件付き DELETE だけで消す（他の招待グループには触れない）
  const users = "SELECT id FROM users WHERE pool_id = ?";
  const questions = `SELECT id FROM questions WHERE user_id IN (${users})`;
  const matches = `SELECT id FROM matches WHERE user_low IN (${users}) OR user_high IN (${users})`;
  const rooms = `SELECT id FROM rooms WHERE match_id IN (${matches})`;
  const P = DEMO_POOL;
  return [
    sql(`DELETE FROM question_deliveries WHERE question_id IN (${questions}) OR user_id IN (${users})`, P, P),
    sql(`DELETE FROM questions WHERE user_id IN (${users})`, P),
    sql(`DELETE FROM reports WHERE room_id IN (${rooms})`, P, P),
    sql(`DELETE FROM messages WHERE room_id IN (${rooms})`, P, P),
    sql(`DELETE FROM room_members WHERE room_id IN (${rooms})`, P, P),
    sql(`DELETE FROM rooms WHERE match_id IN (${matches})`, P, P),
    sql(`DELETE FROM prechat_messages WHERE match_id IN (${matches})`, P, P),
    sql(`DELETE FROM match_sides WHERE match_id IN (${matches})`, P, P),
    sql(`DELETE FROM matches WHERE user_low IN (${users}) OR user_high IN (${users})`, P, P),
    sql(`DELETE FROM profile_items WHERE user_id IN (${users})`, P),
    sql(`DELETE FROM profile_versions WHERE user_id IN (${users})`, P),
    sql(`DELETE FROM profile_drafts WHERE user_id IN (${users})`, P),
    sql(`DELETE FROM sessions WHERE user_id IN (${users})`, P),
    sql(`DELETE FROM discovery_locks WHERE user_id IN (${users})`, P),
    sql("DELETE FROM users WHERE pool_id = ?", P),
  ];
}

const SEED_KEY = "demo_seed";

/**
 * デモ用の招待グループを初期状態に戻す（他の招待グループには触れない）。
 * すべてを JS で組み立て、1 つの原子的なバッチで書き込む（D1 の呼び出し回数を最小にし、途中で落ちても半端に残らない）。
 */
export async function resetDemo() {
  const t0 = now();
  const stmts: Stmt[] = [
    ...wipeDemoPoolStmts(),
    sql("INSERT OR IGNORE INTO pools (id, name) VALUES (?, ?)", DEMO_POOL, "デモ（架空のメンバー）"),
    sql(
      "INSERT INTO invites (code, pool_id, max_uses, uses) VALUES (?, ?, 1000, 0) ON CONFLICT(code) DO UPDATE SET uses = 0",
      DEMO_INVITE,
      DEMO_POOL,
    ),
  ];
  const users = new Map<string, User>();
  const items = new Map<string, ProfileItem[]>();

  PERSONAS.forEach((p, i) => {
    const id = newId("u");
    const approved = p.state !== "draft";
    const versionId = approved ? newId("pv") : null;
    const normalized = normalizeDraft(p.draft).items;
    const user: User = {
      id,
      poolId: DEMO_POOL,
      nickname: p.nickname,
      age: p.age,
      intents: p.intents,
      gender: p.gender,
      seeking: p.seeking,
      ageMin: p.ageMin,
      ageMax: p.ageMax,
      isFictional: true,
      demoKey: p.key,
      discoveryEnabled: p.state === "approved",
      currentVersionId: versionId,
      lastDiscoveryAt: 0,
      lastDiscoveryOutcome: null,
      termsVersion: null, // 架空の人物は同意画面の対象外
      locale: null,
    };
    users.set(p.key, user);
    stmts.push(
      sql(
        `INSERT INTO users (id, pool_id, nickname, age, intents, gender, seeking, age_min, age_max, is_fictional, demo_key,
                            discovery_enabled, current_version_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`,
        id,
        DEMO_POOL,
        p.nickname,
        p.age,
        JSON.stringify(p.intents),
        p.gender,
        JSON.stringify(p.seeking),
        p.ageMin,
        p.ageMax,
        p.key,
        user.discoveryEnabled ? 1 : 0,
        versionId,
        t0 + i,
      ),
    );
    if (!approved) {
      stmts.push(sql("INSERT INTO profile_drafts (user_id, items_json, updated_at) VALUES (?, ?, ?)", id, JSON.stringify(p.draft), t0));
      return;
    }
    stmts.push(
      sql(
        "INSERT INTO profile_versions (id, user_id, version, status, consent_scope, approved_at) VALUES (?, ?, 1, 'approved', ?, ?)",
        versionId,
        id,
        CONSENT_SCOPE,
        t0,
      ),
    );
    const its: ProfileItem[] = normalized.map((it, position) => ({
      id: newId("it"),
      versionId: versionId!,
      userId: id,
      kind: it.kind,
      position,
      text: it.text,
    }));
    items.set(p.key, its);
    for (const it of its) {
      stmts.push(
        sql(
          "INSERT INTO profile_items (id, version_id, user_id, kind, position, text) VALUES (?, ?, ?, ?, ?, ?)",
          it.id,
          it.versionId,
          it.userId,
          it.kind,
          it.position,
          it.text,
        ),
      );
    }
  });

  // 朔さん × 千尋さんの保留中の紹介（撤回デモ用）。本番と同じ下見・検証・確定の文を使う
  const saku = users.get("saku")!;
  const chihiro = users.get("chihiro")!;
  const [A, B] = saku.id < chihiro.id ? [saku, chihiro] : [chihiro, saku];
  const result = await runPrechat(
    new DemoModelService(),
    { nickname: A.nickname, items: items.get(A.demoKey!)! },
    { nickname: B.nickname, items: items.get(B.demoKey!)! },
  );
  const hard = checkHardConditions(A, B);
  if (hard.ok) stmts.push(...matchStmts(A, B, A.currentVersionId!, B.currentVersionId!, hard.intent, result, "demo:fixed"));

  // 架空の人物が出している問い（後から紹介を有効にした人に、条件が合えば届く）
  const demoQuestions: [string, string][] = [
    ["chihiro", "大人になってから新しく始めたこと、ありますか？"],
    ["misaki", "地方に住んでみて、いちばん意外だったことは何ですか？"],
  ];
  for (const [key, text] of demoQuestions) {
    const u = users.get(key)!;
    stmts.push(
      sql(
        "INSERT INTO questions (id, user_id, version_id, text, status, created_at) VALUES (?, ?, ?, ?, 'open', ?)",
        newId("q"),
        u.id,
        u.currentVersionId,
        text,
        t0,
      ),
    );
  }

  stmts.push(
    sql(
      "INSERT INTO kv (key, value, updated_at) VALUES (?, 'done', ?) ON CONFLICT(key) DO UPDATE SET value = 'done', updated_at = excluded.updated_at",
      SEED_KEY,
      now(),
    ),
  );
  await batch(stmts);
}

export async function demoUserId(key: string): Promise<string | undefined> {
  return (await one<{ id: string }>("SELECT id FROM users WHERE demo_key = ?", key))?.id;
}

/**
 * 初回アクセス時に一度だけデモデータを作る。複数のインスタンスが同時に来ても、
 * 条件付き UPSERT で「作る役」を 1 つだけ取る（作成中に落ちたら 60 秒後に別の誰かがやり直す）。
 */
export async function ensureDemoSeeded() {
  if (!demoModeOn()) return;
  const row = await one<{ value: string }>("SELECT value FROM kv WHERE key = ?", SEED_KEY);
  if (row?.value === "done") return;
  const t = now();
  const claim = await run(
    `INSERT INTO kv (key, value, updated_at) VALUES (?, 'running', ?)
     ON CONFLICT(key) DO UPDATE SET value = 'running', updated_at = excluded.updated_at
     WHERE kv.value != 'done' AND kv.updated_at < ?`,
    SEED_KEY,
    t,
    t - 60_000,
  );
  if (!claim.changes) return;
  try {
    await resetDemo();
  } catch (e) {
    await run("DELETE FROM kv WHERE key = ? AND value = 'running'", SEED_KEY);
    throw e;
  }
}
