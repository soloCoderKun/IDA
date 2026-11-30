import type { ProfileItem } from "../profile.ts";
import {
  CardsOutput,
  ModelUnavailableError,
  TurnOutput,
  type ModelService,
  type PromptItem,
  type TranscriptLine,
} from "./types.ts";

// 下見の会話（最大 2 ラウンド、各ロール 1 ラウンドあたり 2 発言まで）を進め、
// モデル出力を構造・参照の両面で検証する。モデルが返すのは参照名だけで、
// 抜粋の本文は必ずプログラムが承認済み項目から取り出す。

export const MAX_ROUNDS = 2;

export interface PrechatParty {
  nickname: string;
  /** 本人の画面の言語（紹介カードの言語） */
  locale?: string | null;
  items: ProfileItem[];
}

export interface PrechatLine {
  speaker: "A" | "B";
  round: number;
  text: string;
  citeItemIds: string[];
}

export interface SideCard {
  connection: string;
  excerptItemId: string;
  reasonItemIds: string[];
  opener: string;
}

export type PrechatResult =
  | { kind: "basis"; transcript: PrechatLine[]; forA: SideCard; forB: SideCard }
  | { kind: "no_basis"; transcript: PrechatLine[] };

const BANNED = /[%％]|相性度|マッチ度|運命/;
// 連絡先・外部誘導の混入を拒否（プロンプトインジェクション対策）
const CONTACT = /https?:|www\.|[@＠][\w.]{2,}|\d{6,}|line\s*id|ライン|インスタ|instagram|twitter|discord|電話番号|メアド|メールアドレス/i;
const unsafe = (s: string) => CONTACT.test(s.normalize("NFKC"));

function toPrompt(prefix: "A" | "B", items: ProfileItem[]) {
  const refToId = new Map<string, string>();
  const prompt: PromptItem[] = items.map((it, i) => {
    const ref = `${prefix}${i + 1}`;
    refToId.set(ref, it.id);
    return { id: ref, kind: it.kind, text: it.text };
  });
  return { prompt, refToId };
}

async function withRetry<T>(fn: () => Promise<unknown>, validate: (raw: unknown) => T | null): Promise<T> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await fn();
    const ok = validate(raw);
    if (ok) return ok;
  }
  throw new ModelUnavailableError("invalid_output");
}

export async function runPrechat(service: ModelService, a: PrechatParty, b: PrechatParty): Promise<PrechatResult> {
  const A = toPrompt("A", a.items);
  const B = toPrompt("B", b.items);
  const transcript: PrechatLine[] = [];
  const shared = { A: new Set<string>(), B: new Set<string>() };

  for (let round = 1 as 1 | 2; round <= MAX_ROUNDS; round = (round + 1) as 1 | 2) {
    for (const role of ["A", "B"] as const) {
      const self = role === "A" ? A : B;
      const party = role === "A" ? a : b;
      const lines: TranscriptLine[] = transcript.map((l) => ({ speaker: l.speaker, text: l.text }));
      const out = await withRetry(
        () => service.turn({ role, nickname: party.nickname, ownItems: self.prompt, transcript: lines, round }),
        (raw) => {
          const parsed = TurnOutput.safeParse(raw);
          if (!parsed.success) return null;
          // 自分の項目以外を根拠にした発言は受け付けない
          if (parsed.data.messages.some((m) => m.cites.some((c) => !self.refToId.has(c)))) return null;
          if (parsed.data.messages.some((m) => unsafe(m.text))) return null;
          return parsed.data;
        },
      );
      for (const m of out.messages) {
        m.cites.forEach((c) => shared[role].add(c));
        transcript.push({
          speaker: role,
          round,
          text: m.text.replace(/\s*\[[AB]\d+\]/g, "").trim(), // 本文に紛れた参照名は取り除く
          citeItemIds: m.cites.map((c) => self.refToId.get(c)!),
        });
      }
    }
  }

  // 編集段階のモデルには「下見の会話で実際に共有された項目」だけを渡す
  const sharedPrompt = (side: "A" | "B") => (side === "A" ? A : B).prompt.filter((p) => shared[side].has(p.id));
  const aShared = sharedPrompt("A");
  const bShared = sharedPrompt("B");
  const allShared = new Set([...shared.A, ...shared.B]);

  const cards = await withRetry(
    () =>
      service.cards({
        a: { nickname: a.nickname, shared: aShared, locale: a.locale },
        b: { nickname: b.nickname, shared: bShared, locale: b.locale },
        transcript: transcript.map((l) => ({ speaker: l.speaker, text: l.text })),
      }),
    (raw) => {
      const parsed = CardsOutput.safeParse(raw);
      if (!parsed.success) return null;
      const c = parsed.data;
      if (!c.has_basis) return c;
      if (!c.for_a || !c.for_b) return null;
      if (!shared.B.has(c.for_a.excerpt_ref) || !shared.A.has(c.for_b.excerpt_ref)) return null;
      for (const s of [c.for_a, c.for_b]) {
        if (s.reason_refs.some((r) => !allShared.has(r))) return null;
        if (BANNED.test(s.connection) || BANNED.test(s.opener)) return null;
        if (unsafe(s.connection) || unsafe(s.opener)) return null;
      }
      if (c.for_a.opener === c.for_b.opener) return null;
      return c;
    },
  );

  if (!cards.has_basis || !cards.for_a || !cards.for_b) return { kind: "no_basis", transcript };

  const resolve = (ref: string) => A.refToId.get(ref) ?? B.refToId.get(ref)!;
  const side = (s: NonNullable<typeof cards.for_a>): SideCard => ({
    connection: s.connection.replace(/\s*\[[AB]\d+\]/g, "").trim(),
    excerptItemId: resolve(s.excerpt_ref),
    reasonItemIds: s.reason_refs.map(resolve),
    opener: s.opener.trim(),
  });
  return { kind: "basis", transcript, forA: side(cards.for_a), forB: side(cards.for_b) };
}
