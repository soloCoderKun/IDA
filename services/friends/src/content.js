// FBTI content that is likely to be tuned or taken down one by one: scene cards (game mode), titles, tiers.
// zh is the polished master. ja / en are first drafts (初版) — to be refined line by line later.
// Scoring: every option adds weights to the four axes (positive = first pole: E, S, T, J).

export const SCENES = [
  { id: "weekend", dim: "EI",
    text: { zh: "周六上午 10 点，醒来发现：今天没有任何安排。", ja: "土曜の朝10時。目が覚めたら、今日は予定がひとつもない。", en: "Saturday, 10 a.m. You wake up and realise: today, you have zero plans." },
    options: [
      { w: { EI: -2 }, zh: "太好了，今天的我只属于床。", ja: "最高。今日の私はベッドのもの。", en: "Perfect. Today I belong to my bed." },
      { w: { EI: 2 }, zh: "立刻在群里吼一嗓子：有人出来玩吗？", ja: "即グループに投下：「誰か遊べる人〜？」", en: "Straight to the group chat: \"Who's free??\"" },
      { w: { EI: -1, JP: -1 }, zh: "一个人出门 city walk，谁也不约。", ja: "誰も誘わず、ひとりで街ブラ。", en: "Solo city walk. Inviting no one." },
      { w: { EI: 1 }, zh: "约一个最熟的朋友，吃顿饭就回家。", ja: "いちばん仲いい友だちとご飯だけ行って帰る。", en: "One close friend, one meal, then home." },
    ] },
  { id: "leave", dim: "SN",
    text: { zh: "老板突然宣布：明天起带薪放假一周。你第一件事干嘛？", ja: "上司が突然発表：「明日から1週間、有給で休みです」。まず何する？", en: "Your boss suddenly announces: a week of paid leave, starting tomorrow. First thing you do?" },
    options: [
      { w: { SN: 2, TF: 1 }, zh: "先列清单：体检、换季、修手机，一件件办掉。", ja: "まずリスト化：健康診断、衣替え、スマホ修理。一つずつ片づける。", en: "Make a list — check-up, wardrobe swap, phone repair — and tick them off." },
      { w: { SN: -2 }, zh: "开始脑补一场说走就走的旅行，连路上听的歌单都排好了。", ja: "思いつきの旅を妄想スタート。道中のプレイリストまでもう決めた。", en: "Start daydreaming a spontaneous trip. The road-trip playlist is already done." },
      { w: { SN: 1 }, zh: "生活照旧，只是终于能睡到自然醒。", ja: "生活はいつもどおり。ただ、やっと目覚ましなしで寝られる。", en: "Life as usual — except finally sleeping until I wake up naturally." },
      { w: { SN: -1, EI: 1 }, zh: "终于可以开始那个想了很久的小项目，名字都起好了。", ja: "ずっと温めていた小さなプロジェクトをついに始める。名前ももう決めてある。", en: "Finally start that side project I've been dreaming about. It already has a name." },
    ] },
  { id: "outfit", dim: "TF",
    text: { zh: "朋友出门前发来一张自拍：「我穿这件好看吗？」", ja: "出かける前の友だちから自撮りが届く。「この服、どう？」", en: "A friend sends a selfie before heading out: \"Does this look good?\"" },
    options: [
      { w: { TF: -2 }, zh: "「好看！」（先夸了再说）", ja: "「かわいい！」（とりあえず褒める）", en: "\"Love it!\" (compliment first, think later)" },
      { w: { TF: 2 }, zh: "「这件和你那双鞋不太搭，换那件蓝的。」", ja: "「その服、あの靴とはちょっと合わないかも。青いほうにしなよ」", en: "\"That doesn't go with those shoes. Try the blue one.\"" },
      { w: { TF: -1 }, zh: "「你喜欢就好呀～」", ja: "「自分が気に入ってるならいいと思う〜」", en: "\"If you like it, that's what matters~\"" },
      { w: { TF: 1, EI: 1 }, zh: "直接视频过去，现场帮 TA 重新搭一套。", ja: "即ビデオ通話して、その場でコーデし直す。", en: "Video-call them and restyle the whole outfit live." },
    ] },
  { id: "trip", dim: "JP",
    text: { zh: "明早出发旅行，现在是前一晚 11 点。", ja: "明日の朝から旅行。いまは前の晩の23時。", en: "You leave on a trip tomorrow morning. It's 11 p.m. the night before." },
    options: [
      { w: { JP: 2 }, zh: "攻略已经更新到第 5 版，精确到几点吃哪家。", ja: "旅のしおりは第5版。何時にどの店か分単位で決まってる。", en: "Itinerary is on version 5, down to which restaurant at what time." },
      { w: { JP: -2 }, zh: "行李还没收，明早起来再说。", ja: "荷造りはまだ。明日の朝考える。", en: "Haven't packed. Morning me will deal with it." },
      { w: { JP: 1, EI: 1 }, zh: "把攻略发群里，顺手给每人分好任务。", ja: "しおりをグループに送って、ついでに全員の担当も決める。", en: "Post the plan in the group chat and assign everyone a job." },
      { w: { JP: -1 }, zh: "「你们定，我跟着走就行。」", ja: "「みんなに任せる、ついていくだけでいい」", en: "\"You guys decide, I'll just tag along.\"" },
    ] },
  { id: "cancel", dim: "EI",
    text: { zh: "约好的饭局，朋友临时说去不了了。", ja: "約束してたご飯、友だちから急に「行けなくなった」。", en: "Your dinner plans: the friend just cancelled last-minute." },
    options: [
      { w: { EI: -2 }, zh: "（表面）好遗憾～（内心）终于可以回家躺着了。", ja: "（表向き）残念〜（本音）やった、帰って寝られる。", en: "(Out loud) Aww, shame~ (Inside) Yes. Couch time." },
      { w: { EI: 2 }, zh: "立刻约下一个人，今晚这顿必须吃上。", ja: "すぐ別の人を誘う。今夜のご飯は絶対行く。", en: "Text the next person. This dinner is happening tonight." },
      { w: { EI: 1, JP: 1 }, zh: "「没事没事！」然后当场把下次的时间定了。", ja: "「大丈夫！」と言って、その場で次の日程を決める。", en: "\"No worries!\" — and you book the next date on the spot." },
      { w: { EI: -1 }, zh: "一个人去吃，那家店我想试很久了。", ja: "ひとりで行く。前から気になってた店だし。", en: "Go alone. I've wanted to try that place for ages." },
    ] },
  { id: "movie", dim: "SN",
    text: { zh: "看完一部烧脑电影，散场灯亮了。", ja: "難解な映画を見終わって、場内の明かりがついた。", en: "You just watched a mind-bending film. The lights come up." },
    options: [
      { w: { SN: 1, TF: 1 }, zh: "马上搜解析，每个细节都得搞明白。", ja: "すぐ考察を検索。細部まで全部理解したい。", en: "Look up an explainer immediately. Every detail must make sense." },
      { w: { SN: -2 }, zh: "自己脑补出三种结局，还觉得第三种最好。", ja: "自分で結末を3パターン考えて、3つ目がいちばんいいと思う。", en: "Invent three alternative endings. The third is clearly best." },
      { w: { SN: 2 }, zh: "「挺好看的。晚饭吃啥？」", ja: "「面白かったね。で、夜ご飯どうする？」", en: "\"Pretty good. So, dinner?\"" },
      { w: { SN: -1 }, zh: "开始琢磨这片到底在隐喻什么……", ja: "この映画が何のメタファーなのか考え始める……", en: "Start wondering what it's really a metaphor for…" },
    ] },
  { id: "dishes", dim: "TF",
    text: { zh: "合租室友又把碗在水池里泡了一整晚。", ja: "ルームメイトが、また食器をシンクに一晩つけっぱなし。", en: "Your flatmate left their dishes soaking in the sink overnight. Again." },
    options: [
      { w: { TF: 2 }, zh: "直接敲门：「碗今天能洗一下吗？」", ja: "ドアをノック。「食器、今日中に洗ってもらえる？」", en: "Knock on their door: \"Could you wash those today?\"" },
      { w: { TF: -1 }, zh: "在水池上方贴一张画了小猫的提醒便利贴。", ja: "シンクの上に、猫の絵つきのメモを貼る。", en: "Leave a sticky note above the sink. With a little cat drawing." },
      { w: { TF: -2 }, zh: "算了，顺手洗了，和气最重要。", ja: "まあいいか、ついでに洗う。平和がいちばん。", en: "Whatever, I'll just wash them. Peace matters most." },
      { w: { TF: 1 }, zh: "在合租群里发一个「👀」，懂的都懂。", ja: "シェアハウスのグループに「👀」だけ送る。察して。", en: "Drop a single \"👀\" in the flat group chat. They'll know." },
    ] },
  { id: "review", dim: "JP",
    text: { zh: "12 月，年终总结明天就要交。", ja: "12月。年末のふり返りレポート、締め切りは明日。", en: "December. Your end-of-year review is due tomorrow." },
    options: [
      { w: { JP: 2 }, zh: "早就有个文档，一整年都在记。", ja: "1年前からドキュメントにずっとメモしてある。", en: "I've had a doc going all year." },
      { w: { JP: -2 }, zh: "今晚通宵。deadline 是第一生产力。", ja: "今夜は徹夜。締め切りこそ最大の原動力。", en: "All-nighter. Deadlines are my fuel." },
      { w: { JP: 1 }, zh: "先把提纲和格式搭好，内容周末再填。", ja: "まず構成と見出しだけ作って、中身は週末に。", en: "Set up the outline now, fill it in at the weekend." },
      { w: { JP: -1 }, zh: "先刷会儿手机找灵感（然后真的刷了两小时）。", ja: "まずスマホでインスピレーション探し（気づけば2時間）。", en: "Scroll for inspiration first (two hours later…)." },
    ] },
];

// One original title per four-letter code: name | roast | short line for share cards.
export const TITLES = {
  ISTJ: { zh: ["计划表战士", "日程精确到分钟，连发呆都排进了日历。", "按计划进行中"], ja: ["スケジュール職人", "予定は分単位。ぼーっとする時間までカレンダーに入ってる。", "予定どおり進行中"], en: ["Calendar Warrior", "Schedules down to the minute — even daydreaming gets a slot.", "Proceeding as planned"] },
  ISFJ: { zh: ["人形备忘录", "朋友的生日、忌口、口头禅，你记得比他们本人还清楚。", "我记着呢"], ja: ["歩くメモ帳", "友だちの誕生日も苦手な食べ物も口ぐせも、本人より覚えてる。", "ちゃんと覚えてるよ"], en: ["Human Sticky Note", "Remembers your birthday, allergies and catchphrases better than you do.", "I remembered"] },
  INFJ: { zh: ["情绪雷达站", "朋友语气一变，你第一个察觉到不对劲。", "你今天怎么了"], ja: ["感情レーダー", "友だちの声のトーンが変わると、いちばんに気づく。", "今日なんかあった？"], en: ["Mood Radar", "First to notice when a friend's tone is even slightly off.", "You okay today?"] },
  INTJ: { zh: ["嘴硬型松弛感", "嘴上说「都行都行」，心里早就排好了三套方案。", "随便（已有方案）"], ja: ["口だけゆるい人", "「なんでもいいよ」と言いつつ、頭の中にはプランが3つある。", "なんでも（案はある）"], en: ["Fake-Chill Strategist", "Says \"whatever works\" while holding three backup plans.", "Whatever (I have a plan)"] },
  ISTP: { zh: ["边界感大师", "冰箱里的酸奶贴名字，人际关系也贴得清清楚楚。", "贴好标签了"], ja: ["境界線マスター", "冷蔵庫のヨーグルトにも名前。人間関係にもきっちりラベル。", "ラベル貼っといた"], en: ["Boundary Master", "Labels the yogurt in the fridge. And every relationship, too.", "Labelled, thanks"] },
  ISFP: { zh: ["周末宅家守护者", "周末最好的安排，就是没有安排。", "不出门"], ja: ["週末おうち番人", "週末のいちばんの予定は、予定がないこと。", "今日は出ない"], en: ["Weekend Homebody", "The best weekend plan is no plan at all.", "Not going out"] },
  INFP: { zh: ["零点哲学家", "白天是普通打工人，零点之后开始思考人生和宇宙。", "零点开课"], ja: ["深夜0時の哲学者", "昼はふつうの会社員。0時を過ぎると人生と宇宙を考えはじめる。", "0時から開講"], en: ["Midnight Philosopher", "Regular worker by day; after midnight, pondering life and the universe.", "Class starts at midnight"] },
  INTP: { zh: ["收藏夹考古学家", "收藏了 3000 条「以后一定看」，以后从来没来过。", "以后一定看"], ja: ["保存フォルダ考古学者", "「あとで見る」を3000件保存。その「あと」は一度も来ていない。", "あとで絶対見る"], en: ["Bookmark Archaeologist", "3,000 \"watch later\" saves. Later has never arrived.", "Will watch later"] },
  ESTP: { zh: ["旅行特种兵", "一天三万步、打卡八个点，回来需要三天才能恢复。", "出发就是冲锋"], ja: ["弾丸トラベラー", "1日3万歩で8か所制覇。帰ってから回復に3日かかる。", "出発＝突撃"], en: ["Speedrun Traveller", "30,000 steps, eight sights a day — then three days to recover.", "Departure means charge"] },
  ESFP: { zh: ["拍照总导演", "「往左一点，好，再来十张。」朋友圈九宫格全是你的作品。", "再来一张"], ja: ["撮影監督", "「もうちょい左。はい、あと10枚」。友だちの投稿はだいたいあなたの作品。", "もう1枚！"], en: ["Photo Director", "\"Bit to the left — ten more.\" Your friends' feeds are your portfolio.", "One more shot"] },
  ENFP: { zh: ["自来熟体质", "排个队的功夫，就能加上三个新朋友。", "加个好友吧"], ja: ["秒で仲良くなる人", "行列に並んでいるあいだに、友だちが3人増える。", "連絡先交換しよ"], en: ["Instant Bestie", "Makes three new friends while waiting in a queue.", "Let's add each other"] },
  ENTP: { zh: ["场外军师", "自己的事一团乱麻，给别人出主意却头头是道。", "听我分析"], ja: ["場外の軍師", "自分のことはぐちゃぐちゃなのに、人へのアドバイスは完璧。", "まあ聞いて"], en: ["Armchair Strategist", "Own life: chaos. Advice for everyone else: flawless.", "Hear me out"] },
  ESTJ: { zh: ["AA 精算师", "聚餐的账算到小数点后两位，最后还顺手抹了零。", "已发起收款"], ja: ["割り勘の精算士", "飲み会の会計を1円単位まで計算して、最後に端数は切り捨て。", "請求送っといた"], en: ["Bill-Splitting Accountant", "Splits the dinner bill to the cent — then rounds it down for everyone.", "Payment request sent"] },
  ESFJ: { zh: ["搭子总召集人", "饭搭子、展搭子、自习搭子，全靠你一手组局。", "有局找我"], ja: ["集まりの幹事長", "ご飯仲間も展示仲間も勉強仲間も、集めるのはいつもあなた。", "集まるなら声かけて"], en: ["Chief Plan-Maker", "Dinner crew, gallery crew, study crew — you assemble them all.", "Plans? Call me"] },
  ENFJ: { zh: ["情绪价值供应商", "朋友的情绪你都稳稳接住，自己的先放冰箱冷藏。", "你说，我听着"], ja: ["癒やし供給所", "友だちの気持ちはしっかり受け止める。自分のはひとまず冷蔵庫へ。", "話して、聞くから"], en: ["Emotional Support Supplier", "Catches everyone's feelings; stores their own in the fridge for later.", "Talk, I'm listening"] },
  ENTJ: { zh: ["小组作业总指挥", "群里一片安静时，是你说出了那句「我来分工」。", "我来分工"], ja: ["グループ課題の司令塔", "グループが静まり返ったとき、「じゃあ分担決めよう」と言うのはあなた。", "分担決めるね"], en: ["Group Project Commander", "When the group chat goes silent, you're the one who says \"I'll split the tasks.\"", "I'll assign tasks"] },
};
export const titleOf = (lang, type) => TITLES[type]?.[lang] ?? ["", "", ""];

// Filter index tiers (gap between how you see yourself and how friends see you).
export const FILTER_TIERS = [
  { max: 15, zh: ["原相机直出", "你眼中的自己和朋友眼中的你几乎一模一样。不修图、不加滤镜，这年头太稀有了。"], ja: ["無加工カメラ", "自分で思う自分と、友だちから見たあなたはほぼ同じ。加工なし、フィルターなし。いまどき貴重です。"], en: ["Straight off the camera", "How you see yourself and how your friends see you are almost identical. No edits, no filter — rare these days."] },
  { max: 35, zh: ["自然光微调", "有一点点滤镜，大概就是自拍会挑个角度的程度。正常人类范围，请放心。"], ja: ["自然光でちょい補正", "ほんの少しだけフィルター。自撮りで角度を選ぶくらいのもの。ふつうの人間の範囲内です。"], en: ["Natural-light touch-up", "A little filter — about as much as picking your best selfie angle. Perfectly normal human range."] },
  { max: 55, zh: ["美颜开到一半", "差不多一半的你，只有你自己知道。另一半，朋友们看得比你清楚。"], ja: ["美肌モード半分", "あなたの半分は、自分しか知らない。もう半分は、友だちのほうがよく見えている。"], en: ["Beauty mode at 50%", "About half of you is known only to you. The other half, your friends see more clearly than you do."] },
  { max: 75, zh: ["厚涂滤镜", "朋友看你，比镜子看得还清楚——建议多听听他们的。"], ja: ["厚塗りフィルター", "友だちは、鏡よりはっきりあなたを見ている。ちょっと耳を傾けてみては。"], en: ["Heavy filter", "Your friends see you more clearly than your mirror does. Maybe listen to them."] },
  { max: 100, zh: ["平行宇宙", "你和朋友眼中的你，可能来自两个宇宙。要么你藏得太好，要么朋友们该见见真正的你了。"], ja: ["パラレルワールド", "自分と、友だちから見たあなたは別の宇宙の人かも。隠すのがうますぎるのか、友だちに本当のあなたを見せるときなのか。"], en: ["Parallel universe", "You and the you your friends see might be from different universes. Either you hide it well, or it's time they met the real you."] },
];
export const filterTier = (n) => FILTER_TIERS.find((t) => n <= t.max) ?? FILTER_TIERS[FILTER_TIERS.length - 1];

// How well a friend predicted your choices.
export const MATCH_TIERS = [
  { max: 20, zh: ["初次见面", "你们之间还隔着一层「哈哈哈」。多约几次饭，默契会自己长出来。"], ja: ["はじめまして", "ふたりのあいだには、まだ「www」の壁がある。ご飯に行けば、息は合ってくるはず。"], en: ["Just met", "There's still a layer of \"haha\" between you. A few more dinners and it'll grow on its own."] },
  { max: 40, zh: ["点赞之交", "朋友圈互相点赞的交情，线下见面可能还要先寒暄三句。"], ja: ["いいね仲間", "SNSでいいねし合う仲。会ったらまず世間話から。"], en: ["Likes-only friends", "You like each other's posts. In person, there might be some small talk first."] },
  { max: 60, zh: ["半个知己", "你懂 TA 的一半，另一半 TA 可能还没对任何人展示过。"], ja: ["半分わかり合える仲", "相手の半分はわかってる。残り半分は、まだ誰にも見せていないのかも。"], en: ["Half a soulmate", "You get half of them. The other half they may not have shown anyone yet."] },
  { max: 80, zh: ["心照不宣", "一个眼神就知道该谁买单、该谁先开口。"], ja: ["言わなくてもわかる", "目が合えば、誰が払うか、誰が先に話すかわかる。"], en: ["Unspoken understanding", "One look and you both know who's paying and who talks first."] },
  { max: 100, zh: ["灵魂复印件", "你们俩的答案像是抄的。建议互相保管一下对方的秘密。"], ja: ["魂のコピー", "ふたりの答えはカンニングしたみたいにそっくり。お互いの秘密は大事に。"], en: ["Soul photocopy", "Your answers look copied. Please guard each other's secrets."] },
];
export const matchTier = (n) => MATCH_TIERS.find((t) => n <= t.max) ?? MATCH_TIERS[MATCH_TIERS.length - 1];

// Title the friend earns for guessing (shown to the friend only).
export const AGENT_TITLES = [
  { min: 90, zh: "头号知情人", ja: "いちばんの事情通", en: "Chief Insider" },
  { min: 70, zh: "资深 TA 观察员", ja: "ベテラン観察員", en: "Senior Observer" },
  { min: 50, zh: "普通熟人 · 待升级", ja: "ふつうの知り合い・昇格待ち", en: "Regular Acquaintance (upgrade pending)" },
  { min: 30, zh: "塑料滤镜鉴定中", ja: "うわべの関係・鑑定中", en: "Surface-level, under review" },
  { min: 0, zh: "你们可能刚加好友", ja: "たぶん最近つながったばかり", en: "Probably just added each other" },
];
export const agentTitle = (lang, n) => (AGENT_TITLES.find((t) => n >= t.min) ?? AGENT_TITLES[AGENT_TITLES.length - 1])[lang];

// Hidden titles, unlocked at HIDDEN_MIN friends. Checked in order; first match wins.
export const HIDDEN = [
  { id: "unanimous", zh: ["全票当选", "朋友们没商量过，却给出了同一个答案。这就是公认。"], ja: ["満場一致", "相談したわけでもないのに、友だち全員が同じ答え。これが公認です。"], en: ["Unanimous", "Your friends didn't compare notes, yet they all gave the same answer. That's official."] },
  { id: "transparent", zh: ["人间透明", "你是什么样，朋友眼里就是什么样。没有滤镜，罕见物种。"], ja: ["人間スケルトン", "あなたはそのまま、友だちの目にもそのまま。フィルターなしの希少種。"], en: ["Fully transparent", "What you are is exactly what your friends see. No filter. A rare species."] },
  { id: "maxfilter", zh: ["美颜开到最大", "你和朋友眼中的你，像是两个人。建议双方见个面。"], ja: ["美肌モード最大", "自分と、友だちから見たあなたは別人みたい。一度ちゃんと会ってみて。"], en: ["Beauty mode: max", "You and the you your friends see seem like two different people. Maybe arrange a meeting."] },
  { id: "yearend", zh: ["年终限定 · 今年辛苦了", "不管今年是什么称号，你都撑过来了。"], ja: ["年末限定・今年もおつかれさま", "今年の称号が何であれ、あなたはここまで乗り切った。"], en: ["Year-end edition: you made it", "Whatever your title this year, you got through it."] },
];

// Rotating closing lines on the report (picked by profile id).
export const QUOTES = {
  zh: ["你以为你在演自己，朋友早就看穿了剧本。", "镜子只能照出你的脸，朋友能照出你的人设。", "滤镜可以骗过自己，骗不过一起吃过饭的人。", "你说你随和，朋友说：「我们只是习惯了。」", "你最好的年终总结，是朋友替你写的那一份。", "被看穿也挺好的，说明有人在认真看你。", "本报告仅供娱乐，但朋友是真的。"],
  ja: ["自分を演じているつもりでも、友だちは台本を見抜いている。", "鏡に映るのは顔だけ。友だちには、あなたのキャラが映っている。", "フィルターで自分はだませても、一緒にご飯を食べた人はだませない。", "「自分はおおらか」と言うあなたに、友だち「慣れただけだよ」。", "いちばんの年末ふり返りは、友だちが書いてくれたもの。", "見抜かれるのも悪くない。ちゃんと見てくれている人がいるということ。", "このレポートは娯楽です。でも友だちは本物です。"],
  en: ["You think you're playing yourself; your friends have read the script.", "A mirror shows your face. Friends show your persona.", "A filter can fool you, but not the people you've shared meals with.", "You say you're easygoing. Your friends: \"We just got used to it.\"", "Your best year-end review is the one your friends wrote.", "Being seen through isn't bad — it means someone's really looking.", "This report is just for fun. Your friends are real."],
};
