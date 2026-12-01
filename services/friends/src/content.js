// FBTI content that is likely to be tuned or taken down one by one: scene cards (game mode), titles, tiers.
// zh is the polished master. ja / en are first drafts (初版) — to be refined line by line later.
// Scoring: every option adds weights to the four axes (positive = first pole: E, S, T, J).

// v2: each card crosses two axes, so the 4 options are the 4 quadrants (primary ±2, secondary ±1).
export const SCENES = [
  { id: "weekend", dim: "EI", dim2: "SN",
    text: { zh: "周六上午 10 点，醒来发现：今天没有任何安排。", ja: "土曜の朝10時。目が覚めたら、今日は予定がひとつもない。", en: "Saturday, 10 a.m. You wake up and realise: today, you have zero plans." },
    options: [
      { w: { EI: -2, SN: 1 }, zh: "窝在家，把熟悉的小事做一遍：洗衣服、做顿饭、刷完那部剧。", ja: "家でいつものことを一通り：洗濯、料理、あのドラマの続き。", en: "Stay in and do the familiar things: laundry, cook, finish that show." },
      { w: { EI: -2, SN: -1 }, zh: "一个人出门 city walk，专挑没走过的小巷。", ja: "ひとりで街ブラ。歩いたことのない路地ばかり選ぶ。", en: "Solo city walk, only through streets I've never taken." },
      { w: { EI: 2, SN: 1 }, zh: "约最熟的那个朋友，去常去的那家店吃饭。", ja: "いちばん仲のいい友だちと、いつもの店でご飯。", en: "Grab my closest friend and go to our usual place." },
      { w: { EI: 2, SN: -1 }, zh: "在群里吼一嗓子：「谁要去试那家新开的店？」", ja: "グループに投下：「新しくできたあの店、誰か行かない？」", en: "Shout in the group chat: \"Who wants to try that new place?\"" },
    ] },
  { id: "money", dim: "SN", dim2: "JP",
    text: { zh: "朋友突然问：「要是你突然有了五百万，第一件事干嘛？」", ja: "友だちに突然聞かれる。「もし急に1億円が手に入ったら、まず何する？」", en: "A friend asks out of nowhere: \"If you suddenly had a million, what's the first thing you'd do?\"" },
    options: [
      { w: { SN: 2, JP: 1 }, zh: "先算清楚：给家里留一份，应急留一份，剩下的存起来。", ja: "まずきっちり計算：家族の分、もしもの分、残りは貯金。", en: "Do the maths: some for family, some for emergencies, save the rest." },
      { w: { SN: 2, JP: -1 }, zh: "生活照旧，只是点外卖再也不看价格了。", ja: "生活は変えない。ただデリバリーで値段を見なくなる。", en: "Life stays the same — I just stop checking delivery prices." },
      { w: { SN: -2, JP: 1 }, zh: "开始筹划一家梦想小店：店名、装修、开业日期全想好了。", ja: "夢のお店を計画：店名、内装、オープン日までもう決めた。", en: "Start planning my dream shop: name, interior, opening date — all set." },
      { w: { SN: -2, JP: -1 }, zh: "先请个长假出去走走。去哪儿？到了机场再决定。", ja: "まず長い休みを取って旅へ。行き先？空港で決める。", en: "Take a long break and travel. Where? I'll decide at the airport." },
    ] },
  { id: "outfit", dim: "TF", dim2: "EI",
    text: { zh: "朋友出门前发来一张照片：「我穿这件好看吗？」", ja: "出かける前の友だちから写真が届く。「この服、どう？」", en: "A friend sends a photo before heading out: \"Does this look good?\"" },
    options: [
      { w: { TF: -2, EI: -1 }, zh: "「好看！」先夸了再说。", ja: "「いいじゃん！」とりあえず褒める。", en: "\"Love it!\" Compliment first, think later." },
      { w: { TF: -2, EI: 1 }, zh: "直接打视频过去：「转一圈我看看！」边夸边帮 TA 挑配饰。", ja: "すぐビデオ通話：「一周回って見せて！」褒めながら小物も一緒に選ぶ。", en: "Video-call right away: \"Spin around!\" — cheering while picking accessories together." },
      { w: { TF: 2, EI: -1 }, zh: "认真看了看：「这件和你那双鞋不太搭，换那件蓝的。」", ja: "じっくり見て：「その服、あの靴とはちょっと合わないかも。青いほうにしなよ」", en: "Take a proper look: \"That doesn't go with those shoes. Try the blue one.\"" },
      { w: { TF: 2, EI: 1 }, zh: "视频过去现场指挥：「换！上次那件白的拿出来！」", ja: "ビデオ通話でその場で指示：「着替えて！この前の白いの出して！」", en: "Video-call and direct live: \"Change! Get the white one from last time!\"" },
    ] },
  { id: "trip", dim: "JP", dim2: "EI",
    text: { zh: "明早出发旅行，现在是前一晚 11 点。", ja: "明日の朝から旅行。いまは前の晩の23時。", en: "You leave on a trip tomorrow morning. It's 11 p.m. the night before." },
    options: [
      { w: { JP: 2, EI: -1 }, zh: "攻略更新到第 5 版，精确到几点吃哪家，行李清单也全打勾了。", ja: "しおりは第5版。何時にどの店か決まっていて、持ち物リストも全部チェック済み。", en: "Itinerary on version 5, meals timed, packing list fully ticked." },
      { w: { JP: 2, EI: 1 }, zh: "把攻略发到群里，顺手给每个人分好任务。", ja: "しおりをグループに送って、ついでに全員の担当も決める。", en: "Post the plan in the group chat and give everyone a job." },
      { w: { JP: -2, EI: -1 }, zh: "行李还没收，明早起来再说，到了再看。", ja: "荷造りはまだ。明日の朝考える。着いてから考える。", en: "Haven't packed. Morning me will deal with it. We'll see when we get there." },
      { w: { JP: -2, EI: 1 }, zh: "还在群里聊明天穿什么：「攻略？跟着你们走就行！」", ja: "まだグループで明日の服の話：「しおり？みんなについていくよ！」", en: "Still chatting outfits in the group: \"Itinerary? I'll just follow you guys!\"" },
    ] },
  { id: "cancel", dim: "EI", dim2: "TF",
    text: { zh: "约好的饭局，朋友临时说去不了了。", ja: "約束してたご飯、友だちから急に「行けなくなった」。", en: "Your dinner plans: the friend just cancelled last-minute." },
    options: [
      { w: { EI: -2, TF: -1 }, zh: "「没事没事，你先忙！」（内心：终于可以回家躺着了）", ja: "「大丈夫、気にしないで！」（本音：やった、帰って寝られる）", en: "\"No worries, take care!\" (Inside: yes, couch time.)" },
      { w: { EI: -2, TF: 1 }, zh: "回个「OK」，然后自己去吃，那家店我想试很久了。", ja: "「OK」とだけ返して、ひとりで行く。前から気になってた店だし。", en: "Reply \"OK\" and go alone — I've wanted to try that place for ages." },
      { w: { EI: 2, TF: -1 }, zh: "「怎么啦？没事吧？」一聊就是半小时，饭没吃成，电话粥煲上了。", ja: "「どうしたの？大丈夫？」気づけば30分の長電話。ご飯の代わりにおしゃべり。", en: "\"What happened? You okay?\" Half an hour later, no dinner — just a long call." },
      { w: { EI: 2, TF: 1 }, zh: "位置都订好了不能浪费，立刻约下一个人。", ja: "予約したのにもったいない。すぐ別の人を誘う。", en: "The table's booked — can't waste it. Text the next person." },
    ] },
  { id: "movie", dim: "SN", dim2: "TF",
    text: { zh: "看完一部烧脑电影，散场灯亮了。", ja: "難解な映画を見終わって、場内の明かりがついた。", en: "You just watched a mind-bending film. The lights come up." },
    options: [
      { w: { SN: 2, TF: 1 }, zh: "马上搜解析，把每个细节和漏洞都捋清楚。", ja: "すぐ考察を検索。細部も矛盾点も全部整理したい。", en: "Look up an explainer and sort out every detail and plot hole." },
      { w: { SN: 2, TF: -1 }, zh: "「挺好看的，就是那个配角太惨了。晚饭吃啥？」", ja: "「面白かった。あの脇役がかわいそうすぎたけど。で、夜ご飯どうする？」", en: "\"Pretty good — that side character had it so rough. So, dinner?\"" },
      { w: { SN: -2, TF: 1 }, zh: "开始推理导演到底在隐喻什么，还琢磨出一套自己的理论。", ja: "監督が何を暗示していたのか推理して、自分なりの説を組み立てる。", en: "Work out what the director was really saying — and build my own theory." },
      { w: { SN: -2, TF: -1 }, zh: "还沉浸在里面出不来，已经脑补完主角的后半生。", ja: "まだ余韻から抜け出せず、主人公のその後の人生まで想像し終えた。", en: "Still lost in it — I've already imagined the rest of the hero's life." },
    ] },
  { id: "dishes", dim: "TF", dim2: "JP",
    text: { zh: "合租室友又把碗在水池里泡了一整晚。", ja: "ルームメイトが、また食器をシンクに一晩つけっぱなし。", en: "Your flatmate left their dishes soaking in the sink overnight. Again." },
    options: [
      { w: { TF: 2, JP: 1 }, zh: "在合租群里发一份「合租公约」：碗不过夜，垃圾轮流倒。", ja: "シェアハウスのグループに「共同生活ルール」を投稿：食器は当日中、ゴミ出しは当番制。", en: "Post a \"flat rules\" doc in the group: no dishes overnight, bins on rotation." },
      { w: { TF: 2, JP: -1 }, zh: "直接敲门：「碗今天能洗一下吗？」说完就把这事忘了。", ja: "ドアをノック：「食器、今日中に洗ってくれる？」言ったらもう忘れる。", en: "Knock: \"Could you wash those today?\" Then forget all about it." },
      { w: { TF: -2, JP: 1 }, zh: "找个一起吃饭的机会笑着提一句，顺便约好以后轮流洗。", ja: "一緒にご飯のときに笑いながら切り出して、ついでに交代制を決める。", en: "Bring it up with a smile over dinner and agree to take turns from now on." },
      { w: { TF: -2, JP: -1 }, zh: "算了，顺手洗了，和气最重要。", ja: "まあいいか、ついでに洗う。平和がいちばん。", en: "Whatever, I'll just wash them. Peace matters most." },
    ] },
  { id: "review", dim: "JP", dim2: "SN",
    text: { zh: "12 月，年终总结明天就要交。", ja: "12月。年末のふり返りレポート、締め切りは明日。", en: "December. Your end-of-year review is due tomorrow." },
    options: [
      { w: { JP: 2, SN: 1 }, zh: "早就有个文档，一整年都在记，照着整理就行。", ja: "1年間ずっとメモしてきたドキュメントがある。まとめるだけ。", en: "I've kept a doc all year — just need to tidy it up." },
      { w: { JP: 2, SN: -1 }, zh: "先想好今年的「主题」和故事线，再往里填内容。", ja: "まず今年の「テーマ」とストーリーを決めてから、中身を埋める。", en: "First pick this year's \"theme\" and storyline, then fill it in." },
      { w: { JP: -2, SN: 1 }, zh: "今晚通宵，把这一年做过的事一条条列出来。", ja: "今夜は徹夜。この1年でやったことを一つずつ書き出す。", en: "All-nighter: list everything I did this year, one by one." },
      { w: { JP: -2, SN: -1 }, zh: "先刷会儿手机找灵感（然后真的刷了两小时）。", ja: "まずスマホでインスピレーション探し（気づけば2時間）。", en: "Scroll for inspiration first (two hours later…)." },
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

// ---------- Classic mode: a more serious register ----------
// Our own descriptive names (not taken from any other test) + a longer interpretation per type.
export const CLASSIC_TYPES = {
  ISTJ: { zh: ["严谨的执行者", "重视责任与规则，做事踏实细致，言出必行。在别人眼里通常是可靠、值得托付的人，但有时会显得不够灵活。"], ja: ["誠実な実行者", "責任とルールを大切にし、着実で丁寧、言ったことは必ずやり遂げる。周りからは頼れる人と見られやすい一方、融通が利かないと思われることも。"], en: ["The Diligent Executor", "Values responsibility and rules, works carefully and keeps their word. Others usually see them as dependable, though sometimes as inflexible."] },
  ISFJ: { zh: ["细心的照顾者", "温和体贴，记得别人的需要，默默把事情做好。重视稳定和承诺，但可能不太习惯为自己发声。"], ja: ["細やかな世話役", "穏やかで思いやりがあり、人の必要を覚えていて、黙々と物事をこなす。安定と約束を大切にするが、自分の意見を言うのは苦手なことも。"], en: ["The Attentive Carer", "Gentle and considerate, remembers what others need and quietly gets things done. Values stability and commitment, but may rarely speak up for themselves."] },
  INFJ: { zh: ["洞察的理想者", "安静而有主见，善于理解他人的内心，对意义和价值有执着的追求。常被视为值得倾诉的人，但内心世界不轻易向人敞开。"], ja: ["洞察する理想家", "物静かで芯があり、人の内面を理解するのが得意。意味や価値を強く求める。相談相手として頼られやすいが、自分の内面はなかなか見せない。"], en: ["The Insightful Idealist", "Quiet but principled, good at understanding others' inner worlds, driven by meaning and values. Often the one people confide in, yet slow to open up themselves."] },
  INTJ: { zh: ["独立的规划者", "理性、目标明确，喜欢从全局出发制定长期计划。独立思考能力强，但有时会显得疏离或过于挑剔。"], ja: ["自立したプランナー", "論理的で目標がはっきりしており、全体を見渡して長期計画を立てるのが好き。自分の頭で考える力が強いが、距離がある、厳しいと思われることも。"], en: ["The Independent Planner", "Rational and goal-driven, likes building long-term plans from the big picture. A strong independent thinker, but can come across as distant or exacting."] },
  ISTP: { zh: ["冷静的实干者", "务实、冷静，擅长动手解决具体问题，遇事不慌。重视自由和效率，不太喜欢空谈和过多的情绪表达。"], ja: ["冷静な実務家", "現実的で冷静、具体的な問題を手を動かして解決するのが得意で、慌てない。自由と効率を重んじ、空論や感情表現の多さは苦手。"], en: ["The Calm Practitioner", "Practical and composed, good at hands-on problem solving and unflappable. Values freedom and efficiency; not keen on empty talk or lots of emotional display."] },
  ISFP: { zh: ["温和的体验者", "随和、敏感，重视当下的感受和审美，以自己的方式默默表达关心。不喜欢冲突，有时会把想法藏在心里。"], ja: ["穏やかな感性派", "おおらかで繊細、今の感覚や美しさを大切にし、自分なりのやり方でそっと思いやりを示す。衝突は苦手で、考えを胸にしまうことも。"], en: ["The Gentle Experiencer", "Easygoing and sensitive, attuned to the present and to beauty, showing care in their own quiet way. Avoids conflict and may keep thoughts to themselves."] },
  INFP: { zh: ["真诚的理想主义者", "重视内心的价值和真诚，想象力丰富，对他人怀有同理心。外表安静，内心却有坚定的原则。"], ja: ["誠実な理想主義者", "内なる価値観と誠実さを大切にし、想像力が豊かで、人への共感が深い。物静かに見えて、心には揺るがない信念がある。"], en: ["The Sincere Idealist", "Guided by inner values and sincerity, imaginative and empathetic. Quiet on the outside, with firm principles within."] },
  INTP: { zh: ["好奇的分析者", "热衷于理解事物背后的原理，思维灵活、喜欢推敲。常有独到的见解，但可能对日常琐事不太上心。"], ja: ["好奇心旺盛な分析家", "物事の仕組みを理解するのに夢中で、柔軟に考え、突き詰めるのが好き。独自の視点を持つが、日常の雑事には無頓着なことも。"], en: ["The Curious Analyst", "Driven to understand how things work, flexible and fond of thinking things through. Often original, though everyday chores may slip."] },
  ESTP: { zh: ["敏捷的行动派", "反应快、适应力强，喜欢在行动中解决问题，享受新鲜刺激。临场表现出色，但可能对长期规划缺乏耐心。"], ja: ["機敏な行動派", "反応が速く適応力が高い。動きながら問題を解決し、新しい刺激を楽しむ。本番に強いが、長期計画には飽きやすいことも。"], en: ["The Agile Doer", "Quick to react and adaptable, solves problems on the move and enjoys novelty. Excellent in the moment, less patient with long-term plans."] },
  ESFP: { zh: ["热情的感染者", "开朗、活泼，善于活跃气氛，乐于和身边的人分享快乐。注重当下体验，有时会把麻烦事往后放。"], ja: ["明るい盛り上げ役", "朗らかで活発、場を明るくするのが上手で、周りと楽しさを分かち合う。今を大切にする分、面倒なことは後回しにしがち。"], en: ["The Warm Entertainer", "Cheerful and lively, lifts the mood and loves sharing good times. Lives in the moment and may put off the tedious stuff."] },
  ENFP: { zh: ["热忱的启发者", "充满好奇和热情，善于发现可能性并鼓舞他人。点子多、人缘好，但可能同时开启太多事情。"], ja: ["情熱的な触発者", "好奇心と熱意にあふれ、可能性を見つけて人を元気づけるのが得意。アイデアが多く人に好かれるが、手を広げすぎることも。"], en: ["The Enthusiastic Inspirer", "Curious and passionate, spots possibilities and lifts others up. Full of ideas and well liked, but may start too many things at once."] },
  ENTP: { zh: ["机敏的创新者", "思维敏捷，喜欢挑战既有观点、提出新方案。善于讨论和即兴发挥，但对重复性的执行工作容易失去兴趣。"], ja: ["機知に富むイノベーター", "頭の回転が速く、既存の考えに挑み新しい案を出すのが好き。議論や即興は得意だが、繰り返しの作業には飽きやすい。"], en: ["The Quick-Witted Innovator", "Sharp and inventive, enjoys challenging assumptions and proposing new ideas. Great at discussion and improvisation, but repetitive execution bores them."] },
  ESTJ: { zh: ["果断的管理者", "务实、有条理，善于组织资源、推动事情落地。重视规则和效率，有时会显得过于直接。"], ja: ["決断力のある管理者", "現実的で筋道立っており、人や資源をまとめて物事を前に進めるのが得意。ルールと効率を重んじ、率直すぎると思われることも。"], en: ["The Decisive Manager", "Practical and organised, good at marshalling resources and getting things done. Values rules and efficiency; can come across as blunt."] },
  ESFJ: { zh: ["热心的协调者", "重视人际关系和群体和谐，乐于照顾和组织身边的人。责任心强，也比较在意他人的评价。"], ja: ["面倒見のよい調整役", "人間関係と集団の調和を大切にし、周りの人の世話やまとめ役を進んで引き受ける。責任感が強く、人からの評価も気になりやすい。"], en: ["The Caring Coordinator", "Values relationships and group harmony, happy to look after and organise people. Highly responsible, and mindful of what others think."] },
  ENFJ: { zh: ["有感召力的引导者", "善解人意且富有感染力，乐于帮助他人成长，常自然地成为团队的凝聚者。有时会为他人付出过多而忽略自己。"], ja: ["人を惹きつける導き手", "人の気持ちを汲み取り、周りを巻き込む力がある。人の成長を助けるのが好きで、自然とチームの要になる。人のために尽くしすぎて自分を後回しにすることも。"], en: ["The Inspiring Guide", "Empathetic and magnetic, enjoys helping others grow and naturally holds teams together. May give so much to others that they neglect themselves."] },
  ENTJ: { zh: ["坚定的决策者", "目标导向、果断自信，善于制定战略并带领团队执行。效率高，但有时会让人感到压力。"], ja: ["揺るがない意思決定者", "目標志向で決断力と自信があり、戦略を立ててチームを率いて実行するのが得意。効率的だが、周りにプレッシャーを与えることも。"], en: ["The Resolute Leader", "Goal-oriented, decisive and confident, good at setting strategy and leading teams to deliver. Highly efficient, though others may feel the pressure."] },
};

// What each pole means (shown in classic reports and on the friend comparison).
export const POLE_DESC = {
  E: { zh: "倾向于从与人交往中获得能量，喜欢在交流中整理思路，在社交场合比较主动。", ja: "人との交流からエネルギーを得て、話しながら考えをまとめ、社交の場では積極的な傾向。", en: "Tends to draw energy from people, thinks out loud, and takes the initiative socially." },
  I: { zh: "倾向于从独处中恢复能量，习惯先想清楚再表达，更偏好小范围、深入的交流。", ja: "ひとりの時間で回復し、考えてから話し、少人数での深い交流を好む傾向。", en: "Tends to recharge alone, thinks before speaking, and prefers small, deep conversations." },
  S: { zh: "更关注具体事实和亲身经验，做事讲求实际，偏好经过验证的方法。", ja: "具体的な事実や実体験を重視し、現実的に物事を進め、実績のある方法を好む傾向。", en: "Focuses on concrete facts and experience, is practical, and prefers proven methods." },
  N: { zh: "更关注可能性和事物之间的联系，善于想象，容易被新想法吸引。", ja: "可能性や物事のつながりに目を向け、想像力があり、新しいアイデアに惹かれる傾向。", en: "Focuses on possibilities and connections, is imaginative, and is drawn to new ideas." },
  T: { zh: "做决定时更看重逻辑、一致性和效率，愿意直接指出问题。", ja: "判断するときに論理・一貫性・効率を重視し、問題をはっきり指摘する傾向。", en: "Decides by logic, consistency and efficiency, and will point out problems directly." },
  F: { zh: "做决定时更看重人的感受和关系的和谐，表达时注重体贴。", ja: "判断するときに人の気持ちや関係の調和を重視し、伝え方に気を配る傾向。", en: "Decides with people's feelings and harmony in mind, and words things considerately." },
  J: { zh: "偏好有计划、有条理的生活，喜欢尽早把事情定下来。", ja: "計画的で整った生活を好み、物事を早めに決めたい傾向。", en: "Prefers a planned, orderly life and likes to settle things early." },
  P: { zh: "偏好灵活、开放的安排，愿意保留选择，随情况调整。", ja: "柔軟で開かれた予定を好み、選択肢を残して状況に応じて調整する傾向。", en: "Prefers flexible, open plans, keeps options open and adapts as things change." },
};

// Neutral tiers for the classic report (gap between self- and friend-ratings; agreement).
export const GAP_TIERS = [
  { max: 15, zh: ["高度一致", "你的自我认识与朋友对你的印象高度吻合。你在别人面前呈现的样子，和你对自己的理解非常接近。"], ja: ["非常に一致", "自己認識と友だちの印象がほぼ一致しています。人に見せている姿と、自分が思う自分がとても近い状態です。"], en: ["Highly consistent", "Your self-view and your friends' impression of you closely match. How you come across is very close to how you see yourself."] },
  { max: 35, zh: ["略有差异", "整体一致，个别方面存在差异。这些差异往往来自不同场合下的表现不同，值得留意但不必在意。"], ja: ["やや差がある", "全体としては一致していますが、一部に差があります。場面によって見せる姿が違うことから生じる、よくある差です。"], en: ["Slight differences", "Broadly consistent, with a few differences — often because you behave differently in different settings."] },
  { max: 55, zh: ["明显差异", "在一些维度上，你对自己的看法与朋友的印象明显不同。可以对照下面的维度，想想朋友看到的是你的哪一面。"], ja: ["はっきりした差", "いくつかの軸で、自己認識と友だちの印象にはっきりした差があります。下の各軸を見て、友だちがどんな面を見ているのか考えてみましょう。"], en: ["Clear differences", "On some dimensions your self-view clearly differs from your friends' impression. Use the breakdown below to see which side of you they notice."] },
  { max: 75, zh: ["差异较大", "朋友眼中的你与你的自我认识有较大差距。这可能是你在人前与独处时差别较大，也可能是一些特质你自己还没有意识到。"], ja: ["差が大きい", "友だちから見たあなたと自己認識に大きな差があります。人前とひとりのときの差が大きいのか、自分ではまだ気づいていない特性があるのかもしれません。"], en: ["Large differences", "There's a sizeable gap between how friends see you and how you see yourself — perhaps you act very differently in company, or there are traits you haven't noticed."] },
  { max: 100, zh: ["差异很大", "自评与他评几乎相反。建议和信任的朋友聊聊具体的事例，看看彼此的印象从何而来。"], ja: ["大きく異なる", "自己評価と他者評価がほぼ逆になっています。信頼できる友だちと具体的なエピソードを話し合い、印象の違いがどこから来るのか確かめてみましょう。"], en: ["Very different", "Self- and friend-ratings are almost opposite. Talk through concrete examples with a trusted friend to see where the impressions come from."] },
];
export const AGREE_TIERS = [
  { max: 40, zh: ["吻合度较低", "这位朋友对你的印象与你的自评差别较大。"], ja: ["一致度は低め", "この友だちの印象は、自己評価とかなり異なります。"], en: ["Low agreement", "This friend's impression differs quite a lot from your self-rating."] },
  { max: 70, zh: ["吻合度中等", "朋友的印象与自评部分一致，部分不同。"], ja: ["一致度はふつう", "友だちの印象は、自己評価と一部一致し、一部異なります。"], en: ["Moderate agreement", "Friends' impressions partly match your self-rating."] },
  { max: 100, zh: ["吻合度较高", "朋友的印象与自评大体一致。"], ja: ["一致度は高め", "友だちの印象は、自己評価とおおむね一致しています。"], en: ["High agreement", "Friends' impressions broadly match your self-rating."] },
];
export const gapTier = (n) => GAP_TIERS.find((t) => n <= t.max) ?? GAP_TIERS[GAP_TIERS.length - 1];
export const agreeTier = (n) => AGREE_TIERS.find((t) => n <= t.max) ?? AGREE_TIERS[AGREE_TIERS.length - 1];

/** Name, description, short line for a type, in the register of the mode. */
export const typeLabel = (mode, lang, type) => {
  if (mode === "classic") { const c = CLASSIC_TYPES[type]?.[lang] ?? ["", ""]; return [c[0], c[1], c[0]]; }
  return titleOf(lang, type);
};
