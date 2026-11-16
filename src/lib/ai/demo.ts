import { similarity } from "../conditions.ts";
import type { CardsInput, ModelService, PromptItem, TranscriptLine, TurnInput } from "./types.ts";

// API キー不要のデモ用モデル。出力は固定（決定的）で、本物のモデルと同じ検証を通る。
// 架空人物どうしには台本、それ以外には項目から機械的に組み立てた文を返す。

interface ScriptLine {
  text: string;
  cite: number; // そのペルソナの項目の position
}

interface Script {
  p: string[]; // ペルソナ p の承認済み項目テキスト（シード時と一致する場合だけ台本を使う）
  q: string[];
  turns: { p1: ScriptLine; q1: ScriptLine; p2: ScriptLine; q2: ScriptLine };
  // forP = p に見せるカード（抜粋は q の項目）
  forP: { connection: string; excerpt: number; reasonsP: number[]; reasonsQ: number[]; opener: string };
  forQ: { connection: string; excerpt: number; reasonsP: number[]; reasonsQ: number[]; opener: string };
}

export const DEMO_TEXT = {
  aoi: [
    "東京を離れて、地方で暮らすか迷っています。仕事はリモートでもできるけれど、友だちと離れるのが少しこわい。",
    "最近、朝に近所を散歩するようになって、知らなかった喫茶店を三つ見つけました。",
    "誰かが「住む場所を決めた理由」を聞いてみたい。",
  ],
  ren: [
    "3年前に東京から福岡へ移って、去年また東京に戻ってきました。",
    "戻ってきてから、前より東京の街を歩くのが好きになった気がします。",
    "大人になってからの友だちのつくり方について、誰かと話してみたい。",
  ],
  chihiro: [
    "仕事を辞めて、半年だけ製菓学校に通うことにしました。",
    "人生で一番おいしかった朝ごはんの話を聞くのが好きです。",
  ],
  saku: [
    "パン屋で働いていた時期があって、朝4時に起きる生活をしていました。",
    "最近は、何かを習い始めた大人の話にいちばん惹かれます。",
  ],
};

const SCRIPTS: Script[] = [
  {
    p: DEMO_TEXT.aoi,
    q: DEMO_TEXT.ren,
    turns: {
      p1: { text: "東京を離れて地方で暮らすか、ずっと迷っています。友だちと離れるのが少しこわくて。", cite: 0 },
      q1: { text: "僕は3年前に一度福岡へ移って、去年東京に戻ってきました。離れてみて分かったことが結構あります。", cite: 0 },
      p2: { text: "住む場所を決めた理由って、人それぞれですよね。戻ろうと思ったきっかけを聞いてみたいです。", cite: 2 },
      q2: { text: "戻ってからは、前より東京の街を歩くのが好きになりました。見え方が変わったのかもしれません。", cite: 1 },
    },
    forP: {
      connection: "あなたがいま迷っている「東京を離れること」を、蓮さんは一度経験して、また戻ってきています。",
      excerpt: 0,
      reasonsP: [0, 2],
      reasonsQ: [0, 1],
      opener: "離れてみて初めて気づいた、東京の好きなところって何でしたか？",
    },
    forQ: {
      connection: "葵さんは、いま東京を離れるかどうか迷っています。蓮さんが一度通ってきた分かれ道です。",
      excerpt: 0,
      reasonsP: [0],
      reasonsQ: [0],
      opener: "離れるかどうか考えるとき、いちばん引っかかっているのはどんなことですか？",
    },
  },
  {
    p: DEMO_TEXT.chihiro,
    q: DEMO_TEXT.saku,
    turns: {
      p1: { text: "仕事を辞めて、半年だけ製菓学校に通うことにしました。", cite: 0 },
      q1: { text: "パン屋で働いていたことがあって、朝4時起きの生活をしていました。", cite: 0 },
      p2: { text: "朝ごはんの話を聞くのが好きなんです。早起きの生活だと、朝はどうしていましたか。", cite: 1 },
      q2: { text: "何かを習い始めた大人の話には、いちばん惹かれます。", cite: 1 },
    },
    forP: {
      connection: "製菓を学び始めたあなたと、パン屋で朝4時から働いていた朔さん。粉とオーブンの朝を知っている二人です。",
      excerpt: 0,
      reasonsP: [0],
      reasonsQ: [0],
      opener: "朝4時に起きていた頃、仕事前にいちばん楽しみだったことは何でしたか？",
    },
    forQ: {
      connection: "千尋さんは仕事を辞めて製菓学校に通い始めたところ。朔さんが惹かれる「習い始めた大人」の話です。",
      excerpt: 0,
      reasonsP: [0],
      reasonsQ: [1],
      opener: "製菓学校に通おうと決めた、最後のひと押しは何でしたか？",
    },
  },
];

function findPersona(items: PromptItem[]): { script: Script; side: "p" | "q" } | null {
  const texts = items.filter((i) => i.kind === "topic").map((i) => i.text);
  for (const script of SCRIPTS) {
    const same = (arr: string[]) => arr.length === texts.length && arr.every((t, i) => texts[i] === t);
    if (same(script.p)) return { script, side: "p" };
    if (same(script.q)) return { script, side: "q" };
  }
  return null;
}

const topicRef = (items: PromptItem[], pos: number) => items.filter((i) => i.kind === "topic")[pos]?.id;

const short = (s: string, n = 26) => {
  const t = s.replace(/[。．.]+$/, "");
  return t.length > n ? `${t.slice(0, n)}…` : t;
};

function bestOwnItem(own: PromptItem[], transcript: TranscriptLine[], used: Set<string>): PromptItem {
  const context = transcript.map((l) => l.text).join(" ");
  const candidates = own.filter((i) => !used.has(i.id));
  const pool = candidates.length ? candidates : own;
  if (!context) return pool[0];
  return [...pool].sort((x, y) => similarity(y.text, context) - similarity(x.text, context))[0];
}

export class DemoModelService implements ModelService {
  name = "demo:fixed";

  async turn(input: TurnInput) {
    const persona = findPersona(input.ownItems);
    if (persona) {
      const otherSide = persona.side === "p" ? "q" : "p";
      // 台本の相手と会話しているときだけ台本を使う
      const partnerSaid = input.transcript.find((l) => l.speaker !== input.role);
      const expectedPartnerLine = persona.script.turns[`${otherSide}1` as const].text;
      const isPartnerScripted =
        !partnerSaid || partnerSaid.text === expectedPartnerLine;
      if (isPartnerScripted) {
        const line = persona.script.turns[`${persona.side}${input.round}` as const];
        const ref = topicRef(input.ownItems, line.cite);
        if (ref) return { messages: [{ text: line.text, cites: [ref] }] };
      }
    }
    const used = new Set<string>();
    // 自分がすでに話した項目は避ける（transcript は本文のみなので、本文の一致で判定）
    for (const line of input.transcript) {
      if (line.speaker !== input.role) continue;
      for (const item of input.ownItems) if (line.text.includes(short(item.text, 18).replace(/…$/, ""))) used.add(item.id);
    }
    const item = bestOwnItem(input.ownItems, input.transcript.filter((l) => l.speaker !== input.role), used);
    const lead = input.transcript.length === 0 ? "" : "わたしの話もすると、";
    return { messages: [{ text: `${lead}${short(item.text, 70)}`, cites: [item.id] }] };
  }

  async cards(input: CardsInput) {
    // 台本は共有された項目の本文で識別する
    for (const script of SCRIPTS) {
      const aIsP = input.a.shared.some((i) => script.p.includes(i.text)) && input.b.shared.some((i) => script.q.includes(i.text));
      const aIsQ = input.a.shared.some((i) => script.q.includes(i.text)) && input.b.shared.some((i) => script.p.includes(i.text));
      if (!aIsP && !aIsQ) continue;
      const pShared = aIsP ? input.a.shared : input.b.shared;
      const qShared = aIsP ? input.b.shared : input.a.shared;
      const refOf = (shared: PromptItem[], texts: string[], pos: number) => shared.find((i) => i.text === texts[pos])?.id;
      const build = (c: Script["forP"], excerptFrom: PromptItem[], excerptTexts: string[]) => {
        const excerpt = refOf(excerptFrom, excerptTexts, c.excerpt);
        const reasons = [
          ...c.reasonsP.map((p) => refOf(pShared, script.p, p)),
          ...c.reasonsQ.map((p) => refOf(qShared, script.q, p)),
        ].filter((x): x is string => !!x);
        return excerpt ? { connection: c.connection, excerpt_ref: excerpt, reason_refs: reasons, opener: c.opener } : null;
      };
      const forP = build(script.forP, qShared, script.q);
      const forQ = build(script.forQ, pShared, script.p);
      if (forP && forQ) {
        return { has_basis: true, for_a: aIsP ? forP : forQ, for_b: aIsP ? forQ : forP };
      }
    }
    return genericCards(input);
  }
}

function genericCards(input: CardsInput) {
  const { a, b } = input;
  if (!a.shared.length || !b.shared.length) return { has_basis: false, for_a: null, for_b: null };
  let best = { ai: a.shared[0], bi: b.shared[0], score: -1 };
  for (const ai of a.shared)
    for (const bi of b.shared) {
      const score = similarity(ai.text, bi.text);
      if (score > best.score) best = { ai, bi, score };
    }
  return {
    has_basis: true,
    for_a: {
      connection: `${b.nickname}さんの「${short(best.bi.text)}」という話は、あなたの「${short(best.ai.text, 20)}」とつながりそうです。`,
      excerpt_ref: best.bi.id,
      reason_refs: [best.ai.id, best.bi.id],
      opener: `「${short(best.bi.text, 22)}」と書かれていたのが気になりました。もう少し聞かせてもらえますか？`,
    },
    for_b: {
      connection: `${a.nickname}さんの「${short(best.ai.text)}」という話は、あなたの「${short(best.bi.text, 20)}」とつながりそうです。`,
      excerpt_ref: best.ai.id,
      reason_refs: [best.ai.id, best.bi.id],
      opener: `「${short(best.ai.text, 22)}」について、いまはどんなふうに考えていますか？`,
    },
  };
}
