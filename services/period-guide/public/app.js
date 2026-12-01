// 经期小百科 — 小游戏逻辑。纯前端，无网络请求；进度只存在本机 localStorage（读写失败也能正常玩）。
(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "html") el.innerHTML = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
    return el;
  };
  const icon = (id, cls) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("aria-hidden", "true"); if (cls) s.setAttribute("class", cls); const u = document.createElementNS("http://www.w3.org/2000/svg", "use"); u.setAttribute("href", "#i-" + id); s.append(u); return s; };
  const cite = (...ns) => ns.map((n) => `<a class="cite" href="#r${n}">${n}</a>`).join("");
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- 进度 ----------
  const KEY = "period-guide-v1";
  let state = { cards: [], seen: [], picks: [] };
  try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && Array.isArray(s.cards)) state = { ...state, ...s }; } catch (e) { /* 隐私模式等：忽略 */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } };

  const GEAR = {
    pad: { name: "卫生巾", tip: "4–8 小时内换，量多就勤换" },
    liner: { name: "护垫", tip: "量很少时用，或给棉条 / 杯当备份" },
    tampon: { name: "卫生棉条", tip: "4–8 小时换一次，最长不超过 8 小时" },
    cup: { name: "月经杯", tip: "8–12 小时倒空，经期后煮沸消毒" },
    pants: { name: "月经裤", tip: "量少单穿，或者当保险穿" },
  };
  const CARDS = [
    { k: "body", t: "月经是什么", big: "🌙", c: "#d9506b", line: "内膜脱落 + 一点血，2–7 天，青春期周期 21–45 天" },
    { k: "gear", t: "装备图鉴", big: "🎒", c: "#9a6bc7", line: "没有最好的，只有最适合此刻的" },
    { k: "scene", t: "场景选装备", big: "🏊", c: "#6b8fd6", line: "游泳用棉条或杯，过夜用夜用巾或月经裤" },
    { k: "tampon", t: "棉条步骤", big: "🧭", c: "#6b8fd6", line: "放松，斜向后背方向，放够深就没感觉" },
    { k: "cup", t: "月经杯步骤", big: "🌷", c: "#5f9b84", line: "折小放入，捏底解压再取出" },
    { k: "myth", t: "迷思粉碎", big: "💥", c: "#f2b544", line: "棉条丢不进肚子里，第一次用也不用怕" },
    { k: "time", t: "更换时间", big: "⏰", c: "#e07a3a", line: "棉条 4–8 小时，最长 8 小时；留意 TSS" },
    { k: "doctor", t: "看医生信号", big: "🩺", c: "#c8324a", line: "1–2 小时湿透、超过 7 天、痛到上不了学" },
  ];

  const toastEl = $("#toast");
  let toastTimer;
  const toast = (msg) => { toastEl.textContent = msg; toastEl.classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove("on"), 2600); };

  // 讲解员：静态的 .guide-say 插入头像；游戏里用 say() 生成反应气泡
  const guideSvg = (expr) => (window.Guide ? window.Guide.svg(expr) : "");
  $$(".guide-say").forEach((el) => el.insertAdjacentHTML("afterbegin", `<span class="guide-av" aria-hidden="true">${guideSvg(el.dataset.expr || "normal")}</span>`));
  const say = (expr, html) => h("div", { class: "guide-say small", html: `<span class="guide-av" aria-hidden="true">${guideSvg(expr)}</span><p>${html}</p>` });
  function confetti() {
    if (reduced) return;
    const box = h("div", { class: "confetti", "aria-hidden": "true" });
    const colors = ["#d9506b", "#f2b544", "#5f9b84", "#6b8fd6", "#9a6bc7", "#ff8fa6"];
    for (let n = 0; n < 18; n++) {
      const c = h("i"); c.style.background = colors[n % colors.length];
      c.style.setProperty("--x", (Math.random() * 240 - 120).toFixed(0) + "px");
      c.style.setProperty("--y", (-(Math.random() * 160 + 90)).toFixed(0) + "px");
      c.style.setProperty("--r", (Math.random() * 720 - 360).toFixed(0) + "deg");
      c.style.animationDelay = (Math.random() * 0.12).toFixed(2) + "s";
      box.append(c);
    }
    document.body.append(box); setTimeout(() => box.remove(), 1400);
  }
  function unlock(k) {
    if (state.cards.includes(k)) return;
    state.cards.push(k); save();
    const c = CARDS.find((x) => x.k === k);
    toastEl.innerHTML = `<span class="guide-av" aria-hidden="true">${guideSvg("happy")}</span><span>解锁知识卡「${c.t}」 ${c.big} ${state.cards.length}/8</span>`;
    toastEl.classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove("on"), 2800);
    confetti();
    renderProgress(); renderCards();
  }
  function renderProgress() {
    $("#prog-text").textContent = `知识卡 ${state.cards.length}/8`;
    const dots = $("#prog-dots"); dots.innerHTML = "";
    CARDS.forEach((c) => dots.append(h("i", { class: state.cards.includes(c.k) ? "on" : "" })));
    $$(".map a[data-k]").forEach((a) => {
      const k = a.dataset.k;
      const done = k === "card" ? state.cards.length === 8 : k === "tampon" ? state.cards.includes("tampon") && state.cards.includes("cup") : state.cards.includes(k);
      a.classList.toggle("done", done);
    });
    $$("[data-unlock]").forEach((b) => { if (state.cards.includes(b.dataset.unlock)) { b.textContent = "已收下 ✓"; b.disabled = true; } });
  }
  function renderCards() {
    const box = $("#cards"); box.innerHTML = "";
    for (const c of CARDS) {
      const on = state.cards.includes(c.k);
      box.append(h("div", { class: "kcard" + (on ? " on" : ""), style: `--c:${c.c}`, "aria-label": on ? `已解锁：${c.t}。${c.line}` : "未解锁的知识卡" },
        h("span", { class: "big", "aria-hidden": "true" }, on ? c.big : "?"),
        h("b", {}, on ? c.t : "未解锁"),
        h("span", {}, on ? c.line : "")));
    }
  }
  $$("[data-unlock]").forEach((b) => b.addEventListener("click", () => unlock(b.dataset.unlock)));

  // ---------- 装备图鉴 ----------
  const tabs = $$(".gear-tabs .chip");
  function showGear(g, focus) {
    tabs.forEach((t) => { const on = t.dataset.gear === g; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
    $$(".gear-panel").forEach((p) => { const on = p.id === "g-" + g; p.classList.toggle("on", on); p.hidden = !on; });
    if (!state.seen.includes(g)) { state.seen.push(g); save(); }
    tabs.forEach((t) => t.classList.toggle("seen", state.seen.includes(t.dataset.gear)));
    if (Object.keys(GEAR).every((k) => state.seen.includes(k))) unlock("gear");
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => showGear(t.dataset.gear));
    t.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      showGear(n.dataset.gear, true); e.preventDefault();
    });
  });
  tabs.forEach((t) => t.classList.toggle("seen", state.seen.includes(t.dataset.gear)));
  // 页面初始只显示第一件，但不算「看过」，要用户点过
  tabs.forEach((t) => (t.tabIndex = t.getAttribute("aria-selected") === "true" ? 0 : -1));

  // ---------- 3 选装备 ----------
  const G = "good", M = "meh", N = "no";
  const SCENES = [
    { art: "🏫", t: "普通上学日", q: "经期第二天，量中等，要在学校待一整天。", r: {
      pad: [G, "稳。书包里多放两三片，课间去厕所换。"],
      liner: [N, "量中等的日子，护垫吸收量不够，大概率会漏。"],
      tampon: [G, "可以。早上放一支，中午再换一支，别超过 8 小时。"],
      cup: [G, "早上放好，一般能撑到放学（8–12 小时内倒空，量多更勤）。"],
      pants: [M, "量中等时可能撑不满一整天，可以和别的搭配，或带条备用的。"] } },
    { art: "🏃‍♀️", t: "体育课 / 跑步测试", q: "下午要跑 800 米，有点担心侧漏。", r: {
      pad: [G, "可以。上课前换一片新的，选贴合、带护翼的，动起来更安心。"],
      liner: [N, "运动加上量不少，护垫扛不住。"],
      tampon: [G, "很适合运动，放好了基本没感觉。"],
      cup: [G, "也很适合，放好后不会感觉到它。"],
      pants: [M, "量少的日子可以，量多时最好再配一件别的。"] },
      tip: "想上体育课可以照常上；肚子很痛的话，也可以跟老师说一声休息。" },
    { art: "🏊‍♀️", t: "游泳课", q: "今天有游泳课，想下水。", r: {
      pad: [N, "卫生巾一碰水就吸饱了，失去作用，还会鼓起来。"],
      liner: [N, "同理，下水没用。"],
      tampon: [G, "可以下水！线可以塞进泳衣里。上岸后按时换。"],
      cup: [G, "可以下水，放好后经血不会流出来。"],
      pants: [N, "普通月经裤不是泳衣，不能穿着下水。"] },
      tip: "不想下水也完全可以，这是你的选择。" },
    { art: "🌙", t: "过夜", q: "晚上 10 点睡，第二天 7 点起床。", r: {
      pad: [G, "夜用加长款是最省心的选择，后面长，躺着不容易漏。"],
      liner: [N, "一整晚的量，护垫肯定不够。"],
      tampon: [M, "睡 9 个小时就超过 8 小时上限了。晚上更推荐换成卫生巾或月经裤。"],
      cup: [G, "睡前倒空、洗干净再放回，一般能撑一晚（不超过说明书写的时长）。"],
      pants: [G, "穿着睡很舒服，量多的话可以再加一片卫生巾。"] } },
    { art: "🚄", t: "坐 6 小时高铁去旅行", q: "路上不一定能随时去洗手间。", r: {
      pad: [G, "多带几片，再带几个小袋子装换下来的。"],
      liner: [M, "量少的话可以，否则当作棉条或杯的备份。"],
      tampon: [G, "可以，带够数量，设个闹钟提醒自己 4–8 小时换一次。"],
      cup: [M, "能撑得久，但倒杯需要能洗手、冲洗的条件。不方便的话路上先用卫生巾。"],
      pants: [G, "当保险穿很好，再带一条备用的。"] } },
    { art: "🍃", t: "最后一天，量很少", q: "快结束了，只有一点点。", r: {
      pad: [G, "用薄一点的日用就行。"],
      liner: [G, "这时候正是护垫上场的时候。"],
      tampon: [N, "量很少时棉条吸不饱，取出来会干涩不舒服。也别为了「保险」用大号。"],
      cup: [G, "可以，量少的时候倒杯次数也少。"],
      pants: [G, "量少的日子单穿月经裤很舒服。"] } },
  ];
  (function sceneGame() {
    const root = $("#game-scene"); if (!root) return;
    let i = 0; const done = new Set();
    function render() {
      const s = SCENES[i]; root.innerHTML = "";
      root.append(h("div", { class: "scene-art", "aria-hidden": "true" }, s.art), h("h3", {}, `场景 ${i + 1}：${s.t}`), h("p", { class: "q" }, s.q));
      const opts = h("div", { class: "opts", role: "group", "aria-label": "选一件装备" });
      const fb = h("div", { class: "feedback", "aria-live": "polite" });
      for (const g of Object.keys(GEAR)) {
        const b = h("button", { class: "opt", type: "button", onclick: () => pick(g) }, icon(g), GEAR[g].name);
        b.dataset.g = g; opts.append(b);
      }
      function pick(g) {
        done.add(i);
        $$(".opt", opts).forEach((b) => {
          const [lv] = s.r[b.dataset.g];
          b.className = "opt " + lv + (b.dataset.g === g ? " picked" : "");
          b.setAttribute("aria-pressed", b.dataset.g === g);
          if (!b.querySelector(".mark")) b.append(h("span", { class: "mark" }, lv === G ? "适合" : lv === M ? "看情况" : "不适合"));
        });
        fb.innerHTML = "";
        const [lv0] = s.r[g];
        fb.append(say(lv0 === G ? "happy" : lv0 === M ? "think" : "wow", lv0 === G ? "好选择！下面是每件装备在这里的表现：" : lv0 === M ? "可以，不过要注意一下：" : "这件在这里不太行，看看其他的："));
        const order = [g, ...Object.keys(GEAR).filter((x) => x !== g)];
        for (const x of order) {
          const [lv, txt] = s.r[x];
          fb.append(h("div", { class: `fb ${lv}${x === g ? " mine" : ""}` }, h("span", { class: "ic", "aria-hidden": "true" }, lv === G ? "✓" : lv === M ? "~" : "✕"), h("span", {}, h("b", {}, GEAR[x].name + "："), txt)));
        }
        if (s.tip) fb.append(h("div", { class: "tip" }, "💡 " + s.tip));
        next.disabled = false;
        if (done.size === SCENES.length) unlock("scene");
      }
      const prev = h("button", { class: "btn small ghost", type: "button", disabled: i === 0, onclick: () => { i--; render(); } }, "上一个");
      const next = h("button", { class: "btn small", type: "button", disabled: !done.has(i), onclick: () => { i = (i + 1) % SCENES.length; render(); root.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" }); } }, i === SCENES.length - 1 ? "回到第一个" : "下一个场景");
      root.append(opts, fb, h("div", { class: "stepper" }, prev, h("span", { class: "count" }, `${i + 1} / ${SCENES.length}`), next));
    }
    render();
  })();

  // ---------- 4 步骤排序 ----------
  const ORDERS = {
    tampon: {
      label: "卫生棉条（导管式）", card: "tampon",
      steps: ["洗手，选一支吸收量最低、但够用的棉条", "找个放松的姿势：坐在马桶上膝盖分开，或一只脚踩在凳子上", "握住外管中间的握手处，管口对准阴道口", "朝后背的方向斜着，把外管慢慢推进去，直到手指碰到身体", "用食指把内管推到底，把棉条推出去", "抽出导管，让线留在身体外面", "站起来走两步：感觉不到它，就是放对了"],
      after: [`取出时：放松，捏住线，斜向下慢慢拉出来。${cite(12)}`, "有异物感，通常是放得不够深。取出来换一支新的重放，别把同一支往里推。", `棉条丢不进肚子里：宫颈口太小，它过不去。线缩进去了就蹲下放松，用洗干净的手指找；实在取不出就去看医生。${cite(9, 10)}`, `至少每 4–8 小时换一次，一次只放一支。${cite(1, 3)}`],
    },
    cup: {
      label: "月经杯", card: "cup",
      steps: ["洗手，杯子是干净的（经期开始前已经煮沸消毒）", "选一种折法（上面三种），把杯子折小", "放松，捏紧折好的杯子，朝尾骨的方向放进去", "松手让杯子弹开，可以捏住杯底轻轻转一下，确认它完全打开", "要取出时：先捏住杯底放掉吸力，再左右轻轻晃着拉出来，杯口保持朝上", "把经血倒进马桶，用清水冲洗杯子，再放回去", "经期结束：按说明书煮沸消毒，晾干，放进透气的收纳袋"],
      after: [`别只拽尾柄硬拉：不先放掉吸力会很痛。${cite(13)}`, `一般 8–12 小时倒空一次，量多要更勤。${cite(1)}`, `如果放置了宫内节育器，使用月经杯前请先咨询医生。${cite(11)}`],
    },
  };
  const FOLDS = [
    { k: "c", n: "C 折", d: "把杯子压扁，再对折成 C 字形（也叫 U 折）。最常见，但折完的顶端稍宽。", svg: '<svg viewBox="0 0 120 90" aria-hidden="true"><path d="M30 18h60c0 30-12 46-30 46S30 48 30 18z" fill="#e1f1ea" stroke="#5f9b84" stroke-width="3"/><path d="M60 18c-14 0-20 10-20 20s6 20 20 20" fill="none" stroke="#5f9b84" stroke-width="3" stroke-dasharray="4 3"/><path d="M60 64v14" stroke="#5f9b84" stroke-width="4" stroke-linecap="round"/><text x="60" y="44" text-anchor="middle" font-size="22" font-weight="700" fill="#5f9b84">C</text></svg>' },
    { k: "p", n: "下压折", d: "用一根手指把杯口一侧压进杯底，再捏紧两边。顶端最小，新手常用。", svg: '<svg viewBox="0 0 120 90" aria-hidden="true"><path d="M30 18h60c0 30-12 46-30 46S30 48 30 18z" fill="#e1f1ea" stroke="#5f9b84" stroke-width="3"/><path d="M30 18 60 46 90 18" fill="#fff" stroke="#5f9b84" stroke-width="3" stroke-linejoin="round"/><path d="M60 4v20" stroke="#d9506b" stroke-width="3" stroke-linecap="round"/><path d="M54 18l6 8 6-8" fill="none" stroke="#d9506b" stroke-width="3" stroke-linecap="round"/><path d="M60 64v14" stroke="#5f9b84" stroke-width="4" stroke-linecap="round"/></svg>' },
    { k: "7", n: "7 折", d: "压扁后，把杯口一角斜着往下折，看起来像数字 7。顶端也比较小。", svg: '<svg viewBox="0 0 120 90" aria-hidden="true"><path d="M30 18h60c0 30-12 46-30 46S30 48 30 18z" fill="#e1f1ea" stroke="#5f9b84" stroke-width="3"/><path d="M30 18h60L52 58" fill="none" stroke="#5f9b84" stroke-width="4" stroke-linejoin="round"/><path d="M60 64v14" stroke="#5f9b84" stroke-width="4" stroke-linecap="round"/></svg>' },
  ];
  // 抽象方向示意：只有方向箭头和用品，不画身体
  const DIR_SVG = (which) => `<svg viewBox="0 0 260 150" role="img" aria-label="方向示意：用品沿着斜向后背的箭头移动；笔直向上的箭头被划掉">
    <text x="22" y="20" font-size="12" fill="#6e5a60">上</text><text x="206" y="142" font-size="12" fill="#6e5a60">后背 →</text><text x="4" y="142" font-size="12" fill="#6e5a60">← 前</text>
    <path d="M60 136V36" stroke="#c9b6b9" stroke-width="3" stroke-dasharray="5 5"/><path d="M52 44l8-10 8 10" fill="none" stroke="#c9b6b9" stroke-width="3"/>
    <path d="M44 70l32 32M76 70l-32 32" stroke="#c8324a" stroke-width="4" stroke-linecap="round"/>
    <path d="M110 136 214 32" stroke="#5f9b84" stroke-width="3.5" stroke-dasharray="6 5"/><path d="M200 30h16v16" fill="none" stroke="#5f9b84" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="178" y="92" font-size="13" font-weight="700" fill="#2f6a55">斜着 ✓</text>
    <g class="dir-mover"><g transform="rotate(45)"><use href="#i-${which === "cup" ? "cup" : "tampon"}" x="-18" y="-18" width="36" height="36"/></g></g></svg>`;
  (function orderGame() {
    const root = $("#game-order"); if (!root) return;
    let which = "tampon";
    const seg = h("div", { class: "seg", role: "group", "aria-label": "选择要练习的用品" });
    const box = h("div", { class: "box" });
    for (const k of Object.keys(ORDERS)) seg.append(h("button", { type: "button", "aria-pressed": k === which, onclick: (e) => { which = k; $$("button", seg).forEach((b) => b.setAttribute("aria-pressed", b === e.currentTarget)); render(); } }, ORDERS[k].label));
    root.append(seg, box);
    function render() {
      const o = ORDERS[which]; box.innerHTML = "";
      let picked = [];
      box.append(h("h3", {}, o.label + "：按顺序点"));
      if (which === "cup") {
        const desc = h("p", { class: "fold-desc", "aria-live": "polite" }, "先认识三种常见折法，点一点看看：");
        const folds = h("div", { class: "folds", role: "group", "aria-label": "月经杯折法" });
        FOLDS.forEach((f) => folds.append(h("button", { type: "button", class: "fold", "aria-pressed": "false", html: f.svg + `<span>${f.n}</span>`, onclick: (e) => { $$(".fold", folds).forEach((b) => b.setAttribute("aria-pressed", b === e.currentTarget)); desc.textContent = f.d; } })));
        box.append(folds, desc);
      }
      box.append(h("div", { class: "dir-demo", html: DIR_SVG(which) }), h("p", { class: "note dir-text" }, which === "tampon" ? "放入方向：沿着身体的自然角度，向后背方向斜着推入，不是笔直向上。" : "放入方向：和棉条一样，朝后背（尾骨）的方向斜着放入，不是笔直向上。"));
      const slots = h("ol", { class: "order-slots", "aria-live": "polite" });
      o.steps.forEach(() => slots.append(h("li", {}, "")));
      const pool = h("div", { class: "order-pool" });
      const msg = h("div", { "aria-live": "polite" });
      const items = shuffle(o.steps.map((s, idx) => ({ s, idx })));
      items.forEach((it) => pool.append(h("button", { type: "button", onclick: (e) => place(it, e.currentTarget) }, it.s)));
      function place(it, btn) {
        const li = slots.children[picked.length];
        picked.push({ it, btn }); btn.hidden = true;
        li.textContent = it.s; li.className = "filled";
        if (picked.length === o.steps.length) check();
      }
      function check() {
        let ok = 0;
        picked.forEach((p, n) => { const good = p.it.idx === n; slots.children[n].classList.add(good ? "right" : "wrong"); if (good) ok++; });
        msg.innerHTML = "";
        if (ok === o.steps.length) {
          msg.append(h("div", { class: "tip", style: "background:var(--sage-soft)" }, h("b", {}, "全对！🎉 "), "下面是几个要点："),
            h("ul", { style: "margin:8px 0 0;padding-left:1.2em" }, o.after.map((a) => h("li", { html: a }))));
          unlock(o.card);
        } else {
          msg.append(h("div", { class: "tip", style: "background:#fbecee" }, `对了 ${ok} 步。红色的位置不对，点「撤回」改一改，或者重来一次。`));
        }
      }
      const undo = h("button", { class: "btn small ghost", type: "button", onclick: () => {
        const p = picked.pop(); if (!p) return; p.btn.hidden = false; msg.innerHTML = "";
        [...slots.children].forEach((li, n) => { li.classList.remove("right", "wrong"); if (n >= picked.length) { li.textContent = ""; li.className = ""; } });
      } }, "撤回一步");
      const reset = h("button", { class: "btn small ghost", type: "button", onclick: render }, "重来");
      box.append(slots, h("p", { class: "note", style: "margin:0 0 6px" }, "把下面的步骤按顺序点进上面的格子："), pool, h("div", { class: "order-actions" }, undo, reset), msg);
    }
    render();
  })();

  // ---------- 5 迷思粉碎机 ----------
  const MYTHS = [
    { s: "第一次用棉条或月经杯，会伤到身体、影响身体的「完整」。", a: "f", why: `假的。阴道口周围的组织本来就有弹性、也有开口（经血就是从这里流出来的）。青春期的女生也可以用棉条，第一次选最小号、放松、慢慢来就好；觉得疼就停下，下次再试，或者先用卫生巾。用不用棉条，不会改变你的身体是否健康，也不会改变你是谁。${cite(12)}` },
    { s: "棉条可能会跑进肚子里，再也找不到。", a: "f", why: `假的。阴道顶端是宫颈，宫颈口非常小，棉条过不去。它最多待在阴道里，线缩进去了也能找到；实在取不出来，去看医生就好，很常见，不用不好意思。${cite(9, 10)}` },
    { s: "来月经就不能游泳。", a: "f", why: `假的。用棉条或月经杯就可以下水。${cite(12)} 当然，不想下水也完全可以。` },
    { s: "棉条可以戴一整晚，睡多久都没关系。", a: "f", why: `假的。棉条最长不能超过 8 小时。睡得久的话，晚上换成夜用卫生巾或月经裤更稳妥。${cite(1, 3)}` },
    { s: "经血是「脏血」，是身体在排毒。", a: "f", why: `假的。经血是脱落的子宫内膜和血，不是毒素，也不脏。${cite(1)}` },
    { s: "刚来月经的头几年，周期不太规律很正常。", a: "t", why: `真的。青春期两次月经之间隔 21–45 天都算正常。超出这个范围，或者 3 个月以上没来，再去看医生。${cite(1, 2)}` },
    { s: "棉条吸收量越大越保险，直接选最大号。", a: "f", why: `假的。要选「够用的最低吸收量」。吸收量越高，TSS 的风险越高；放了很久还干干的，就该换小一号。${cite(3)}` },
    { s: "一只月经杯，保养得好可以用好几年。", a: "t", why: `真的。按说明书清洁消毒，通常可以用好几年。英国 NHS 儿童医院的资料写的是 5–10 年。${cite(13)}` },
    { s: "痛经是正常的，再痛都只能忍着。", a: "f", why: `假的。轻微的痛很常见，但痛到吃了止痛药也没用、影响上学，就该去看医生，不用硬扛。${cite(7)}` },
    { s: "用过的卫生巾可以冲进马桶。", a: "f", why: "假的。卫生巾和棉条都会堵住下水道。卷起来包好，丢进垃圾桶。棉条的导管也一样。" },
  ];
  (function mythGame() {
    const root = $("#game-myth"); if (!root) return;
    let i = 0, right = 0;
    function render() {
      root.innerHTML = "";
      if (i >= MYTHS.length) {
        root.append(h("div", { class: "scene-art", "aria-hidden": "true" }, "💥"), h("p", { class: "say" }, `${MYTHS.length} 条传言粉碎完毕！`), h("p", {}, `你一眼看穿了 ${right} 条。剩下的现在也知道了，下次有人这么说，你可以告诉她真相。`),
          h("p", {}, h("button", { class: "btn small ghost", type: "button", onclick: () => { i = 0; right = 0; render(); } }, "再玩一遍")));
        unlock("myth"); return;
      }
      const m = MYTHS[i];
      root.append(h("p", { class: "note", style: "margin:0" }, `第 ${i + 1} / ${MYTHS.length} 条`), h("p", { class: "say" }, "「" + m.s + "」"));
      const btns = h("div", { class: "myth-btns" },
        h("button", { class: "btn true", type: "button", onclick: () => answer("t") }, "真的"),
        h("button", { class: "btn false", type: "button", onclick: () => answer("f") }, "假的"));
      root.append(btns);
      function answer(x) {
        const ok = x === m.a; if (ok) right++;
        btns.remove();
        root.append(say(ok ? "happy" : "think", ok ? "答对了！" : "这条很多人都会搞错，没关系。"), h("div", { class: "verdict", role: "status" },
          h("span", { class: "stamp " + m.a }, m.a === "t" ? "真的" : "粉碎！"), " ", 
          h("p", { style: "margin:6px 0 0", html: m.why })),
          h("p", { style: "margin:14px 0 0" }, h("button", { class: "btn small", type: "button", onclick: () => { i++; render(); } }, i === MYTHS.length - 1 ? "看结果" : "下一条")));
      }
    }
    render();
  })();

  // ---------- 6 一天时间管理 ----------
  const EVENTS = [
    { t: 9 + 50 / 60, n: "大课间", d: "课间 20 分钟，厕所人有点多。" },
    { t: 12 + 10 / 60, n: "午饭后", d: "吃完饭，午休前有一点空。" },
    { t: 14 + 40 / 60, n: "体育课前", d: "马上要上体育课了。" },
    { t: 17.5, n: "放学到家", d: "终于回家了。" },
    { t: 20, n: "洗完澡", d: "洗完澡，准备写作业。" },
    { t: 22.5, n: "准备睡觉", d: "明天 7 点起床，大概睡 8 个半小时。", night: true },
  ];
  const fmt = (t) => { const hh = Math.floor(t), mm = Math.round((t - hh) * 60); return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`; };
  const hrs = (x) => { const r = Math.round(x * 10) / 10; return (Number.isInteger(r) ? r : r.toFixed(1)) + " 小时"; };
  (function dayGame() {
    const root = $("#game-day"); if (!root) return;
    let idx, last, log, maxGap, over;
    function start() {
      idx = 0; last = 7; maxGap = 0; over = 0; log = [{ t: 7, txt: "起床，放好一支普通吸收量的棉条", ch: true }];
      render();
    }
    function render() {
      root.innerHTML = "";
      const ev = EVENTS[idx];
      const now = ev ? ev.t : 7 + 24;
      const gap = now - last;
      const head = h("div", { class: "day-head" }, h("div", { class: "clock", "aria-label": "现在时间" }, ev ? fmt(ev.t) : "07:00"),
        h("div", { class: "meter" }, h("div", { class: "meter-label" }, h("span", {}, "距离上次换"), h("b", {}, ev ? hrs(gap) : "—")),
          h("div", { class: "meter-bar", role: "img", "aria-label": `已经 ${hrs(gap)}，上限 8 小时` }, h("i", { class: gap > 8 ? "over" : "", style: `width:${Math.min(100, (gap / 8) * 100)}%` })),
          h("div", { class: "meter-label" }, h("span", {}, "0"), h("span", {}, "4 小时"), h("span", {}, "8 小时上限"))));
      root.append(head);
      const tl = h("ol", { class: "timeline" }, log.map((l) => h("li", { class: l.ch ? "ch" : "" }, h("b", {}, fmt(l.t % 24) + " "), l.txt)));
      if (!ev) return finish(tl);
      const box = h("div", { class: "event" }, h("h4", {}, `${fmt(ev.t)} ${ev.n}`), h("p", { style: "margin:0" }, ev.d));
      const btns = h("div", { class: "btns" });
      const fb = h("div", { "aria-live": "polite" });
      const nextGap = (EVENTS[idx + 1]?.t ?? 31) - ev.t;
      if (ev.night) {
        btns.append(
          h("button", { class: "btn small", type: "button", onclick: () => choose("pad") }, "取出棉条，换夜用卫生巾"),
          h("button", { class: "btn small ghost", type: "button", onclick: () => choose("tam") }, "换一支新棉条睡"),
          h("button", { class: "btn small ghost", type: "button", onclick: () => choose("none") }, "不换了，直接睡"));
      } else if (gap > 8) {
        box.append(h("p", { class: "tip", style: "background:#fbecee" }, `⚠️ 已经 ${hrs(gap)} 没换了，超过了 8 小时上限！`));
        btns.append(h("button", { class: "btn small", type: "button", onclick: () => choose("change") }, "马上换"));
      } else {
        btns.append(h("button", { class: "btn small", type: "button", onclick: () => choose("change") }, "现在换一支"), h("button", { class: "btn small ghost", type: "button", onclick: () => choose("wait") }, "先不换"));
      }
      box.append(btns, fb); root.append(box, tl);
      function choose(c) {
        btns.remove();
        let txt, cls = "tip";
        if (ev.night) {
          maxGap = Math.max(maxGap, gap);
          if (c === "pad") { txt = "完美 ✓ 睡觉时间长，换成夜用卫生巾（或月经裤）最安心。明早起床再决定用什么。"; log.push({ t: ev.t, txt: "取出棉条，换上夜用卫生巾", ch: true }); }
          else if (c === "tam") { txt = "要小心：从现在到明早 7 点是 8.5 小时，超过了棉条 8 小时的上限。睡得久的晚上，换成卫生巾或月经裤更稳妥。"; cls += " warnfb"; over++; maxGap = Math.max(maxGap, 8.5); log.push({ t: ev.t, txt: "换了一支新棉条睡觉（会超过 8 小时）", ch: true }); }
          else { const g = gap + 8.5; txt = `不行哦：这支棉条到明早会放 ${hrs(g)}，远远超过 8 小时。睡前一定要处理。`; over++; maxGap = Math.max(maxGap, g); log.push({ t: ev.t, txt: "没换就睡了（超过 8 小时）" }); }
          idx = EVENTS.length; last = ev.t;
        } else if (c === "change") {
          maxGap = Math.max(maxGap, gap);
          if (gap > 8) { over++; txt = "下次早点换。超过 8 小时，TSS 的风险会升高。"; }
          else if (gap >= 4) txt = `时机刚好 ✓ 隔了 ${hrs(gap)}，在 4–8 小时之间。`;
          else txt = `换也没问题，只是还早（${hrs(gap)}）。如果棉条还很干，取的时候会有点涩；没觉得满可以再等等。漏了的话随时换。`;
          log.push({ t: ev.t, txt: `${ev.n}，换了一支新的`, ch: true }); last = ev.t; idx++;
        } else {
          const willBe = gap + nextGap;
          if (willBe > 8) { txt = `嗯…下一个能换的时间是 ${fmt(EVENTS[idx + 1].t)}，到时就 ${hrs(willBe)} 了，会超过 8 小时。要不现在换？`; cls += " warnfb"; }
          else txt = gap < 4 ? `好，才 ${hrs(gap)}，不急。` : `可以，现在 ${hrs(gap)}，下次能换的时候也还在 8 小时内。`;
          log.push({ t: ev.t, txt: `${ev.n}，先不换` }); idx++;
        }
        fb.append(h("p", { class: cls, style: cls.includes("warnfb") ? "background:#fbecee" : "" }, txt), h("button", { class: "btn small", type: "button", style: "margin-top:10px", onclick: render }, idx >= EVENTS.length ? "看看今天的总结" : "继续"));
      }
    }
    function finish(tl) {
      const changes = log.filter((l) => l.ch).length;
      const good = over === 0;
      root.append(h("div", { class: "event", style: good ? "background:var(--sage-soft)" : "" },
        h("h4", {}, good ? "今天安排得很稳 ✓" : "今天有一次超时，记下来就好"),
        h("p", { style: "margin:0" }, `一共换了 ${changes} 次，最长一次隔了 ${hrs(maxGap)}。`),
        h("p", { style: "margin:8px 0 0", html: `记住：<b>棉条至少每 4–8 小时换一次，最长 8 小时；</b>选够用的最低吸收量。如果突然高烧、呕吐腹泻、起晒伤样皮疹、头晕，马上取出并就医。${cite(3, 8)}` }),
        h("p", { style: "margin:10px 0 0" }, h("button", { class: "btn small ghost", type: "button", onclick: start }, "再过一遍这一天"))), tl);
      unlock("time");
    }
    start();
  })();

  // ---------- 7 红绿灯 ----------
  const LIGHTS = [
    { s: "来月经第二年，这次隔了 38 天才来。", a: "ok", why: `青春期 21–45 天都在正常范围里。记下日期，继续观察就好。${cite(1)}` },
    { s: "每次月经 5 天左右就结束了。", a: "ok", why: `2–7 天都正常。${cite(1)}` },
    { s: "第一天小腹坠坠地痛，热敷或吃了止痛药就好多了。", a: "ok", why: `轻到中等的痛经很常见，能缓解、不影响生活就不用太担心。${cite(1)}` },
    { s: "差不多每个小时就得换一片卫生巾，还是会漏。", a: "doc", why: `1–2 小时就湿透一片，属于经量过多，请及时就医。${cite(2, 7)}` },
    { s: "痛到吃了药也没用，只能请假躺着。", a: "doc", why: `影响上学的严重痛经不用硬扛，请及时就医。${cite(7)}` },
    { s: "这次月经已经第 10 天了，还没停。", a: "doc", why: `超过 7 天，去看看医生。${cite(1, 2)}` },
    { s: "已经 16 岁了，还从来没来过月经。", a: "doc", why: `满 15 岁还没来，建议去医院检查一下。${cite(1, 2)}` },
    { s: "两次月经中间，又出了几天血。", a: "doc", why: `经间期出血要找医生看看原因。${cite(7)}` },
    { s: "用着棉条，突然发高烧还吐了，身上起了像晒伤一样的红疹。", a: "now", why: `这可能是中毒性休克综合征（TSS）的信号。马上取出棉条，立刻去医院，告诉医生你在用棉条。${cite(3, 8)}` },
  ];
  (function lightGame() {
    const root = $("#game-light"); if (!root) return;
    let i = 0; const order = shuffle(LIGHTS);
    const L = { ok: "🟢 正常", doc: "🟡 找时间看医生", now: "🔴 马上就医" };
    function render() {
      root.innerHTML = "";
      if (i >= order.length) {
        root.append(h("p", { class: "say", style: "font-weight:700;font-size:18px;margin:0 0 6px" }, "全部亮完灯了 🚦"), h("p", { style: "margin:0" }, "下面那份清单值得截图保存。拿不准的时候，问医生总没错。"),
          h("p", { style: "margin:10px 0 0" }, h("button", { class: "btn small ghost", type: "button", onclick: () => { i = 0; render(); } }, "再来一遍")));
        unlock("doctor"); return;
      }
      const it = order[i];
      root.append(h("p", { class: "note", style: "margin:0" }, `情况 ${i + 1} / ${order.length}`), h("p", { style: "font-size:18px;font-weight:700;margin:4px 0 0" }, it.s));
      const btns = h("div", { class: "light-btns" },
        h("button", { class: "btn l-ok", type: "button", onclick: () => ans("ok") }, "🟢 正常"),
        h("button", { class: "btn l-doc", type: "button", onclick: () => ans("doc") }, "🟡 看医生"),
        h("button", { class: "btn l-now", type: "button", onclick: () => ans("now") }, "🔴 马上就医"));
      root.append(btns);
      function ans(x) {
        btns.remove();
        const ok = x === it.a;
        root.append(say(it.a === "now" ? "wow" : ok ? "happy" : "think", ok ? "没错！" : "这里要更小心一点。"), h("div", { class: "verdict", role: "status" }, h("b", {}, (ok ? "答案：" : "应该是：") + L[it.a]), h("p", { style: "margin:6px 0 0", html: it.why })),
          h("p", { style: "margin:12px 0 0" }, h("button", { class: "btn small", type: "button", onclick: () => { i++; render(); } }, i === order.length - 1 ? "完成" : "下一个")));
      }
    }
    render();
  })();

  // ---------- 8 算账 ----------
  (function calc() {
    const ids = ["c-n", "c-m", "c-pad", "c-tam", "c-cup", "c-pp", "c-pn"];
    const out = $("#calc-out"); if (!out) return;
    const yuan = (x, ok) => (ok ? (Math.round(x) || 0).toLocaleString("zh-CN") + " 元" : "填价格后显示");
    function run() {
      const raw = Object.fromEntries(ids.map((id) => [id, $("#" + id).value.trim()]));
      const v = Object.fromEntries(ids.map((id) => [id, Math.max(0, parseFloat(raw[id]) || 0)]));
      const has = (id) => raw[id] !== "" && !isNaN(parseFloat(raw[id]));
      const per = v["c-n"] * v["c-m"];
      const rows = [
        ["卫生巾", per * v["c-pad"], per * v["c-pad"] * 5, `每年约 ${Math.round(per)} 片`, "随处能买到，换下来要有垃圾桶"],
        ["卫生棉条", per * v["c-tam"], per * v["c-tam"] * 5, `每年约 ${Math.round(per)} 支`, "换之前要洗手"],
        ["月经杯", v["c-cup"], v["c-cup"], "几乎没有", "需要干净的水冲洗、能煮沸消毒"],
        ["月经裤", v["c-pp"] * v["c-pn"], v["c-pp"] * v["c-pn"], "几乎没有", "需要清洗和晾干的条件"],
      ];
      out.innerHTML = "";
      const okk = [has("c-pad"), has("c-tam"), has("c-cup"), has("c-pp")];
      rows.forEach((r, n) => out.append(h("tr", {}, h("td", {}, r[0]), h("td", { class: "num" + (okk[n] ? "" : " muted") }, yuan(r[1], okk[n])), h("td", { class: "num" + (okk[n] ? "" : " muted") }, yuan(r[2], okk[n])), h("td", {}, r[3]), h("td", {}, r[4]))));
    }
    ids.forEach((id) => $("#" + id).addEventListener("input", run));
    run();
  })();

  // ---------- 9 装备卡 ----------
  (function cardMaker() {
    const picker = $("#picker"); if (!picker) return;
    if (!state.picks.length) state.picks = ["pad"];
    for (const g of Object.keys(GEAR)) {
      picker.append(h("button", { class: "chip", type: "button", "aria-pressed": state.picks.includes(g), onclick: (e) => {
        const on = !state.picks.includes(g);
        state.picks = on ? [...state.picks, g] : state.picks.filter((x) => x !== g);
        e.currentTarget.setAttribute("aria-pressed", on); save();
      } }, icon(g), GEAR[g].name));
    }
    const svgImg = (id) => new Promise((res) => {
      const sym = document.getElementById("i-" + id);
      const src = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${sym.getAttribute("viewBox")}">${sym.innerHTML}</svg>`;
      const img = new Image(); img.onload = () => res(img); img.onerror = () => res(null);
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(src);
    });
    const F = '"PG Sans", "PingFang SC", "Microsoft YaHei", sans-serif';
    function rr(ctx, x, y, w, hh, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x, y + hh, r); ctx.arcTo(x, y + hh, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
    function wrap(ctx, text, x, y, maxW, lh) {
      let line = "", yy = y;
      for (const ch of text) { if (ctx.measureText(line + ch).width > maxW && line) { ctx.fillText(line, x, yy); line = ch; yy += lh; } else line += ch; }
      if (line) ctx.fillText(line, x, yy);
      return yy + lh;
    }
    async function draw() {
      const picks = Object.keys(GEAR).filter((g) => state.picks.includes(g));
      if (!picks.length) { toast("先选至少一件装备"); return; }
      const W = 1080, H = 1440;
      const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      const ctx = cv.getContext("2d");
      const remind = ["选够用的最低吸收量，棉条最长 8 小时", "高烧 + 呕吐 / 皮疹 / 头晕：取出，马上就医", "1–2 小时湿透、超过 7 天、痛到上不了学：去看医生"];
      const allText = CARDS.map((c) => c.t).join("") + "未解锁我的经期装备卡记住这三句已收集知识卡经期小百科装备研究所健康科普不替代医生建议0123456789/·" + picks.map((g) => GEAR[g].name + GEAR[g].tip).join("") + remind.join("");
      try { await Promise.all([document.fonts.load(`700 60px "PG Sans"`, allText), document.fonts.load(`400 36px "PG Sans"`, allText)]); } catch (e) { /* 字体加载失败时用系统字体 */ }
      const imgs = await Promise.all(picks.map(svgImg));
      const drop = await svgImg("drop");
      const guide = await new Promise((res) => { if (!window.Guide) return res(null); const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(window.Guide.svg("happy")); });
      ctx.fillStyle = "#fff8f3"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#ffe8df"; ctx.beginPath(); ctx.arc(W - 80, 120, 260, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fde5ea"; ctx.beginPath(); ctx.arc(60, H - 80, 200, 0, Math.PI * 2); ctx.fill();
      if (drop) ctx.drawImage(drop, 80, 88, 76, 76);
      ctx.fillStyle = "#3a2a2f"; ctx.font = `700 76px ${F}`; ctx.textBaseline = "alphabetic";
      ctx.fillText("我的经期装备卡", 172, 152);
      ctx.fillStyle = "#b83a55"; ctx.font = `400 34px ${F}`;
      ctx.fillText(`已收集知识卡 ${state.cards.length}/8`, 84, 226);
      // 装备
      let y = 280;
      const rowH = picks.length > 3 ? 132 : 160;
      picks.forEach((g, n) => {
        ctx.fillStyle = "#ffffff"; rr(ctx, 70, y, W - 140, rowH - 20, 32); ctx.fill();
        const s = rowH - 50;
        if (imgs[n]) ctx.drawImage(imgs[n], 100, y + (rowH - 20 - s) / 2, s, s);
        ctx.fillStyle = "#3a2a2f"; ctx.font = `700 44px ${F}`; ctx.fillText(GEAR[g].name, 120 + s, y + (rowH - 20) / 2 - 6);
        ctx.fillStyle = "#6e5a60"; ctx.font = `400 32px ${F}`; ctx.fillText(GEAR[g].tip, 120 + s, y + (rowH - 20) / 2 + 40);
        y += rowH;
      });
      // 三句（高度按内容）
      y += 16;
      const boxY = y;
      ctx.font = `400 34px ${F}`;
      let yy = boxY + 130;
      const lines = remind.map((r) => { const n = Math.ceil(ctx.measureText(r).width / (W - 166 - 110)); return Math.max(1, n); });
      const boxH = 130 + lines.reduce((a, n) => a + n * 48 + 18, 0) + 10;
      ctx.fillStyle = "#fff0f2"; rr(ctx, 70, boxY, W - 140, boxH, 32); ctx.fill();
      ctx.strokeStyle = "#f6c3cc"; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = "#c8324a"; ctx.font = `700 42px ${F}`; ctx.fillText("记住这三句", 110, boxY + 70);
      remind.forEach((r, n) => {
        ctx.fillStyle = "#d9506b"; ctx.beginPath(); ctx.arc(126, yy - 12, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.font = `700 28px ${F}`; ctx.textAlign = "center"; ctx.fillText(String(n + 1), 126, yy - 2); ctx.textAlign = "left";
        ctx.fillStyle = "#3a2a2f"; ctx.font = `400 34px ${F}`;
        yy = wrap(ctx, r, 166, yy, W - 166 - 110, 48) + 18;
      });
      // 剩下的空间放知识卡墙
      const gy = boxY + boxH + 36, room = H - 150 - gy;
      if (room >= 260) {
        const cw = (W - 140 - 3 * 20) / 4, ch = Math.min(170, (room - 86) / 2);
        ctx.fillStyle = "#3a2a2f"; ctx.font = `700 36px ${F}`; ctx.fillText("我的知识卡", 76, gy + 40);
        CARDS.forEach((c, n) => {
          const on = state.cards.includes(c.k), x = 70 + (n % 4) * (cw + 20), cy = gy + 66 + Math.floor(n / 4) * (ch + 20);
          ctx.fillStyle = on ? "#ffffff" : "#f6ebe7"; rr(ctx, x, cy, cw, ch, 22); ctx.fill();
          if (on) { ctx.fillStyle = c.c; rr(ctx, x, cy, cw, 10, 5); ctx.fill(); }
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          const es = Math.min(52, ch * 0.32);
          ctx.font = `400 ${Math.round(es)}px ${F}`; ctx.fillStyle = on ? "#3a2a2f" : "#c9b6b9";
          ctx.fillText(on ? c.big : "?", x + cw / 2, cy + 10 + (ch - 10) * 0.36);
          ctx.font = `700 ${ch < 110 ? 24 : 28}px ${F}`; ctx.fillText(on ? c.t : "未解锁", x + cw / 2, cy + 10 + (ch - 10) * 0.74);
          ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
        });
      }
      if (guide) ctx.drawImage(guide, W - 250, 40, 190, 190);
      ctx.fillStyle = "#6e5a60"; ctx.font = `400 28px ${F}`; ctx.textAlign = "center";
      ctx.fillText("经期小百科 · 装备研究所", W / 2, H - 82);
      ctx.fillText("健康科普，不替代医生建议", W / 2, H - 40);
      ctx.textAlign = "left";
      const url = cv.toDataURL("image/png");
      const out = $("#card-out"); out.innerHTML = "";
      out.append(h("img", { src: url, alt: "我的经期装备卡：" + picks.map((g) => GEAR[g].name).join("、") + "，以及三句提醒", width: 360, height: 480 }));
      const a = $("#save-card"); a.href = url; a.hidden = false; $("#save-hint").hidden = false;
    }
    $("#make-card").addEventListener("click", draw);
  })();

  $("#reset").addEventListener("click", () => {
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    location.reload();
  });

  renderProgress(); renderCards();
})();
