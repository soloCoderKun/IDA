import * as z from "zod/v4";

// モデルは「文章」だけを扱う。誰を紹介するか・権限・状態はプログラム側が決める。

export interface PromptItem {
  id: string; // 例 "A1"（モデルには内部 ID を見せず、短い参照名だけを渡す）
  kind: "topic" | "interests" | "about";
  text: string;
}

export interface TranscriptLine {
  speaker: "A" | "B";
  text: string;
}

export interface TurnInput {
  role: "A" | "B";
  nickname: string;
  ownItems: PromptItem[]; // 自分の承認済み項目のみ
  transcript: TranscriptLine[]; // 相手について知りうるのはここに出た内容だけ
  round: 1 | 2;
}

export const TurnOutput = z.object({
  messages: z
    .array(
      z.object({
        text: z.string().min(1).max(160),
        cites: z.array(z.string()).min(1).max(3),
      }),
    )
    .min(1)
    .max(2),
});
export type TurnOutput = z.infer<typeof TurnOutput>;

export interface CardsInput {
  /** locale: カードを読む本人の画面の言語（ja / en / zh）。connection と opener をこの言語で書く */
  a: { nickname: string; shared: PromptItem[]; locale?: string | null };
  b: { nickname: string; shared: PromptItem[]; locale?: string | null };
  transcript: TranscriptLine[];
}

const Side = z.object({
  connection: z.string().min(8).max(240), // 英語は日本語より文字数が多くなる
  excerpt_ref: z.string(),
  reason_refs: z.array(z.string()).min(1).max(10),
  opener: z.string().min(6).max(160).regex(/[？?]$/),
});

export const CardsOutput = z.object({
  has_basis: z.boolean(),
  for_a: Side.nullable(),
  for_b: Side.nullable(),
});
export type CardsOutput = z.infer<typeof CardsOutput>;

export class ModelUnavailableError extends Error {
  code: string;
  constructor(code: string) {
    super(`model_unavailable:${code}`);
    this.code = code;
  }
}

export interface ModelService {
  name: string;
  turn(input: TurnInput): Promise<unknown>;
  cards(input: CardsInput): Promise<unknown>;
}
