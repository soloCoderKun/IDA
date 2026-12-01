import { SCENES, HIDDEN } from "./content.js";
// Questions, adjectives, type labels and scoring. Pure functions only (unit-tested).
// Four dimensions, 4 items each, 5-point agreement. key: +1 = agreeing points toward the first pole (a).
// "other" is the third-person version friends answer: zh uses "TA", ja/en use the nickname ({n}).

export const DIMS = [
  { id: "EI", a: "E", b: "I" },
  { id: "SN", a: "S", b: "N" },
  { id: "TF", a: "T", b: "F" },
  { id: "JP", a: "J", b: "P" },
];

const Q = [
  { id: 1, dim: "EI", key: 1,
    self: { zh: "在聚会上，我很容易主动和不认识的人聊起来。", ja: "集まりの場では、初対面の人にも自分から気軽に話しかける。", en: "At a party, I easily start conversations with people I don't know." },
    other: { zh: "在聚会上，TA 很容易主动和不认识的人聊起来。", ja: "集まりの場では、{n}さんは初対面の人にも自分から気軽に話しかける。", en: "At a party, {n} easily starts conversations with people they don't know." } },
  { id: 2, dim: "EI", key: -1,
    self: { zh: "忙了一周之后，我更想一个人待着充电，而不是约朋友出去。", ja: "忙しい一週間のあとは、友だちと出かけるより、一人で過ごして充電したい。", en: "After a busy week, I'd rather recharge alone than go out with friends." },
    other: { zh: "忙了一周之后，TA 更想一个人待着充电，而不是约朋友出去。", ja: "忙しい一週間のあと、{n}さんは友だちと出かけるより、一人で過ごして充電したいタイプだ。", en: "After a busy week, {n} would rather recharge alone than go out with friends." } },
  { id: 3, dim: "EI", key: 1,
    self: { zh: "我常常是边说边把想法理清楚的。", ja: "考えは、人に話しながらまとめていくことが多い。", en: "I often figure out what I think by talking it through." },
    other: { zh: "TA 常常是边说边把想法理清楚的。", ja: "{n}さんは、人に話しながら考えをまとめていくことが多い。", en: "{n} often figures out what they think by talking it through." } },
  { id: 4, dim: "EI", key: -1,
    self: { zh: "在群聊或开会时，我通常先听，很少第一个发言。", ja: "グループや会議では、まず聞き役にまわり、最初に発言することは少ない。", en: "In group chats or meetings, I usually listen first and rarely speak up first." },
    other: { zh: "在群聊或开会时，TA 通常先听，很少第一个发言。", ja: "グループや会議では、{n}さんはまず聞き役にまわり、最初に発言することは少ない。", en: "In group chats or meetings, {n} usually listens first and rarely speaks up first." } },
  { id: 5, dim: "SN", key: 1,
    self: { zh: "比起直觉和预感，我更相信亲身经验和具体事实。", ja: "直感やひらめきより、実際の経験や具体的な事実を信じる。", en: "I trust hands-on experience and concrete facts more than hunches." },
    other: { zh: "比起直觉和预感，TA 更相信亲身经验和具体事实。", ja: "{n}さんは、直感やひらめきより、実際の経験や具体的な事実を信じる。", en: "{n} trusts hands-on experience and concrete facts more than hunches." } },
  { id: 6, dim: "SN", key: -1,
    self: { zh: "我经常想象「如果……会怎样」，脑子里总有新点子。", ja: "「もし〜だったら」とよく想像していて、頭の中はいつも新しいアイデアでいっぱいだ。", en: "I often imagine \"what if…\" and always have new ideas." },
    other: { zh: "TA 经常想象「如果……会怎样」，脑子里总有新点子。", ja: "{n}さんは「もし〜だったら」とよく想像していて、いつも新しいアイデアを持っている。", en: "{n} often imagines \"what if…\" and always has new ideas." } },
  { id: 7, dim: "SN", key: 1,
    self: { zh: "做事时，我喜欢用已经被验证过的方法，而不是自己摸索新方法。", ja: "物事を進めるときは、新しいやり方を考えるより、実績のある方法を使いたい。", en: "I prefer proven methods to inventing new ways of doing things." },
    other: { zh: "做事时，TA 喜欢用已经被验证过的方法，而不是自己摸索新方法。", ja: "{n}さんは、新しいやり方を考えるより、実績のある方法を使うタイプだ。", en: "{n} prefers proven methods to inventing new ways of doing things." } },
  { id: 8, dim: "SN", key: -1,
    self: { zh: "聊天时，我常常从眼前的小事聊到更大的意义或未来的可能性。", ja: "雑談をしていても、目の前の話から、その意味や将来の可能性へと話が広がりがちだ。", en: "In conversation, I tend to jump from everyday details to bigger meanings and future possibilities." },
    other: { zh: "聊天时，TA 常常从眼前的小事聊到更大的意义或未来的可能性。", ja: "{n}さんと話していると、目の前の話から、その意味や将来の可能性へと話が広がりがちだ。", en: "In conversation, {n} tends to jump from everyday details to bigger meanings and future possibilities." } },
  { id: 9, dim: "TF", key: 1,
    self: { zh: "做决定时，我更看重逻辑和效率，而不是大家的感受。", ja: "何かを決めるときは、みんなの気持ちより、論理と効率を重視する。", en: "When making decisions, I weigh logic and efficiency over how people feel." },
    other: { zh: "做决定时，TA 更看重逻辑和效率，而不是大家的感受。", ja: "{n}さんは何かを決めるとき、みんなの気持ちより、論理と効率を重視する。", en: "When making decisions, {n} weighs logic and efficiency over how people feel." } },
  { id: 10, dim: "TF", key: -1,
    self: { zh: "朋友向我吐槽时，我会先共情安慰，而不是马上给解决办法。", ja: "友だちが愚痴をこぼしたら、解決策を出すより先に、まず気持ちに寄り添う。", en: "When a friend vents to me, I comfort them first instead of jumping to solutions." },
    other: { zh: "朋友向 TA 吐槽时，TA 会先共情安慰，而不是马上给解决办法。", ja: "友だちが愚痴をこぼすと、{n}さんは解決策より先に、まず気持ちに寄り添う。", en: "When a friend vents, {n} comforts them first instead of jumping to solutions." } },
  { id: 11, dim: "TF", key: 1,
    self: { zh: "发现别人的方案有漏洞时，我会直接指出来。", ja: "人の案に穴を見つけたら、はっきり指摘する。", en: "If I spot a flaw in someone's plan, I point it out directly." },
    other: { zh: "发现别人的方案有漏洞时，TA 会直接指出来。", ja: "{n}さんは、人の案に穴を見つけると、はっきり指摘する。", en: "If {n} spots a flaw in someone's plan, they point it out directly." } },
  { id: 12, dim: "TF", key: -1,
    self: { zh: "我很在意自己说的话会不会让别人不舒服。", ja: "自分の言葉で相手が嫌な気持ちにならないか、とても気にする。", en: "I care a lot about whether what I say might upset someone." },
    other: { zh: "TA 很在意自己说的话会不会让别人不舒服。", ja: "{n}さんは、自分の言葉で相手が嫌な気持ちにならないか、とても気にしている。", en: "{n} cares a lot about whether what they say might upset someone." } },
  { id: 13, dim: "JP", key: 1,
    self: { zh: "出去旅行前，我喜欢把行程安排得清清楚楚。", ja: "旅行の前には、スケジュールをきっちり決めておきたい。", en: "Before a trip, I like to have the itinerary planned out." },
    other: { zh: "出去旅行前，TA 喜欢把行程安排得清清楚楚。", ja: "{n}さんは旅行の前に、スケジュールをきっちり決めておくタイプだ。", en: "Before a trip, {n} likes to have the itinerary planned out." } },
  { id: 14, dim: "JP", key: -1,
    self: { zh: "计划临时有变，我觉得没关系，甚至还挺好玩。", ja: "予定が急に変わっても平気で、むしろ楽しめる。", en: "When plans change at the last minute, I'm fine with it — I even enjoy it." },
    other: { zh: "计划临时有变，TA 觉得没关系，甚至还挺好玩。", ja: "{n}さんは予定が急に変わっても平気で、むしろ楽しんでいる。", en: "When plans change at the last minute, {n} is fine with it — even enjoys it." } },
  { id: 15, dim: "JP", key: 1,
    self: { zh: "有截止日期的事，我通常会提前完成，而不是拖到最后。", ja: "締め切りのあることは、ギリギリではなく早めに終わらせる。", en: "I usually finish things well before the deadline, not at the last minute." },
    other: { zh: "有截止日期的事，TA 通常会提前完成，而不是拖到最后。", ja: "{n}さんは、締め切りのあることをギリギリではなく早めに終わらせる。", en: "{n} usually finishes things well before the deadline, not at the last minute." } },
  { id: 16, dim: "JP", key: -1,
    self: { zh: "我喜欢给自己留有余地，不急着做最终决定。", ja: "選択肢は残しておきたいので、最終決定は急がない。", en: "I like to keep my options open and don't rush to a final decision." },
    other: { zh: "TA 喜欢给自己留有余地，不急着做最终决定。", ja: "{n}さんは選択肢を残しておきたがり、最終決定を急がない。", en: "{n} likes to keep their options open and doesn't rush to a final decision." } },

  // Self-only items (classic self test has 32 items; friends answer the 16 above).
  { id: 17, dim: "EI", key: 1, self: { zh: "认识新朋友让我兴奋，而不是让我觉得累。", ja: "新しい人と知り合うのは、疲れるよりワクワクする。", en: "Meeting new people energizes me rather than tiring me out." } },
  { id: 18, dim: "EI", key: -1, self: { zh: "社交了一整天之后，我需要独处一阵子才能缓过来。", ja: "一日じゅう人と過ごしたあとは、ひとりの時間がないと回復できない。", en: "After a full day of socializing, I need time alone to recover." } },
  { id: 19, dim: "EI", key: 1, self: { zh: "周末要是一直待在家，我会觉得有点闷。", ja: "週末ずっと家にいると、ちょっと退屈になる。", en: "If I stay home all weekend, I start to feel restless." } },
  { id: 20, dim: "EI", key: -1, self: { zh: "比起一大群人热闹，我更喜欢和一两个好朋友深聊。", ja: "大人数でわいわいするより、仲のいい1〜2人とじっくり話したい。", en: "I'd rather have a deep talk with one or two close friends than hang out in a big group." } },
  { id: 21, dim: "SN", key: 1, self: { zh: "我更关注眼前实际发生的事，而不是将来可能会怎样。", ja: "将来どうなるかより、いま実際に起きていることに目が向く。", en: "I focus more on what's actually happening now than on what might happen someday." } },
  { id: 22, dim: "SN", key: -1, self: { zh: "我常常能注意到事物之间隐藏的联系和规律。", ja: "物事のあいだに隠れたつながりやパターンに、よく気づく。", en: "I often notice hidden connections and patterns between things." } },
  { id: 23, dim: "SN", key: 1, self: { zh: "看说明书或教程时，我喜欢一步一步照着做。", ja: "説明書やチュートリアルは、一つずつ順番どおりに進めたい。", en: "With instructions or tutorials, I like to follow them step by step." } },
  { id: 24, dim: "SN", key: -1, self: { zh: "新奇、抽象的想法很容易吸引我，哪怕暂时用不上。", ja: "すぐに役立たなくても、新しくて抽象的なアイデアに惹かれる。", en: "Novel, abstract ideas grab me, even when they have no immediate use." } },
  { id: 25, dim: "TF", key: 1, self: { zh: "我觉得把事情说清楚，比照顾对方的情绪更重要。", ja: "相手の気持ちに配慮するより、物事をはっきり伝えるほうが大事だと思う。", en: "I think being clear matters more than protecting someone's feelings." } },
  { id: 26, dim: "TF", key: -1, self: { zh: "做决定之前，我会先想想这个决定会让谁难过。", ja: "何かを決める前に、それで誰が悲しむかをまず考える。", en: "Before deciding, I think about who might be hurt by the decision." } },
  { id: 27, dim: "TF", key: 1, self: { zh: "评价一个方案时，我先看它合不合理、有没有漏洞。", ja: "案を評価するときは、まず筋が通っているか、穴がないかを見る。", en: "When judging a plan, I first check whether it's logical and airtight." } },
  { id: 28, dim: "TF", key: -1, self: { zh: "别人的夸奖或批评，会在我心里停留很久。", ja: "人からの褒め言葉や批判が、長いあいだ心に残る。", en: "Praise or criticism from others stays with me for a long time." } },
  { id: 29, dim: "JP", key: 1, self: { zh: "我喜欢把待办事项列出来，做完一项划掉一项。", ja: "やることはリストにして、終わったものから消していきたい。", en: "I like to list my to-dos and cross them off one by one." } },
  { id: 30, dim: "JP", key: -1, self: { zh: "我更享受「走一步看一步」带来的惊喜。", ja: "「その場の流れで」決めるときのワクワク感が好き。", en: "I enjoy the surprises that come from taking things as they come." } },
  { id: 31, dim: "JP", key: 1, self: { zh: "事情没定下来的时候，我会有点不安，想尽快拍板。", ja: "物事が決まっていないと落ち着かず、早く決めてしまいたい。", en: "When things are undecided, I feel uneasy and want to settle them quickly." } },
  { id: 32, dim: "JP", key: -1, self: { zh: "我经常同时开好几件事，然后看心情推进。", ja: "いくつものことを同時に始めて、気分で進めることが多い。", en: "I often start several things at once and push them forward as the mood takes me." } },
];

// Presentation order interleaves the dimensions.
const OTHER_ORDER = [1, 5, 9, 13, 2, 6, 10, 14, 3, 7, 11, 15, 4, 8, 12, 16];
const SELF_ORDER = [1, 5, 9, 13, 17, 21, 25, 29, 2, 6, 10, 14, 18, 22, 26, 30, 3, 7, 11, 15, 19, 23, 27, 31, 4, 8, 12, 16, 20, 24, 28, 32];
const byId = (id) => Q.find((q) => q.id === id);
export const SELF_QUESTIONS = SELF_ORDER.map(byId); // classic self test: 32 items
export const OTHER_QUESTIONS = OTHER_ORDER.map(byId); // friends: the 16 items that have a third-person version
export const QUESTIONS = OTHER_QUESTIONS;

// Answers are a slider value 0–100 (0 = strongly disagree, 100 = strongly agree). Labels for the live readout:
export const SCALE = {
  zh: ["很不同意", "不太同意", "说不准", "比较同意", "很同意"],
  ja: ["そう思わない", "あまりそう思わない", "どちらともいえない", "ややそう思う", "そう思う"],
  en: ["Strongly disagree", "Disagree", "Not sure", "Agree", "Strongly agree"],
};

// Positive / neutral words only (no free text, so nobody gets hurt). Each leans to one pole.
export const ADJECTIVES = [
  { id: "cheerful", pole: "E", zh: "开朗", ja: "明るい", en: "Cheerful" },
  { id: "talkative", pole: "E", zh: "健谈", ja: "話し上手", en: "Chatty" },
  { id: "energizing", pole: "E", zh: "有感染力", ja: "まわりを元気にする", en: "Energizing" },
  { id: "calm", pole: "I", zh: "沉稳", ja: "落ち着いている", en: "Calm" },
  { id: "listener", pole: "I", zh: "善于倾听", ja: "聞き上手", en: "Good listener" },
  { id: "independent", pole: "I", zh: "独立", ja: "自立している", en: "Independent" },
  { id: "practical", pole: "S", zh: "务实", ja: "現実的", en: "Practical" },
  { id: "attentive", pole: "S", zh: "细心", ja: "細やか", en: "Detail-minded" },
  { id: "grounded", pole: "S", zh: "脚踏实地", ja: "地に足がついている", en: "Grounded" },
  { id: "imaginative", pole: "N", zh: "有想象力", ja: "想像力豊か", en: "Imaginative" },
  { id: "curious", pole: "N", zh: "好奇心强", ja: "好奇心旺盛", en: "Curious" },
  { id: "creative", pole: "N", zh: "有创意", ja: "クリエイティブ", en: "Creative" },
  { id: "rational", pole: "T", zh: "理性", ja: "論理的", en: "Logical" },
  { id: "decisive", pole: "T", zh: "果断", ja: "決断力がある", en: "Decisive" },
  { id: "frank", pole: "T", zh: "直率", ja: "率直", en: "Straightforward" },
  { id: "warm", pole: "F", zh: "温暖", ja: "あたたかい", en: "Warm" },
  { id: "considerate", pole: "F", zh: "体贴", ja: "思いやりがある", en: "Considerate" },
  { id: "sincere", pole: "F", zh: "真诚", ja: "誠実", en: "Sincere" },
  { id: "reliable", pole: "J", zh: "靠谱", ja: "頼りになる", en: "Reliable" },
  { id: "organized", pole: "J", zh: "有条理", ja: "きちんとしている", en: "Organized" },
  { id: "disciplined", pole: "J", zh: "自律", ja: "ストイック", en: "Disciplined" },
  { id: "easygoing", pole: "P", zh: "随性", ja: "おおらか", en: "Easygoing" },
  { id: "flexible", pole: "P", zh: "灵活", ja: "柔軟", en: "Flexible" },
  { id: "adventurous", pole: "P", zh: "爱冒险", ja: "冒険好き", en: "Adventurous" },
];
export const ADJ_IDS = ADJECTIVES.map((a) => a.id);
export const PICK = 3;

// Our own short nicknames for the 16 four-letter types (not taken from any other test).
export const TYPE_NAMES = {
  ISTJ: { zh: "稳稳的靠山", ja: "頼れる大黒柱", en: "The Steady Anchor" },
  ISFJ: { zh: "贴心管家", ja: "気配りの達人", en: "The Quiet Caretaker" },
  INFJ: { zh: "安静的理想家", ja: "静かな理想家", en: "The Quiet Idealist" },
  INTJ: { zh: "长线布局者", ja: "長期プランナー", en: "The Long-Game Planner" },
  ISTP: { zh: "冷静实干家", ja: "クールな職人", en: "The Cool Fixer" },
  ISFP: { zh: "自在的感受者", ja: "自由な感性派", en: "The Free Spirit" },
  INFP: { zh: "温柔的梦想家", ja: "やさしい夢想家", en: "The Gentle Dreamer" },
  INTP: { zh: "脑洞研究员", ja: "ひらめき研究者", en: "The Curious Tinkerer" },
  ESTP: { zh: "行动派玩家", ja: "即行動派", en: "The Doer" },
  ESFP: { zh: "快乐制造机", ja: "ムードメーカー", en: "The Mood Maker" },
  ENFP: { zh: "热情探索家", ja: "好奇心のかたまり", en: "The Spark" },
  ENTP: { zh: "点子发电机", ja: "アイデア製造機", en: "The Idea Machine" },
  ESTJ: { zh: "高效组织者", ja: "頼れるまとめ役", en: "The Organizer" },
  ESFJ: { zh: "气氛照顾者", ja: "みんなの世話役", en: "The Warm Host" },
  ENFJ: { zh: "暖心带头人", ja: "心をつなぐリーダー", en: "The Warm Leader" },
  ENTJ: { zh: "果断领航员", ja: "決断のリーダー", en: "The Bold Navigator" },
};

/** answers: { [questionId]: 0..100 } → { EI: 0..100, ... } (percent toward the first pole). Uses whichever items were answered. */
export function score(answers) {
  const out = {};
  for (const d of DIMS) {
    const vals = Q.filter((q) => q.dim === d.id && answers[q.id] != null).map((q) => (q.key > 0 ? answers[q.id] : 100 - answers[q.id]));
    out[d.id] = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 50;
  }
  return out;
}

/** Percent map → 4-letter type. Exactly 50 goes to the first pole. */
export function typeOf(pct) {
  return DIMS.map((d) => (pct[d.id] >= 50 ? d.a : d.b)).join("");
}

export const round5 = (x) => Math.round(x / 5) * 5;

/** Average a list of percent maps (one decimal kept for the type decision, rounded for display). */
export function average(list) {
  const out = {};
  for (const d of DIMS) out[d.id] = list.length ? list.reduce((s, p) => s + p[d.id], 0) / list.length : 50;
  return out;
}

/** Validate a submitted form. Returns { ok, answers, adjectives } or { ok:false, error }. */
export function parseAnswers(get, getAll, questions = OTHER_QUESTIONS) {
  const answers = {};
  for (const q of questions) {
    const raw = get(`q${q.id}`);
    const v = raw == null || raw === "" ? NaN : Number(raw);
    if (!(Number.isInteger(v) && v >= 0 && v <= 100)) return { ok: false, error: "incomplete" };
    answers[q.id] = v;
  }
  const adjectives = [...new Set(getAll("adj").map(String))].filter((a) => ADJ_IDS.includes(a));
  if (adjectives.length !== PICK) return { ok: false, error: "adjectives" };
  return { ok: true, answers, adjectives };
}

/**
 * Compare self vs friends. ratings: [{ pct, adjectives }]. Returns everything the result page shows.
 * Only aggregates leave this function.
 */
export function compare(self, ratings) {
  const friendsPct = average(ratings.map((r) => r.pct));
  const friendType = typeOf(friendsPct);
  const dims = DIMS.map((d) => {
    const s = self.pct[d.id];
    const f = round5(friendsPct[d.id]); // rounded so one new answer can't be back-calculated exactly
    const diff = f - s; // + = friends see more of pole a
    return { id: d.id, a: d.a, b: d.b, self: s, friends: f, diff, toward: diff >= 0 ? d.a : d.b, size: Math.abs(diff) };
  });
  // The headline: same type, or the biggest gap among the letters that flipped.
  let headline = { kind: "same" };
  if (friendType !== self.type) {
    const flipped = dims.filter((d, i) => friendType[i] !== self.type[i]).sort((x, y) => y.size - x.size)[0];
    headline = { kind: "flip", pole: friendType[DIMS.findIndex((d) => d.id === flipped.id)], size: flipped.size };
  }
  const counts = {};
  for (const r of ratings) for (const a of r.adjectives) counts[a] = (counts[a] || 0) + 1;
  const ranked = ADJ_IDS.filter((a) => counts[a]).sort((x, y) => counts[y] - counts[x] || ADJ_IDS.indexOf(x) - ADJ_IDS.indexOf(y));
  const threshold = ratings.length >= 5 ? 2 : 1;
  const seen = ranked.filter((a) => counts[a] >= threshold);
  const mine = self.adjectives || [];
  return {
    n: ratings.length,
    filter: round5(filterIndex(self.pct, friendsPct)),
    raterTypes: ratings.map((r) => typeOf(r.pct)),
    friendType,
    friendsPct,
    dims,
    headline,
    topAdjectives: ranked.slice(0, 3).map((id) => ({ id, count: counts[id] })),
    open: mine.filter((a) => seen.includes(a)), // you and friends both see it
    blind: seen.filter((a) => !mine.includes(a)).slice(0, 4), // friends see it, you didn't pick it
    hidden: mine.filter((a) => !counts[a]), // you picked it, no friend did
  };
}

// ---------- Game mode (scene cards) ----------

/** choices: array of option indexes, one per scene → percent map (same shape as score()). */
export function gameScore(choices) {
  const sum = { EI: 0, SN: 0, TF: 0, JP: 0 };
  const firstMain = {}; // the answer's sign on the first card where the axis is the main one
  const max = { EI: 0, SN: 0, TF: 0, JP: 0 };
  SCENES.forEach((s, i) => {
    const w = s.options[choices[i]]?.w || {};
    for (const k of Object.keys(w)) sum[k] += w[k];
    if (w[s.dim] && firstMain[s.dim] == null) firstMain[s.dim] = Math.sign(w[s.dim]);
    for (const k of Object.keys(max)) max[k] += Math.max(...s.options.map((o) => Math.abs(o.w[k] || 0)));
  });
  const out = {};
  for (const d of DIMS) {
    let pct = 50 + (sum[d.id] / (max[d.id] || 1)) * 50;
    // Exact tie (possible: +2 −2 +1 −1): decide by the first card where this axis is the main one.
    if (sum[d.id] === 0 && firstMain[d.id]) pct = firstMain[d.id] > 0 ? 52 : 48;
    out[d.id] = Math.max(0, Math.min(100, Math.round(pct)));
  }
  return out;
}

/** Validate submitted scene choices: c0..cN, each a valid option index. */
export function parseChoices(get) {
  const choices = [];
  for (let i = 0; i < SCENES.length; i++) {
    const v = Number.parseInt(get(`c${i}`), 10);
    if (!(v >= 0 && v < SCENES[i].options.length)) return { ok: false, error: "incomplete" };
    choices.push(v);
  }
  return { ok: true, choices };
}

/** Classic mode: how close a friend's view is to the owner's self-rating, 0–100 (mean gap × 1.5 off 100). */
export function classicMatch(selfPct, friendPct) {
  const gap = DIMS.reduce((s, d) => s + Math.abs(selfPct[d.id] - friendPct[d.id]), 0) / DIMS.length;
  return Math.max(0, Math.min(100, Math.round(100 - gap * 1.5)));
}

/** Share of scenes where the friend guessed the owner's choice, 0–100. */
export const matchRate = (own, guess) => Math.round((own.filter((c, i) => c === guess[i]).length / own.length) * 100);

/** Self-filter thickness 0–100: how far your self-view sits from your friends' average view. */
export function filterIndex(selfPct, friendsPct) {
  const sq = DIMS.reduce((s, d) => s + (selfPct[d.id] - friendsPct[d.id]) ** 2, 0) / DIMS.length;
  return Math.min(100, Math.round(Math.sqrt(sq) * 1.3));
}

/** Hidden title for ≥ HIDDEN_MIN friends, or null. */
export function hiddenTitle({ n, min, filter, raterTypes, now = new Date() }) {
  if (n < min) return null;
  const pick = (id) => HIDDEN.find((h) => h.id === id);
  if (raterTypes.length >= min && raterTypes.every((t) => t === raterTypes[0])) return pick("unanimous");
  if (filter <= 5) return pick("transparent");
  if (filter >= 85) return pick("maxfilter");
  const md = now.toISOString().slice(5, 10);
  if (md >= "12-24" && md <= "12-31") return pick("yearend");
  return null;
}

/** Combined view: self-rating and others' rating weighted equally. */
export function combine(selfPct, otherPct) {
  const pct = {};
  for (const d of DIMS) pct[d.id] = Math.round((selfPct[d.id] + otherPct[d.id]) / 2);
  return { pct, type: typeOf(pct) };
}
