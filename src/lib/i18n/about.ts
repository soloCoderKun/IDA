// /about（IDA の紹介体験）の文言。ja / en / zh。
// アプリ全体の i18n（ja.ts）とは別に、ログイン前の紹介ページだけ先に 3 言語に対応している。
// ここは IDA という製品のメッセージに限る（会社の理念は親会社サイト側に置く）。

export const aboutLocales = ["ja", "en", "zh"] as const;
export type AboutLocale = (typeof aboutLocales)[number];

const ja = {
  htmlLang: "ja",
  langName: "日本語",
  meta: {
    title: "IDA（あいだ）について",
    description: "話したいことから、ひとりだけ紹介する。AI は話しはじめる手前まで。最初のひとことは、あなたから。",
  },
  opening: { skip: "スキップ", tagline: "人と人の、あいだに。" },
  story: {
    label: "STORY",
    lines: [
      "誰にでも、話したいことがある。",
      "どこかに、それを聞きたい理由を持つ人がいる。",
      "AI はその理由に気づいて、そっと身を引く。",
      "最初のひとことは、あなたから。",
    ],
    scrollHint: "スクロール",
  },
  how: {
    label: "HOW IT WORKS",
    title: "IDA のながれ",
    lead: "実際の画面の部品で、ひとつずつ。",
    next: "つぎへ",
    back: "もどる",
    restart: "はじめから",
    steps: [
      { title: "話したいことを書く", body: "最近迷っていること、話せる経験、聞いてみたいことを二、三行。" },
      { title: "AI が、ひとりだけ探す", body: "AI どうしが短い「下見の会話」をします。この会話は相手にも、あなたにも公開しません。" },
      { title: "カードが届く", body: "相手のことば（本人が承認した原文）、ふたりのつながり、あなたのための最初の問い。点数や相性％はありません。" },
      { title: "ふたりが「話してみたい」", body: "両方が選んだときだけ、会話がひらきます。見送っても相手には伝わりません。" },
      { title: "最初のひとことは、本人が", body: "AI の問いは参考まで。書いて送るのは、いつもあなたです。" },
    ],
    write: {
      label: "いま話したいこと",
      text: "東京を離れるか、迷っています。地方に住んだことがある人の話を聞いてみたい。",
      approve: "この内容で承認する",
    },
    search: {
      status: "ひとりだけ、探しています",
      private: "下見の会話（非公開）",
      a: "東京を離れるか迷っている、という話題があります。",
      b: "それなら、一度離れてまた戻った経験が役に立ちそうです。",
    },
    card: {
      eyebrow: "ひとりだけ、ご紹介します",
      name: "蓮さんのことば",
      tagIntent: "恋愛として",
      tagFiction: "デモ用の架空の人物",
      quote: "3年前に東京から福岡へ移って、去年また東京に戻ってきました。",
      connLabel: "ふたりのつながり",
      conn: "あなたがいま迷っている「東京を離れること」を、蓮さんは一度経験して、また戻ってきています。",
      openerLabel: "あなたからの最初の問いに",
      opener: "離れてみて初めて気づいた、東京の好きなところって何でしたか？",
      aiNote: "AIが提案した会話のきっかけ",
      yes: "話してみたい",
    },
    mutual: {
      you: "あなた",
      them: "蓮さん",
      chose: "話してみたい",
      waiting: "まだ選んでいません",
      private: "相手が選ぶまで、あなたの選択は伝わりません。",
      open: "会話がひらきました",
    },
    room: {
      title: "蓮さんとの会話",
      hint: "AI の問い：離れてみて初めて気づいた、東京の好きなところって何でしたか？",
      draft: "はじめまして、葵です。離れてみて初めて気づいた東京の好きなところ、ぜひ聞いてみたいです。",
      send: "送る",
      sent: "あなたが書いて、あなたが送りました。",
    },
  },
  principles: {
    label: "PRINCIPLES",
    title: "人を近づけて、そっと手をはなす AI。",
    items: [
      { title: "最初のひとことは、人が。", body: "AI が見つけるのは、話すきっかけまで。最初のメッセージは、いつも本人が書いて送ります。" },
      { title: "つながる前に、同意を。", body: "ふたりが「はい」と言うまで、何も明かされません。「いいえ」は誰にも知らされません。" },
      { title: "会話記録ではなく、意図を。", body: "共有するのは、あなたが承認した数行の文章だけ。AI との会話は渡しません。" },
      { title: "画面の時間ではなく、出会いを。", body: "はかるのは、始まった会話と出会えた人の数。画面を眺めていた時間ではありません。" },
    ],
  },
  cta: {
    title: "架空のメンバーで、試してみる。",
    body: "登録なしで、デモ用の人物としてひととおり体験できます。",
    demo: "デモを体験する",
    join: "招待コードで参加する",
    note: "招待制・18歳以上の方のみ",
  },
};

export type AboutMessages = typeof ja;

const en: AboutMessages = {
  htmlLang: "en",
  langName: "English",
  meta: {
    title: "About IDA",
    description: "One introduction, starting from what you want to talk about. AI helps up to the first word — the first word is yours.",
  },
  opening: { skip: "Skip", tagline: "In the space between people." },
  story: {
    label: "STORY",
    lines: [
      "Everyone carries something they want to talk about.",
      "Somewhere, someone has a reason to listen.",
      "AI notices the reason — then steps aside.",
      "The first word is yours.",
    ],
    scrollHint: "Scroll",
  },
  how: {
    label: "HOW IT WORKS",
    title: "How IDA works",
    lead: "Step by step, with the real interface.",
    next: "Next",
    back: "Back",
    restart: "Start over",
    steps: [
      { title: "Write what's on your mind", body: "Two or three lines: something you're weighing, something you've lived through, something you'd like to ask." },
      { title: "AI looks for one person", body: "Two AIs hold a short private “preview conversation”. Neither of you ever sees it." },
      { title: "A card arrives", body: "Their words (approved by them), what connects you, and a first question for you. No scores, no match percentages." },
      { title: "Both say “I'd like to talk”", body: "A room opens only when you both choose it. Passing is never shown to the other person." },
      { title: "The first word is human", body: "AI's question is only a suggestion. You write it, and you send it." },
    ],
    write: {
      label: "What I want to talk about",
      text: "I'm torn about leaving Tokyo. I'd love to hear from someone who has lived outside the city.",
      approve: "Approve these words",
    },
    search: {
      status: "Looking for one person",
      private: "Preview conversation (private)",
      a: "One person is torn about leaving Tokyo.",
      b: "Someone who left and came back might have a reason to listen.",
    },
    card: {
      eyebrow: "One introduction",
      name: "Ren's words",
      tagIntent: "Dating",
      tagFiction: "Fictional demo person",
      quote: "I moved from Tokyo to Fukuoka three years ago, and came back last year.",
      connLabel: "What connects you",
      conn: "Ren has already done what you're weighing — leaving Tokyo — and came back.",
      openerLabel: "A first question from you",
      opener: "What did you only realise you loved about Tokyo once you'd left?",
      aiNote: "Conversation starter suggested by AI",
      yes: "I'd like to talk",
    },
    mutual: {
      you: "You",
      them: "Ren",
      chose: "I'd like to talk",
      waiting: "Hasn't chosen yet",
      private: "Your choice stays private until they choose too.",
      open: "Your room is open",
    },
    room: {
      title: "Conversation with Ren",
      hint: "AI's question: What did you only realise you loved about Tokyo once you'd left?",
      draft: "Hi, I'm Aoi. I'd love to hear what you only noticed you loved about Tokyo after you left.",
      send: "Send",
      sent: "You wrote it. You sent it.",
    },
  },
  principles: {
    label: "PRINCIPLES",
    title: "AI that brings us closer, then lets go.",
    items: [
      { title: "The first word stays human.", body: "AI may find the reason to talk. The first message is always written and sent by a person." },
      { title: "Consent before connection.", body: "Nothing is revealed until both people say yes. A no is private and never announced." },
      { title: "Intents, not transcripts.", body: "You share a few approved sentences — never your conversations with your AI." },
      { title: "Meetings, not minutes.", body: "We measure conversations started and people met — not time spent staring at a screen." },
    ],
  },
  cta: {
    title: "Try it with fictional members.",
    body: "No sign-up needed — walk through IDA as a demo person. (The app itself is in Japanese for now.)",
    demo: "Try the demo",
    join: "Join with an invite code",
    note: "Invite-only · 18+",
  },
};

const zh: AboutMessages = {
  htmlLang: "zh-Hans",
  langName: "中文",
  meta: {
    title: "关于 IDA（あいだ）",
    description: "从你想聊的事出发，只介绍一个人。AI 只帮到开口之前，第一句话由你来说。",
  },
  opening: { skip: "跳过", tagline: "在人与人之间。" },
  story: {
    label: "STORY",
    lines: ["每个人心里，都有想聊的事。", "某个地方，有人恰好有理由倾听。", "AI 发现这个理由——然后退到一旁。", "第一句话，由你来说。"],
    scrollHint: "向下滚动",
  },
  how: {
    label: "HOW IT WORKS",
    title: "IDA 怎么用",
    lead: "用真实的界面部件，一步一步看。",
    next: "下一步",
    back: "上一步",
    restart: "重新开始",
    steps: [
      { title: "写下想聊的事", body: "两三行就好：最近在犹豫的事、能分享的经历、想问别人的问题。" },
      { title: "AI 只找一个人", body: "两个 AI 先做一段简短的「预聊」。这段对话不会给对方看，也不会给你看。" },
      { title: "收到一张卡片", body: "对方的原话（本人确认过）、你们之间的联系、一个给你的开场问题。没有分数，也没有匹配度百分比。" },
      { title: "双方都选「想聊聊」", body: "只有两个人都选了，聊天室才会打开。你选择跳过，对方也不会知道。" },
      { title: "第一句话，由本人说", body: "AI 的问题只是参考。写下并发送的，永远是你。" },
    ],
    write: {
      label: "现在想聊的事",
      text: "我在犹豫要不要离开东京，想听听在别的城市生活过的人怎么说。",
      approve: "确认这段话",
    },
    search: {
      status: "正在找一个人",
      private: "预聊（不公开）",
      a: "有人在犹豫要不要离开东京。",
      b: "离开过又回来的人，也许正有理由倾听。",
    },
    card: {
      eyebrow: "只为你介绍一位",
      name: "莲的话",
      tagIntent: "恋爱",
      tagFiction: "演示用的虚构人物",
      quote: "三年前从东京搬到福冈，去年又回到了东京。",
      connLabel: "你们之间的联系",
      conn: "你正在犹豫的「离开东京」，莲经历过一次，后来又回来了。",
      openerLabel: "你的第一个问题",
      opener: "离开之后才发现的、东京让你喜欢的地方是什么？",
      aiNote: "AI 建议的开场问题",
      yes: "想聊聊",
    },
    mutual: {
      you: "你",
      them: "莲",
      chose: "想聊聊",
      waiting: "还没有选择",
      private: "在对方也选择之前，你的选择不会被告知。",
      open: "聊天室打开了",
    },
    room: {
      title: "和莲的对话",
      hint: "AI 的问题：离开之后才发现的、东京让你喜欢的地方是什么？",
      draft: "你好，我是葵。很想听听你离开之后才发现的、东京让你喜欢的地方。",
      send: "发送",
      sent: "由你写下，由你发送。",
    },
  },
  principles: {
    label: "PRINCIPLES",
    title: "AI 让我们靠近，然后放手。",
    items: [
      { title: "第一句话，属于人。", body: "AI 也许能找到聊天的理由，但第一条消息永远由本人写下并发送。" },
      { title: "先同意，再连接。", body: "在双方都说「好」之前，什么都不会公开。「不」是私密的，永远不会被告知。" },
      { title: "分享意图，而非记录。", body: "你只分享几句自己确认过的话，绝不分享你和 AI 的对话。" },
      { title: "衡量相遇，而非时长。", body: "我们看的是开始了多少对话、见到了多少人，而不是盯着屏幕的时间。" },
    ],
  },
  cta: {
    title: "用虚构成员，先试一试。",
    body: "不用注册，以演示人物的身份完整体验一遍。（应用本身目前是日语界面。）",
    demo: "体验演示",
    join: "用邀请码加入",
    note: "邀请制 · 仅限 18 岁以上",
  },
};

export const aboutMessages: Record<AboutLocale, AboutMessages> = { ja, en, zh };

/** ?lang= → Accept-Language → ja の順で決める */
export function pickAboutLocale(param: string | undefined, acceptLanguage: string | null): AboutLocale {
  if (param && (aboutLocales as readonly string[]).includes(param)) return param as AboutLocale;
  for (const part of (acceptLanguage ?? "").split(",")) {
    const tag = part.split(";")[0].trim().toLowerCase();
    if (tag.startsWith("ja")) return "ja";
    if (tag.startsWith("zh")) return "zh";
    if (tag.startsWith("en")) return "en";
  }
  return "ja";
}
