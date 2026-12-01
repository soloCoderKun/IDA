// 经期小百科 v3：闯关式单页（首页 → 关卡地图 → 一次一关 → 通关盖章 → 背包 / 装备卡）。
// 经典脚本、ES2017（Chrome 61）：不用可选链、对象展开和 Chrome 61 之后才有的数组 / 对象新方法。
// 不联网、不用浏览器存储；进度走 PG_PLATFORM（容器 Storage，不可用时只在内存）。
(function () {
  "use strict";
  var D = window.PG_DATA, P = window.PG_PLATFORM, GUIDE = window.Guide;
  var reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  // ---------- 小工具函数 ----------
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function add(el, k) {
    if (k === null || k === undefined || k === false) return;
    if (Array.isArray(k)) { k.forEach(function (x) { add(el, x); }); return; }
    el.appendChild(k.nodeType ? k : document.createTextNode(String(k)));
  }
  function h(tag, attrs) {
    var el = document.createElement(tag);
    var a = attrs || {};
    Object.keys(a).forEach(function (k) {
      var v = a[k];
      if (v === null || v === undefined || v === false) return;
      if (k === "class") el.className = v;
      else if (k === "html") el.innerHTML = v;
      else if (k.indexOf("on") === 0) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    });
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  // 文案里的 [n] 变成可点的出处按钮
  function rich(s) { return esc(s).replace(/\[(\d+)\]/g, '<button type="button" class="cite" data-r="$1" aria-label="出处 $1">$1</button>'); }
  function useIcon(id, cls) { return '<svg class="' + (cls || "") + '" viewBox="0 0 64 64" aria-hidden="true"><use href="#i-' + id + '"/></svg>'; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function guideSvg(expr) { return GUIDE ? GUIDE.svg(expr || "normal") : useIcon("moon", "guide-svg"); }
  function say(expr, text, pop) { return h("div", { class: "say" + (pop ? " pop" : ""), html: '<span class="av" aria-hidden="true">' + guideSvg(expr) + "</span><p>" + rich(text) + "</p>" }); }
  function card() { var c = h("div", { class: "card" }); for (var i = 0; i < arguments.length; i++) add(c, arguments[i]); return c; }
  function more(title, pairs) {
    var d = h("details", { class: "more" }, h("summary", {}, title || "展开看更多"));
    pairs.forEach(function (p) { d.appendChild(h("div", { class: "mi", html: (p[0] ? "<b>" + esc(p[0]) + "</b>" : "") + rich(p[1]) })); });
    return d;
  }
  function vib(type) { if (P) P.vibrate(type); }

  // ---------- 进度 ----------
  var state = { done: {}, cards: [], seen: [], picks: ["pad"] };
  var storageOk = false;
  function save() { if (P) P.save(state); }

  // ---------- 提示条、彩纸、弹层 ----------
  var toastEl = $("#toast"), toastTimer = 0;
  function toast(html) {
    toastEl.innerHTML = '<span class="av" aria-hidden="true">' + guideSvg("happy") + "</span><span>" + html + "</span>";
    toastEl.classList.add("on"); clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("on"); }, 2600);
  }
  function confetti() {
    if (reduced) return;
    var box = h("div", { class: "confetti", "aria-hidden": "true" });
    var colors = ["#ec6f8f", "#ffcf5c", "#4fb39a", "#5a8ad6", "#9b7fe0", "#ffb3c5"];
    for (var n = 0; n < 20; n++) {
      var c = h("i"); c.style.background = colors[n % colors.length];
      c.style.setProperty("--x", (Math.random() * 260 - 130).toFixed(0) + "px");
      c.style.setProperty("--y", (-(Math.random() * 180 + 60)).toFixed(0) + "px");
      c.style.setProperty("--r", (Math.random() * 720 - 360).toFixed(0) + "deg");
      c.style.animationDelay = (Math.random() * 0.15).toFixed(2) + "s";
      box.appendChild(c);
    }
    document.body.appendChild(box);
    setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 1500);
  }
  var sheet = $("#sheet"), mask = $("#sheet-mask"), sheetBody = $("#sheet-body"), lastFocus = null;
  function openSheet(content) {
    lastFocus = document.activeElement;
    sheetBody.innerHTML = ""; add(sheetBody, content);
    sheet.hidden = false; mask.hidden = false;
    $("#sheet-close").focus();
  }
  function closeSheet() { sheet.hidden = true; mask.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  $("#sheet-close").addEventListener("click", closeSheet);
  mask.addEventListener("click", closeSheet);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !sheet.hidden) closeSheet(); });
  document.addEventListener("click", function (e) {
    var c = e.target.closest && e.target.closest(".cite");
    if (!c) return;
    e.preventDefault(); e.stopPropagation();
    var li = document.getElementById("r" + c.getAttribute("data-r"));
    openSheet(h("div", {}, h("h3", { id: "sheet-title" }, "出处 [" + c.getAttribute("data-r") + "]"), h("p", { style: "margin-top:8px;font-size:14px;word-break:break-all" }, li ? li.textContent : "")));
  }, true);

  // ---------- 关卡定义 ----------
  var LEVELS = [
    { id: "body", n: 1, title: "月经是什么", icon: "🌙", card: "body", pages: [pBody1, pBody2, pBody3] },
    { id: "gear", n: 2, title: "装备图鉴", icon: "🎒", card: "gear", pages: [pGear1, pGear2] },
    { id: "scene", n: 3, title: "今天带哪个", icon: "🏊", card: "scene", pages: D.SCENES.map(function (s, i) { return function (el, ctx) { pScene(el, ctx, i); }; }) },
    { id: "tampon", n: 4, title: "棉条怎么用", icon: "🧭", card: "tampon", pages: [pTam1, pDir("tampon"), pOrder("tampon"), pTam4] },
    { id: "cup", n: 5, title: "月经杯怎么用", icon: "🌷", card: "cup", pages: [pCup1, pDir("cup"), pOrder("cup"), pCup4] },
    { id: "myth", n: 6, title: "迷思粉碎机", icon: "💥", card: "myth", pages: D.MYTHS.map(function (m, i) { return function (el, ctx) { pMyth(el, ctx, i); }; }) },
    { id: "time", n: 7, title: "一天时间管理", icon: "⏰", card: "time", pages: [pDay, pTime2] },
    { id: "doctor", n: 8, title: "要看医生吗", icon: "🩺", card: "doctor", pages: D.LIGHTS.map(function (m, i) { return function (el, ctx) { pLight(el, ctx, i); }; }).concat([pDoctorList]) },
    { id: "cost", n: 0, title: "番外：算笔账", icon: "🧮", card: null, pages: [pCost] },
  ];
  var CHEERS = ["你比我第一次厉害多了！", "稳！这一关的知识已经装进背包。", "记住这些，下次就不慌了。", "又收集一张，离「经期小顾问」更近一步～", "做得很好，休息一下也可以哦。"];
  function cardOf(k) { for (var i = 0; i < D.CARDS.length; i++) if (D.CARDS[i].k === k) return D.CARDS[i]; return null; }
  function levelOf(id) { for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].id === id) return LEVELS[i]; return null; }
  function nextLevel() { for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].card && !state.done[LEVELS[i].id]) return LEVELS[i]; return null; }
  // 顺序解锁：第 1 关默认开放；之后每关要先通过上一关；番外和装备卡在 8 关全部通关后开放。已通关的随时可以回看。
  function allDone() { return !nextLevel(); }
  function isOpen(id) {
    if (id === "cost" || id === "_card") return allDone();
    var main = LEVELS.filter(function (l) { return l.card; });
    for (var i = 0; i < main.length; i++) if (main[i].id === id) return i === 0 || !!state.done[id] || !!state.done[main[i - 1].id];
    return false;
  }
  function prevTitle(id) {
    if (id === "cost" || id === "_card") return "8 关全部通关后解锁";
    var main = LEVELS.filter(function (l) { return l.card; });
    for (var i = 1; i < main.length; i++) if (main[i].id === id) return "先完成上一关「" + main[i - 1].title + "」";
    return "";
  }

  // ---------- 导航 ----------
  var current = "home";
  function show(id) {
    $$(".screen").forEach(function (s) { s.classList.remove("on", "enter"); });
    var el = $("#v-" + id); el.classList.add("on");
    if (!reduced) { void el.offsetWidth; el.classList.add("enter"); }
    window.scrollTo(0, 0); current = id;
  }
  function go(view, arg, noPush) {
    if (view === "back") { if (window.history.state && window.history.state.v !== "home") window.history.back(); else go("home"); return; }
    if (!sheet.hidden) closeSheet();
    if (view === "home") homeLabel();
    if ((view === "level" && !isOpen(arg)) || (view === "card" && !isOpen("_card"))) { toast("🔒 " + esc(prevTitle(view === "card" ? "_card" : arg)) + "哦"); vib("medium"); if (current !== "map") go("map"); return; }
    if (view === "map") renderMap();
    else if (view === "level") runLevel(levelOf(arg));
    else if (view === "bag") renderBag(arg);
    else if (view === "card") renderCardMaker();
    show(view);
    if (!noPush) { try { window.history.pushState({ v: view, a: arg || null }, ""); } catch (e) { /* 忽略 */ } }
  }
  window.addEventListener("popstate", function (e) {
    var s = e.state;
    if (!s || !s.v || s.v === "home") { go("home", null, true); return; }
    go(s.v === "level" ? "map" : s.v, s.a, true); // 返回时不重进关卡中途
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-go]");
    if (b) { e.preventDefault(); go(b.getAttribute("data-go"), b.getAttribute("data-arg")); }
  });
  function bar(title, right) {
    return h("header", { class: "bar" }, h("button", { class: "back", type: "button", "aria-label": "返回", "data-go": "back" }, "‹"), h("h2", {}, title), right || h("span", { class: "right" }));
  }
  function bagBtn() { return h("button", { class: "bagbtn", type: "button", "data-go": "bag" }, "🎒 " + state.cards.length + "/8"); }

  // ---------- 地图 ----------
  var POS = [22, 70, 30, 72, 26, 68, 30, 70, 46, 50];
  function renderMap() {
    var root = $("#v-map"); root.innerHTML = "";
    var nl = nextLevel();
    root.appendChild(bar("关卡地图", bagBtn()));
    root.appendChild(h("div", { class: "map-head" }, h("span", { class: "prog" }, "已通关 " + LEVELS.filter(function (l) { return l.card && state.done[l.id]; }).length + " / 8")));
    var road = h("div", { class: "road" });
    road.appendChild(say(nl ? (nl.n === 1 ? "happy" : "normal") : "happy", nl ? (nl.n === 1 ? "从第 1 关开始吧，我在每一关等你。" : "下一站：第 " + nl.n + " 关「" + nl.title + "」。") : "8 关全部通关！去做一张你的专属装备卡吧。"));
    var nodes = LEVELS.concat([{ id: "_card", n: 0, title: "我的装备卡", icon: "⭐", final: true }]);
    nodes.forEach(function (L, i) {
      var stop = h("div", { class: "stop" });
      var done = !!state.done[L.id], open = isOpen(L.id);
      var cls = "node" + (done ? " done" : "") + (open ? "" : " locked") + (nl && L.id === nl.id ? " next" : "") + (L.id === "cost" ? " bonus" : "") + (L.final ? " final" : "");
      var btn = h("button", { class: cls, type: "button", style: "left:" + POS[i] + "%;margin-left:-60px", "aria-label": (L.n ? "第 " + L.n + " 关 " : "") + L.title + (done ? "，已通关，可以回看" : open ? "" : "，待解锁：" + prevTitle(L.id)) });
      btn.innerHTML = '<span class="disc">' + (open ? L.icon : "🔒") + (L.n ? '<span class="num">' + L.n + "</span>" : "") + (done ? '<span class="stamp-mini">通关</span>' : "") + '</span><span class="name">' + esc(L.title) + "</span>" +
        (open ? "" : '<span class="lock-tip">' + (L.id === "cost" || L.final ? "8 关通关后解锁" : "先完成上一关") + "</span>");
      btn.addEventListener("click", function () { if (L.final) go("card"); else go("level", L.id); if (open) vib("light"); });
      stop.appendChild(btn);
      if (i < nodes.length - 1) stop.appendChild(h("span", { class: "dots3", style: "left:" + ((POS[i] + POS[i + 1]) / 2) + "%", "aria-hidden": "true" }));
      road.appendChild(stop);
    });
    root.appendChild(road);
  }

  // ---------- 关卡运行 ----------
  function runLevel(L) {
    var root = $("#v-level"); root.innerHTML = "";
    var idx = 0;
    root.appendChild(bar(L.n ? "第 " + L.n + " 关 · " + L.title : L.title, bagBtn()));
    var steps = h("div", { class: "steps", "aria-hidden": "true" });
    var body = h("div", { class: "page" });
    var hint = h("p", { class: "hint" });
    var nextBtn = h("button", { class: "btn big", type: "button" }, "下一步");
    var mapBtn = h("button", { class: "btn ghost mapbtn", type: "button", "data-go": "map", "aria-label": "回到关卡地图" }, "🗺 地图");
    var footer = h("div", { class: "footer" }, hint, h("div", { class: "fbar" }, mapBtn, nextBtn));
    root.appendChild(steps); root.appendChild(body); root.appendChild(footer);
    nextBtn.addEventListener("click", function () { if (nextBtn.disabled) return; vib("light"); idx++; if (idx >= L.pages.length) finish(); else render(); });
    var ctx = {
      lock: function (t) { nextBtn.disabled = true; hint.textContent = t || ""; },
      ready: function () { nextBtn.disabled = false; hint.textContent = ""; },
    };
    function render() {
      steps.innerHTML = "";
      for (var i = 0; i < L.pages.length; i++) steps.appendChild(h("i", { class: i < idx ? "on" : i === idx ? "cur" : "" }));
      body.innerHTML = "";
      var wrap = h("div", { class: "lv-body" });
      ctx.ready();
      nextBtn.textContent = idx === L.pages.length - 1 ? (L.card ? "完成这一关" : "看完啦") : "下一步";
      L.pages[idx](wrap, ctx);
      body.appendChild(wrap);
      window.scrollTo(0, 0);
    }
    function finish() {
      var first = !state.done[L.id];
      state.done[L.id] = true;
      if (L.card && state.cards.indexOf(L.card) < 0) state.cards.push(L.card);
      save();
      vib("medium"); confetti();
      footer.style.display = "none"; steps.innerHTML = "";
      body.innerHTML = "";
      var c = L.card ? cardOf(L.card) : null;
      var nl = nextLevel();
      var win = h("div", { class: "win" },
        h("div", { class: "seal", role: "img", "aria-label": "通关印章：" + L.title }, h("b", {}, "通关"), h("span", {}, L.n ? "第 " + L.n + " 关" : "番外")),
        c ? h("div", { class: "reveal" }, kcard(c, true)) : null,
        say("happy", c ? (first ? "解锁知识卡「" + c.t + "」！" : "这张卡你已经有啦。") + pick(CHEERS) : "番外看完了。花多少钱都没关系，舒服、安全最重要。", true),
        h("div", { class: "btns" },
          nl ? h("button", { class: "btn big", type: "button", "data-go": "level", "data-arg": nl.id }, "下一关：" + nl.title) : h("button", { class: "btn big", type: "button", "data-go": "card" }, "⭐ 生成我的装备卡"),
          h("button", { class: "btn ghost", type: "button", "data-go": "map" }, "回到地图"),
          h("button", { class: "btn ghost", type: "button", "data-go": "bag" }, "🎒 看看背包（" + state.cards.length + "/8）")));
      body.appendChild(win);
      window.scrollTo(0, 0);
    }
    render();
  }

  // ---------- 第 1 关 ----------
  function pBody1(el) {
    el.appendChild(say("normal", "这是一张示意图，就像课本里那种。记住三个词就够了：子宫、宫颈、阴道。"));
    el.appendChild(card(h("div", { class: "diagram", html: '<svg viewBox="0 0 240 190" role="img" aria-label="抽象示意图：上方圆角的子宫，中间很窄、开口很小的宫颈，下方通道状的阴道">' +
      '<rect x="40" y="14" width="120" height="78" rx="34" fill="#ffe6ec" stroke="#ec6f8f" stroke-width="3.5"/><rect x="56" y="28" width="88" height="50" rx="24" fill="#f9bccb"/>' +
      '<text x="100" y="58" text-anchor="middle" font-size="13" font-weight="700" fill="#8a3550">子宫</text>' +
      '<rect x="86" y="92" width="28" height="22" rx="6" fill="#fff4d6" stroke="#e0a32a" stroke-width="3"/><circle cx="100" cy="114" r="2.6" fill="#ec6f8f"/>' +
      '<text x="124" y="108" font-size="12" fill="#74626a">宫颈（开口很小）</text>' +
      '<rect x="84" y="118" width="32" height="60" rx="14" fill="#e6eefb" stroke="#5a8ad6" stroke-width="3"/>' +
      '<circle cx="100" cy="132" r="2.5" fill="#f5a9bb"/><circle cx="100" cy="146" r="2.5" fill="#f5a9bb"/><circle cx="100" cy="160" r="2.5" fill="#f5a9bb"/>' +
      '<text x="124" y="154" font-size="12" fill="#74626a">阴道（通道）</text></svg>' }),
      h("ul", { class: "keys", html: "<li>子宫：每个月会长出一层「内膜」</li><li>宫颈：子宫的出口，开口非常小</li><li>阴道：连接身体外面的通道</li>" })));
  }
  function pBody2(el) {
    el.appendChild(say("happy", "月经是怎么来的？三步就讲完。"));
    el.appendChild(card(h("ol", { class: "flow", html:
      '<li><span class="n">1</span>每个月，子宫内壁会长出一层厚厚的<b>内膜</b>，像铺一次新「床铺」。</li>' +
      '<li><span class="n">2</span>这次没有用上，这层内膜就会脱落。</li>' +
      '<li><span class="n">3</span>它和一点经血一起，沿着阴道这条通道流出来，这就是月经。' + rich("[1]") + "</li>" }),
      h("p", { class: "tip", html: rich("宫颈口非常小：经血能出来，但棉条和月经杯是进不去子宫的 [9][10]。") })));
  }
  function pBody3(el) {
    el.appendChild(say("think", "几个数字，记个大概就行。"));
    el.appendChild(card(h("div", { class: "facts", html:
      '<div class="fact"><b>2–7 天</b><span>一次月经通常持续' + rich("[1][6]") + "</span></div>" +
      '<div class="fact"><b>21–45 天</b><span>青春期两次月经的间隔' + rich("[1]") + "</span></div>" +
      '<div class="fact"><b>30–72 ml</b><span>一次月经大约的量，比看上去少' + rich("[14]") + "</span></div>" }),
      more("展开看更多", [["", "刚来月经的头几年，周期乱一点很常见，身体还在「调试」。可以在日历或小本子上记下每次开始和结束的日子，去医院时很有用 [2]。"],
        ["", "绝大多数人在 15 岁之前来第一次月经，早一点晚一点都正常 [2]。每个人的节奏不一样，不用和同学比。"]])));
  }

  // ---------- 第 2 关 ----------
  function gearCard(g) {
    var G = D.GEAR[g];
    var stat = function (k, v) { return "<div><span>" + k + "</span><b>" + v + "</b></div>"; };
    return h("div", {},
      h("div", { class: "ic-head", html: useIcon(g) + '<div><h3 id="sheet-title">' + esc(G.name) + "</h3><p>" + esc(G.sub) + "</p></div>" }),
      h("span", { class: "ic-type" }, G.type),
      h("div", { class: "stats", html: stat("上手", "★★★".slice(0, G.stars) + "☆☆☆".slice(0, 3 - G.stars)) + stat("能用多久", esc(G.time)) + stat("能下水", G.swim ? "✓" : "✕") + stat("可重复用", G.reuse ? "✓" : "✕") }),
      h("ul", { class: "keys", html: G.key.map(function (k) { return "<li>" + rich(k) + "</li>"; }).join("") }),
      more("展开看更多", G.more));
  }
  function openGear(g) {
    if (state.seen.indexOf(g) < 0) { state.seen.push(g); save(); }
    openSheet(gearCard(g));
  }
  function itemsGrid(onPick) {
    var grid = h("div", { class: "items" });
    D.GEAR_ORDER.forEach(function (g) {
      var b = h("button", { class: "item" + (state.seen.indexOf(g) >= 0 ? " seen" : ""), type: "button", html: useIcon(g) + "<span>" + esc(D.GEAR[g].name) + "</span>" });
      b.addEventListener("click", function () { vib("light"); openGear(g); b.classList.add("seen"); if (onPick) onPick(); });
      grid.appendChild(b);
    });
    return grid;
  }
  function pGear1(el, ctx) {
    el.appendChild(say("happy", "把它们当成背包里的道具：每件都有自己的属性。挨个点开看看！"));
    function check() {
      var n = D.GEAR_ORDER.filter(function (g) { return state.seen.indexOf(g) >= 0; }).length;
      if (n >= 5) ctx.ready(); else ctx.lock("5 件都点开看看（" + n + "/5）");
    }
    el.appendChild(card(itemsGrid(check)));
    check();
  }
  function pGear2(el) {
    el.appendChild(say("normal", "记住一句：没有万能的装备，只有此刻最合适的。"));
    el.appendChild(card(h("h3", {}, "怎么挑？先这样想"), h("ul", { class: "keys", html:
      "<li>第一次来月经：卫生巾最容易上手</li><li>游泳：棉条或月经杯</li><li>过夜：夜用卫生巾或月经裤</li><li>量很少的日子：护垫或月经裤</li>" }),
      h("p", { class: "note", style: "margin-top:8px" }, "第 3 关会用 6 个场景帮你练一练。")));
  }

  // ---------- 第 3 关 ----------
  function pScene(el, ctx, i) {
    var s = D.SCENES[i];
    ctx.lock("选一件你会带的");
    el.appendChild(h("div", { class: "scene-top" }, h("div", { class: "art", "aria-hidden": "true" }, s.art), h("h3", {}, "场景 " + (i + 1) + "：" + s.t), h("p", {}, s.q)));
    var opts = h("div", { class: "opts", role: "group", "aria-label": "选一件装备" });
    var fbs = h("div", { class: "fbs", "aria-live": "polite" });
    D.GEAR_ORDER.forEach(function (g) {
      var b = h("button", { class: "opt", type: "button", "data-g": g, html: useIcon(g) + esc(D.GEAR[g].name) });
      b.addEventListener("click", function () { choose(g); });
      opts.appendChild(b);
    });
    function choose(g) {
      var lv0 = s.r[g][0];
      vib(lv0 === "good" ? "light" : "medium");
      $$(".opt", opts).forEach(function (b) {
        var gg = b.getAttribute("data-g"), lv = s.r[gg][0];
        b.className = "opt " + lv + (gg === g ? " picked" : "");
        b.setAttribute("aria-pressed", gg === g ? "true" : "false");
        if (!$(".mark", b)) b.appendChild(h("span", { class: "mark" }, lv === "good" ? "适合" : lv === "meh" ? "看情况" : "不适合"));
      });
      fbs.innerHTML = "";
      fbs.appendChild(say(lv0 === "good" ? "happy" : lv0 === "meh" ? "think" : "wow", lv0 === "good" ? "好选择！看看每件装备在这里的表现：" : lv0 === "meh" ? "可以，不过要注意一下：" : "这件在这里不太行，看看其他的：", true));
      [g].concat(D.GEAR_ORDER.filter(function (x) { return x !== g; })).forEach(function (x) {
        var r = s.r[x];
        fbs.appendChild(h("div", { class: "fb " + r[0] + (x === g ? " mine" : ""), html: '<span class="ic" aria-hidden="true">' + (r[0] === "good" ? "✓" : r[0] === "meh" ? "~" : "✕") + "</span><b>" + esc(D.GEAR[x].name) + "：</b>" + esc(r[1]) }));
      });
      if (s.tip) fbs.appendChild(h("div", { class: "tip" }, "💡 " + s.tip));
      ctx.ready();
    }
    el.appendChild(opts); el.appendChild(fbs);
  }

  // ---------- 第 4、5 关 ----------
  function pTam1(el) {
    el.appendChild(say("normal", "棉条要放进身体里，第一次有点紧张很正常。先认识它。"));
    el.appendChild(card(gearCard("tampon")));
    if (state.seen.indexOf("tampon") < 0) { state.seen.push("tampon"); save(); }
  }
  var FOLD_SVG = {
    c: '<svg viewBox="0 0 120 90" aria-hidden="true"><path d="M30 18h60c0 30-12 46-30 46S30 48 30 18z" fill="#e1f4ee" stroke="#4fb39a" stroke-width="3"/><path d="M60 18c-14 0-20 10-20 20s6 20 20 20" fill="none" stroke="#4fb39a" stroke-width="3" stroke-dasharray="4 3"/><path d="M60 64v14" stroke="#4fb39a" stroke-width="4" stroke-linecap="round"/><text x="60" y="44" text-anchor="middle" font-size="22" font-weight="700" fill="#4fb39a">C</text></svg>',
    p: '<svg viewBox="0 0 120 90" aria-hidden="true"><path d="M30 18h60c0 30-12 46-30 46S30 48 30 18z" fill="#e1f4ee" stroke="#4fb39a" stroke-width="3"/><path d="M30 18 60 46 90 18" fill="#fff" stroke="#4fb39a" stroke-width="3" stroke-linejoin="round"/><path d="M60 4v20" stroke="#ec6f8f" stroke-width="3" stroke-linecap="round"/><path d="M54 18l6 8 6-8" fill="none" stroke="#ec6f8f" stroke-width="3" stroke-linecap="round"/><path d="M60 64v14" stroke="#4fb39a" stroke-width="4" stroke-linecap="round"/></svg>',
    "7": '<svg viewBox="0 0 120 90" aria-hidden="true"><path d="M30 18h60c0 30-12 46-30 46S30 48 30 18z" fill="#e1f4ee" stroke="#4fb39a" stroke-width="3"/><path d="M30 18h60L52 58" fill="none" stroke="#4fb39a" stroke-width="4" stroke-linejoin="round"/><path d="M60 64v14" stroke="#4fb39a" stroke-width="4" stroke-linecap="round"/></svg>',
  };
  function pCup1(el, ctx) {
    el.appendChild(say("normal", "月经杯是「接住」经血的小杯子。放进去之前，要先把它折小。"));
    if (state.seen.indexOf("cup") < 0) { state.seen.push("cup"); save(); }
    var desc = h("p", { class: "note", "aria-live": "polite", style: "min-height:3.4em" }, "点一点，看看三种常见折法：");
    var folds = h("div", { class: "folds", role: "group", "aria-label": "月经杯折法" });
    var seenF = {};
    D.FOLDS.forEach(function (f) {
      var b = h("button", { class: "fold", type: "button", html: FOLD_SVG[f.k] + "<span>" + esc(f.n) + "</span>" });
      b.addEventListener("click", function () {
        $$(".fold", folds).forEach(function (x) { x.classList.toggle("on", x === b); });
        desc.textContent = f.d; seenF[f.k] = 1; vib("light");
        var n = Object.keys(seenF).length;
        if (n >= 3) ctx.ready(); else ctx.lock("三种折法都点开看看（" + n + "/3）");
      });
      folds.appendChild(b);
    });
    ctx.lock("三种折法都点开看看（0/3）");
    el.appendChild(card(h("h3", {}, "三种常见折法"), folds, desc, more("月经杯的更多属性", D.GEAR.cup.more)));
  }
  // 抽象方向示意：只有箭头和用品，不画身体
  function pDir(which) {
    return function (el) {
      el.appendChild(say("think", "最关键的一点：方向。不是笔直往上，而是斜着。"));
      var svg = '<svg viewBox="0 0 260 150" role="img" aria-label="方向示意：用品沿着斜向后背的箭头移动；笔直向上的箭头被划掉">' +
        '<text x="22" y="20" font-size="12" fill="#74626a">上</text><text x="206" y="142" font-size="12" fill="#74626a">后背 →</text><text x="4" y="142" font-size="12" fill="#74626a">← 前</text>' +
        '<path d="M60 136V36" stroke="#d6c4c8" stroke-width="3" stroke-dasharray="5 5"/><path d="M52 44l8-10 8 10" fill="none" stroke="#d6c4c8" stroke-width="3"/>' +
        '<path d="M44 70l32 32M76 70l-32 32" stroke="#d24b63" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M110 136 214 32" stroke="#4fb39a" stroke-width="3.5" stroke-dasharray="6 5"/><path d="M200 30h16v16" fill="none" stroke="#4fb39a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<text x="176" y="92" font-size="13" font-weight="700" fill="#2f7d69">斜着 ✓</text>' +
        '<g class="dir-mover"><g transform="rotate(45)"><use href="#i-' + which + '" x="-18" y="-18" width="36" height="36"/></g></g></svg>';
      el.appendChild(card(h("div", { class: "dir", html: svg }),
        h("p", { class: "dir-text" }, which === "tampon" ? "沿着身体的自然角度，向后背方向斜着推入。" : "捏紧折好的杯子，朝后背（尾骨）的方向斜着放入。"),
        h("p", { class: "note", style: "margin-top:6px" }, "找一个让自己放松的姿势：比如坐在马桶上膝盖分开，或一只脚踩在凳子上。紧张的时候肌肉会收紧，深呼吸再慢慢来。")));
    };
  }
  function pOrder(which) {
    return function (el, ctx) {
      var o = D.ORDERS[which], picked = [];
      ctx.lock("把步骤排对就能继续");
      el.appendChild(say("normal", "把打乱的步骤按顺序点进格子里。点错了可以撤回。"));
      var slots = h("ol", { class: "slots", "aria-live": "polite" });
      o.steps.forEach(function () { slots.appendChild(h("li")); });
      var pool = h("div", { class: "pool" });
      var msg = h("div", { "aria-live": "polite" });
      shuffle(o.steps.map(function (s, i) { return { s: s, i: i }; })).forEach(function (it) {
        var b = h("button", { type: "button", html: rich(it.s) });
        b.addEventListener("click", function () { place(it, b); });
        pool.appendChild(b);
      });
      function place(it, b) {
        var li = slots.children[picked.length];
        picked.push({ it: it, b: b }); b.hidden = true;
        li.innerHTML = rich(it.s); li.className = "filled"; vib("light");
        if (picked.length === o.steps.length) check();
      }
      function check() {
        var ok = 0;
        picked.forEach(function (p, n) { var good = p.it.i === n; slots.children[n].classList.add(good ? "right" : "wrong"); if (good) ok++; });
        msg.innerHTML = "";
        if (ok === o.steps.length) { msg.appendChild(say("happy", "全对！顺序已经记在你脑子里啦。", true)); vib("medium"); ctx.ready(); }
        else msg.appendChild(say("think", "对了 " + ok + " 步。红色的位置不对，撤回改一改，或者重来。", true));
      }
      var undo = h("button", { class: "btn small ghost", type: "button" }, "撤回一步");
      undo.addEventListener("click", function () {
        var p = picked.pop(); if (!p) return; p.b.hidden = false; msg.innerHTML = ""; ctx.lock("把步骤排对就能继续");
        Array.prototype.forEach.call(slots.children, function (li, n) { li.classList.remove("right", "wrong"); if (n >= picked.length) { li.innerHTML = ""; li.className = ""; } });
      });
      var reset = h("button", { class: "btn small ghost", type: "button" }, "重来");
      reset.addEventListener("click", function () { el.innerHTML = ""; pOrder(which)(el, ctx); });
      el.appendChild(card(slots, h("p", { class: "note", style: "margin:4px 0 8px" }, "从这里依次点："), pool, h("div", { class: "acts" }, undo, reset), msg));
    };
  }
  function afterCard(which, extra) {
    var o = D.ORDERS[which];
    return card(h("h3", {}, "记住这几点"), h("ul", { class: "keys", html: o.after.map(function (a) { return "<li>" + rich(a) + "</li>"; }).join("") }), extra || null);
  }
  function pTam4(el) {
    el.appendChild(say("wow", "最后这一条一定要记住，它很少见，但很重要。"));
    el.appendChild(afterCard("tampon", h("div", { class: "warnbox", html: '<b class="t">中毒性休克综合征（TSS）</b>' + rich("用棉条期间，如果突然发高烧、呕吐或腹泻、起晒伤一样的皮疹、头晕、肌肉酸痛：立即取出棉条，尽快就医，并告诉医生你在用棉条 [3][8]。") })));
  }
  function pCup4(el) {
    el.appendChild(say("happy", "月经杯照顾得好，可以陪你很久。"));
    el.appendChild(afterCard("cup", more("怎么清洁", [["每次倒完", "用清水冲干净再放回。"], ["经期结束", "按说明书煮沸消毒，晾干，放进透气的收纳袋 [13]。"]])));
  }

  // ---------- 第 6 关 ----------
  function pMyth(el, ctx, i) {
    var m = D.MYTHS[i];
    ctx.lock("先判断一下：真的还是假的？");
    if (i === 0) el.appendChild(say("wow", "这些传言我都听过！看看你能识破几条。"));
    var box = card(h("p", { class: "note", style: "text-align:center" }, "第 " + (i + 1) + " / " + D.MYTHS.length + " 条"), h("p", { class: "q-big" }, m.s));
    var t = h("button", { class: "btn mint", type: "button" }, "真的"), f = h("button", { class: "btn alert", type: "button" }, "假的");
    var duo = h("div", { class: "duo" }, t, f);
    box.appendChild(duo);
    function answer(x) {
      var ok = x === m.a; vib(ok ? "light" : "medium");
      duo.parentNode.removeChild(duo);
      box.appendChild(say(ok ? "happy" : "think", ok ? "答对了！" : "这条很多人都会搞错，没关系。", true));
      box.appendChild(h("div", { class: "verdict", role: "status", html: '<span class="stamp ' + m.a + '">' + (m.a === "t" ? "真的" : "粉碎！") + "</span><p>" + rich(m.why) + "</p>" }));
      ctx.ready();
    }
    t.addEventListener("click", function () { answer("t"); });
    f.addEventListener("click", function () { answer("f"); });
    el.appendChild(box);
  }

  // ---------- 第 7 关 ----------
  function fmt(t) { var hh = Math.floor(t), mm = Math.round((t - hh) * 60); return (hh < 10 ? "0" : "") + hh + ":" + (mm < 10 ? "0" : "") + mm; }
  function hrs(x) { var r = Math.round(x * 10) / 10; return (r % 1 === 0 ? String(r) : r.toFixed(1)) + " 小时"; }
  function pDay(el, ctx) {
    ctx.lock("把这一天过完就能继续");
    el.appendChild(say("think", "经期第二天，量中等。白天用普通吸收量的棉条，你来安排什么时候换。"));
    var box = card(); el.appendChild(box);
    var idx, last, maxGap, over, log;
    function start() { idx = 0; last = 7; maxGap = 0; over = 0; log = [{ t: 7, txt: "起床，放好一支普通吸收量的棉条", ch: true }]; render(); }
    function render() {
      box.innerHTML = "";
      var ev = D.DAY[idx];
      var gap = ev ? ev.t - last : 0;
      box.appendChild(h("div", { class: "day-head" }, h("div", { class: "clock" }, ev ? fmt(ev.t) : "07:00"),
        h("div", { class: "meter" }, h("div", { class: "meter-label" }, h("span", {}, "距离上次换"), h("b", {}, ev ? hrs(gap) : "—")),
          h("div", { class: "meter-bar", role: "img", "aria-label": "已经 " + hrs(gap) + "，上限 8 小时" }, h("i", { class: gap > 8 ? "over" : "", style: "width:" + Math.min(100, gap / 8 * 100) + "%" })),
          h("div", { class: "meter-label" }, h("span", {}, "0"), h("span", {}, "4 小时"), h("span", {}, "8 小时上限")))));
      var tl = h("ol", { class: "timeline" }, log.map(function (l) { return h("li", { class: l.ch ? "ch" : "" }, h("b", {}, fmt(l.t) + " "), l.txt); }));
      if (!ev) { finish(tl); return; }
      var evBox = h("div", { class: "event" }, h("h4", {}, fmt(ev.t) + " " + ev.n), h("p", {}, ev.d));
      var btns = h("div");
      var fb = h("div", { "aria-live": "polite" });
      var nextT = idx + 1 < D.DAY.length ? D.DAY[idx + 1].t : 31;
      var b = function (label, cls, c) { var x = h("button", { class: "btn small " + (cls || ""), type: "button" }, label); x.addEventListener("click", function () { choose(c); }); return x; };
      if (ev.night) { btns.appendChild(b("取出棉条，换夜用卫生巾", "", "pad")); btns.appendChild(b("换一支新棉条睡", "ghost", "tam")); btns.appendChild(b("不换了，直接睡", "ghost", "none")); }
      else if (gap > 8) { evBox.appendChild(h("p", { class: "warnbox" }, "⚠️ 已经 " + hrs(gap) + " 没换了，超过了 8 小时上限！")); btns.appendChild(b("马上换", "", "change")); }
      else { btns.appendChild(b("现在换一支", "", "change")); btns.appendChild(b("先不换", "ghost", "wait")); }
      evBox.appendChild(btns); evBox.appendChild(fb);
      box.appendChild(evBox); box.appendChild(tl);
      function choose(c) {
        btns.parentNode.removeChild(btns);
        var txt, warn = false;
        if (ev.night) {
          maxGap = Math.max(maxGap, gap);
          if (c === "pad") { txt = "完美 ✓ 睡得久，换成夜用卫生巾（或月经裤）最安心。"; log.push({ t: ev.t, txt: "取出棉条，换上夜用卫生巾", ch: true }); }
          else if (c === "tam") { txt = "要小心：到明早 7 点是 8.5 小时，超过了棉条 8 小时的上限。睡得久的晚上，换成卫生巾或月经裤更稳。"; warn = true; over++; maxGap = Math.max(maxGap, 8.5); log.push({ t: ev.t, txt: "换了一支新棉条睡觉（会超过 8 小时）", ch: true }); }
          else { var g2 = gap + 8.5; txt = "不行哦：这支棉条到明早会放 " + hrs(g2) + "，远远超过 8 小时。睡前一定要处理。"; warn = true; over++; maxGap = Math.max(maxGap, g2); log.push({ t: ev.t, txt: "没换就睡了（超过 8 小时）" }); }
          idx = D.DAY.length;
        } else if (c === "change") {
          maxGap = Math.max(maxGap, gap);
          if (gap > 8) { over++; warn = true; txt = "下次早点换。超过 8 小时，TSS 的风险会升高。"; }
          else if (gap >= 4) txt = "时机刚好 ✓ 隔了 " + hrs(gap) + "，在 4–8 小时之间。";
          else txt = "换也可以，只是还早（" + hrs(gap) + "）。棉条还很干的话，取的时候会有点涩；没觉得满可以再等等。";
          log.push({ t: ev.t, txt: ev.n + "，换了一支新的", ch: true }); last = ev.t; idx++;
        } else {
          var willBe = gap + (nextT - ev.t);
          if (willBe > 8) { warn = true; txt = "嗯……下一个能换的时间是 " + fmt(nextT) + "，到时就 " + hrs(willBe) + " 了，会超过 8 小时。要不现在换？"; }
          else txt = gap < 4 ? "好，才 " + hrs(gap) + "，不急。" : "可以，现在 " + hrs(gap) + "，下次能换的时候也还在 8 小时内。";
          log.push({ t: ev.t, txt: ev.n + "，先不换" }); idx++;
        }
        vib(warn ? "medium" : "light");
        fb.appendChild(say(warn ? "wow" : "happy", txt, true));
        var cont = h("button", { class: "btn small", type: "button" }, idx >= D.DAY.length ? "看看今天的总结" : "继续");
        cont.addEventListener("click", render);
        fb.appendChild(cont);
      }
    }
    function finish(tl) {
      var changes = log.filter(function (l) { return l.ch; }).length;
      box.appendChild(h("div", { class: "event", style: over ? "" : "background:#e1f4ee" }, h("h4", {}, over ? "今天有超时，记下来就好" : "今天安排得很稳 ✓"),
        h("p", {}, "一共换了 " + changes + " 次，最长一次隔了 " + hrs(maxGap) + "。")));
      var again = h("button", { class: "btn small ghost", type: "button", style: "margin-top:10px" }, "再过一遍这一天");
      again.addEventListener("click", start);
      box.appendChild(again); box.appendChild(tl);
      ctx.ready();
    }
    start();
  }
  function pTime2(el) {
    el.appendChild(say("normal", "这一关的重点，帮你浓缩成三句。"));
    el.appendChild(card(h("ul", { class: "keys", html: "<li>" + rich("棉条至少每 4–8 小时换一次，最长不超过 8 小时 [1][3]") + "</li><li>" + rich("选够用的最低吸收量 [3]") + "</li><li>睡觉超过 8 小时，换成夜用卫生巾或月经裤</li>" }),
      h("div", { class: "warnbox", html: '<b class="t">出现这些情况，立即取出并就医</b>' + rich("突然高烧、呕吐或腹泻、起晒伤一样的皮疹、头晕、站起来像要晕倒、肌肉酸痛 [3][8]。") })));
  }

  // ---------- 第 8 关 ----------
  var lightOrder = null;
  function pLight(el, ctx, i) {
    if (i === 0 || !lightOrder) lightOrder = shuffle(D.LIGHTS);
    var it = lightOrder[i];
    var L = { ok: "🟢 正常", doc: "🟡 请及时就医", now: "🔴 马上就医" };
    ctx.lock("给这种情况亮个灯");
    if (i === 0) el.appendChild(say("normal", "大部分情况都是正常的。但有些信号，别自己硬扛。给每种情况亮个灯！"));
    var box = card(h("p", { class: "note", style: "text-align:center" }, "情况 " + (i + 1) + " / " + lightOrder.length), h("p", { class: "q-big" }, it.s));
    var trio = h("div", { class: "trio" });
    [["ok", "🟢 正常", "mint"], ["doc", "🟡 看医生", "sun"], ["now", "🔴 马上就医", "alert"]].forEach(function (x) {
      var b = h("button", { class: "btn " + x[2], type: "button", "data-a": x[0] }, x[1]);
      b.addEventListener("click", function () {
        var ok = x[0] === it.a; vib(ok ? "light" : "medium");
        trio.parentNode.removeChild(trio);
        box.appendChild(say(it.a === "now" ? "wow" : ok ? "happy" : "think", ok ? "没错！" : "这里要更小心一点。", true));
        box.appendChild(h("div", { class: "verdict", role: "status", html: "<b>" + (ok ? "答案：" : "应该是：") + L[it.a] + "</b><p>" + rich(it.why) + "</p>" }));
        ctx.ready();
      });
      trio.appendChild(b);
    });
    box.appendChild(trio);
    el.appendChild(box);
  }
  function pDoctorList(el) {
    el.appendChild(say("happy", "这份清单值得截图保存。拿不准的时候，问医生总没错。"));
    el.appendChild(card(h("h3", {}, "出现这些情况，请及时就医"), h("ul", { class: "keys", html: D.DOCTOR.map(function (d) { return "<li>" + rich(d) + "</li>"; }).join("") }),
      h("p", { class: "tip" }, "可以叫上妈妈、姐姐或你信任的大人陪你去。去医院问医生，是很正常的事。")));
  }

  // ---------- 番外：算笔账 ----------
  function pCost(el) {
    el.appendChild(say("normal", "这里不写价格，也不推荐任何产品。想算账的话，填上你自己买到的价格。"));
    var f = function (id, label, ph, val) { return h("label", {}, label, h("input", { id: id, type: "number", inputmode: "decimal", min: "0", step: "any", placeholder: ph || "", value: val || "" })); };
    var calc = h("div", { class: "calc" }, f("c-n", "每次月经大约用几片 / 几支", "例如 20", "20"), f("c-m", "一年来几次月经", "例如 12", "12"),
      f("c-pad", "卫生巾每片（元）", "填价格"), f("c-tam", "棉条每支（元）", "填价格"), f("c-cup", "月经杯一只（元）", "填价格"), f("c-pp", "月经裤一条（元）", "填价格"), f("c-pn", "月经裤备几条", "例如 3", "3"));
    var tb = h("tbody");
    var table = h("table", { class: "cmp" }, h("thead", { html: "<tr><th>装备</th><th>第 1 年</th><th>5 年合计</th><th>垃圾</th><th>需要的条件</th></tr>" }), tb);
    el.appendChild(card(calc, table, h("p", { class: "note", style: "margin-top:10px", html: rich("月经杯和月经裤按 5 年里不换新来算，实际寿命看产品和保养。可重复使用的用品，长期下来花费和垃圾量通常更少 [11]，但需要干净的水来清洗；条件不方便时，一次性用品更省心。舒服、安全、负担得起才重要。") })));
    function num(id) { var v = $("#" + id, el).value.trim(); var n = parseFloat(v); return v === "" || isNaN(n) || n < 0 ? null : n; }
    function run() {
      var per = (num("c-n") || 0) * (num("c-m") || 0);
      var pad = num("c-pad"), tam = num("c-tam"), cup = num("c-cup"), pp = num("c-pp"), pn = num("c-pn") || 0;
      var yuan = function (x) { return x === null ? "填价格后显示" : Math.round(x) + " 元"; };
      var rows = [
        ["卫生巾", pad === null ? null : per * pad, pad === null ? null : per * pad * 5, "每年约 " + Math.round(per) + " 片", "换下来要有垃圾桶"],
        ["卫生棉条", tam === null ? null : per * tam, tam === null ? null : per * tam * 5, "每年约 " + Math.round(per) + " 支", "换之前要洗手"],
        ["月经杯", cup, cup, "几乎没有", "干净的水、能煮沸消毒"],
        ["月经裤", pp === null ? null : pp * pn, pp === null ? null : pp * pn, "几乎没有", "能清洗、晾干"],
      ];
      tb.innerHTML = "";
      rows.forEach(function (r) {
        tb.appendChild(h("tr", {}, h("td", {}, r[0]), h("td", { class: r[1] === null ? "muted" : "num" }, yuan(r[1])), h("td", { class: r[2] === null ? "muted" : "num" }, yuan(r[2])), h("td", {}, r[3]), h("td", {}, r[4])));
      });
    }
    $$("input", calc).forEach(function (i) { i.addEventListener("input", run); });
    run();
  }

  // ---------- 背包 ----------
  function kcard(c, on) {
    var k = h("div", { class: "kcard" + (on ? " on" : ""), style: "--c:" + c.c, "aria-label": on ? "知识卡：" + c.t + "。" + c.line : "未解锁的知识卡" });
    k.innerHTML = '<div class="in"><span class="big" aria-hidden="true">' + (on ? c.big : "?") + "</span><b>" + (on ? esc(c.t) : "未解锁") + "</b>" + (on ? '<span class="ln">' + esc(c.line) + "</span>" : "") + "</div>";
    return k;
  }
  function renderBag(tab) {
    var root = $("#v-bag"); root.innerHTML = "";
    root.appendChild(bar("我的背包", h("span", { class: "right" }, state.cards.length + "/8")));
    var page = h("div", { class: "page" });
    var t1 = h("button", { type: "button" }, "知识卡图鉴"), t2 = h("button", { type: "button" }, "装备道具");
    var content = h("div");
    page.appendChild(h("div", { class: "tabs" }, t1, t2));
    page.appendChild(content);
    function cards() {
      t1.className = "on"; t2.className = ""; content.innerHTML = "";
      content.appendChild(say(state.cards.length === 8 ? "happy" : "normal", state.cards.length === 8 ? "8 张全部收齐！你已经是自己的经期小顾问了。" : "已经收集 " + state.cards.length + " 张。每通过一关，解锁一张。"));
      var grid = h("div", { class: "kgrid" });
      D.CARDS.forEach(function (c) {
        var on = state.cards.indexOf(c.k) >= 0;
        var k = kcard(c, on);
        if (on) {
          var b = h("button", { type: "button", style: "display:block;width:100%;padding:0", "aria-label": "查看知识卡 " + c.t }); b.appendChild(k);
          b.addEventListener("click", function () { var L = levelOf(c.k); openSheet(h("div", { style: "text-align:center" }, h("div", { style: "width:170px;margin:0 auto 10px" }, kcard(c, true)), h("h3", { id: "sheet-title" }, c.t), h("p", {}, c.line), L ? h("p", { class: "note" }, "来自第 " + L.n + " 关「" + L.title + "」") : null)); });
          grid.appendChild(b);
        } else grid.appendChild(k);
      });
      content.appendChild(grid);
      content.appendChild(h("div", { class: "row2" }, isOpen("_card") ? h("button", { class: "btn", type: "button", "data-go": "card" }, "⭐ 生成装备卡") : h("button", { class: "btn", type: "button", disabled: true }, "🔒 8 关通关后解锁装备卡"), h("button", { class: "btn ghost", type: "button", "data-go": "map" }, "去闯关")));
    }
    function gear() {
      t2.className = "on"; t1.className = ""; content.innerHTML = "";
      content.appendChild(say("normal", "五件装备的属性都在这里，点开就能看。"));
      content.appendChild(itemsGrid());
    }
    t1.addEventListener("click", cards); t2.addEventListener("click", gear);
    if (tab === "gear") gear(); else cards();
    root.appendChild(page);
  }

  // ---------- 装备卡 ----------
  function renderCardMaker() {
    var root = $("#v-card"); root.innerHTML = "";
    root.appendChild(bar("我的装备卡"));
    var page = h("div", { class: "page" });
    page.appendChild(say("happy", "选出你的装备组合，做一张 3:4 的小卡片，忘了就翻出来看看。"));
    var picker = h("div", { class: "picker" });
    D.GEAR_ORDER.forEach(function (g) {
      var on = state.picks.indexOf(g) >= 0;
      var c = h("button", { class: "chip" + (on ? " on" : ""), type: "button", "aria-pressed": on ? "true" : "false", html: useIcon(g) + esc(D.GEAR[g].name) });
      c.addEventListener("click", function () {
        var i = state.picks.indexOf(g);
        if (i >= 0) state.picks.splice(i, 1); else state.picks.push(g);
        c.classList.toggle("on", i < 0); c.setAttribute("aria-pressed", i < 0 ? "true" : "false"); save();
      });
      picker.appendChild(c);
    });
    var out = h("div", { class: "card-out" });
    var make = h("button", { class: "btn big", type: "button", style: "width:100%" }, "生成卡片");
    var acts = h("div", { class: "row2", hidden: true });
    var saveBtn = h("button", { class: "btn", type: "button" }, "保存到相册"), noteBtn = h("button", { class: "btn ghost", type: "button" }, "用这张图发笔记");
    acts.appendChild(saveBtn); acts.appendChild(noteBtn);
    var msg = h("p", { class: "note", style: "text-align:center;margin-top:8px", "aria-live": "polite" });
    var url = "";
    make.addEventListener("click", function () {
      var picks = D.GEAR_ORDER.filter(function (g) { return state.picks.indexOf(g) >= 0; });
      if (!picks.length) { toast("先选至少一件装备"); return; }
      make.disabled = true; msg.textContent = "正在生成……";
      drawCard(picks).then(function (u) {
        url = u; make.disabled = false; make.textContent = "重新生成";
        out.innerHTML = ""; out.appendChild(h("img", { src: u, alt: "我的经期装备卡：" + picks.map(function (g) { return D.GEAR[g].name; }).join("、") + "，以及三句提醒", width: "340", height: "453" }));
        acts.hidden = false; msg.textContent = "图片只在你的手机上生成，不会上传。"; vib("medium");
      }, function () { make.disabled = false; msg.textContent = "生成失败了，再试一次？"; });
    });
    saveBtn.addEventListener("click", function () {
      if (!url) return;
      P.saveImage(url).then(function (r) { msg.textContent = r === "ok" ? "已保存到相册 ✓" : r === "unsupported" ? "当前环境不支持保存到相册，可以截图保存。" : "没有保存成功，可能需要允许访问相册。"; });
    });
    noteBtn.addEventListener("click", function () {
      if (!url) return;
      P.postNote({ title: "我的经期装备卡", content: "在「经期小百科」里闯关，收集了 " + state.cards.length + " 张知识卡～", dataUrl: url }).then(function (r) {
        if (r !== "ok") msg.textContent = r === "unsupported" ? "当前环境不支持直接发笔记，可以先保存图片。" : "没能打开发布页，再试一次？";
      });
    });
    page.appendChild(card(h("p", { class: "note" }, "我的装备（可多选）"), picker, make, out, acts, msg));
    root.appendChild(page);
  }
  var F = '"PG Sans", "PingFang SC", "Microsoft YaHei", sans-serif';
  var SVGNS = "xmlns=\"" + "http:" + "//www.w3.org/2000/svg\"";
  function svgImg(src) {
    return new Promise(function (res) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(src); });
  }
  function symbolSrc(id) { var s = document.getElementById("i-" + id); return "<svg " + SVGNS + ' viewBox="' + s.getAttribute("viewBox") + '">' + s.innerHTML + "</svg>"; }
  function guideSrc() { return GUIDE ? GUIDE.svg("happy") : symbolSrc("moon"); } // guide.js 的 SVG 自带 xmlns
  function rr(ctx, x, y, w, hh, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x, y + hh, r); ctx.arcTo(x, y + hh, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function wrapText(ctx, text, x, y, maxW, lh) {
    var line = "", yy = y;
    Array.from(text).forEach(function (ch) { if (ctx.measureText(line + ch).width > maxW && line) { ctx.fillText(line, x, yy); line = ch; yy += lh; } else line += ch; });
    if (line) ctx.fillText(line, x, yy);
    return yy + lh;
  }
  function drawCard(picks) {
    var W = 1080, H = 1440;
    var cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var ctx = cv.getContext("2d");
    var remind = ["选够用的最低吸收量，棉条最长 8 小时", "高烧 + 呕吐 / 皮疹 / 头晕：取出，马上就医", "1–2 小时湿透、超过 7 天、痛到影响上学：请及时就医"];
    var allText = D.CARDS.map(function (c) { return c.t; }).join("") + "未解锁我的经期装备卡记住这三句已收集知识卡经期小百科装备研究所健康科普不替代医生建议0123456789/·" + picks.map(function (g) { return D.GEAR[g].name + D.GEAR[g].card; }).join("") + remind.join("");
    var fontsReady = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('700 60px "PG Sans"', allText), document.fonts.load('400 36px "PG Sans"', allText)]).catch(function () {}) : Promise.resolve();
    return fontsReady.then(function () {
      return Promise.all(picks.map(function (g) { return svgImg(symbolSrc(g)); }).concat([svgImg(guideSrc())]));
    }).then(function (imgs) {
      var guide = imgs.pop();
      ctx.fillStyle = "#fff7f4"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#ffe8df"; ctx.beginPath(); ctx.arc(W - 80, 120, 260, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffe6ec"; ctx.beginPath(); ctx.arc(60, H - 80, 200, 0, Math.PI * 2); ctx.fill();
      if (guide) ctx.drawImage(guide, W - 250, 40, 190, 190);
      ctx.fillStyle = "#3a2a2f"; ctx.font = "700 76px " + F; ctx.textBaseline = "alphabetic";
      ctx.fillText("我的经期装备卡", 80, 152);
      ctx.fillStyle = "#c9506f"; ctx.font = "400 34px " + F;
      ctx.fillText("已收集知识卡 " + state.cards.length + "/8", 84, 226);
      var y = 280, rowH = picks.length > 3 ? 132 : 160;
      picks.forEach(function (g, n) {
        ctx.fillStyle = "#ffffff"; rr(ctx, 70, y, W - 140, rowH - 20, 32); ctx.fill();
        var s = rowH - 50;
        if (imgs[n]) ctx.drawImage(imgs[n], 100, y + (rowH - 20 - s) / 2, s, s);
        ctx.fillStyle = "#3a2a2f"; ctx.font = "700 44px " + F; ctx.fillText(D.GEAR[g].name, 120 + s, y + (rowH - 20) / 2 - 6);
        ctx.fillStyle = "#74626a"; ctx.font = "400 32px " + F; ctx.fillText(D.GEAR[g].card, 120 + s, y + (rowH - 20) / 2 + 40);
        y += rowH;
      });
      y += 16;
      var boxY = y;
      ctx.font = "400 34px " + F;
      var lines = remind.map(function (r) { return Math.max(1, Math.ceil(ctx.measureText(r).width / (W - 276))); });
      var boxH = 130 + lines.reduce(function (a, n) { return a + n * 48 + 18; }, 0) + 10;
      ctx.fillStyle = "#fff0f3"; rr(ctx, 70, boxY, W - 140, boxH, 32); ctx.fill();
      ctx.strokeStyle = "#f6c3cc"; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = "#c9506f"; ctx.font = "700 42px " + F; ctx.fillText("记住这三句", 110, boxY + 70);
      var yy = boxY + 130;
      remind.forEach(function (r, n) {
        ctx.fillStyle = "#ec6f8f"; ctx.beginPath(); ctx.arc(126, yy - 12, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.font = "700 28px " + F; ctx.textAlign = "center"; ctx.fillText(String(n + 1), 126, yy - 2); ctx.textAlign = "left";
        ctx.fillStyle = "#3a2a2f"; ctx.font = "400 34px " + F;
        yy = wrapText(ctx, r, 166, yy, W - 276, 48) + 18;
      });
      var gy = boxY + boxH + 36, room = H - 150 - gy;
      if (room >= 220) {
        var cw = (W - 140 - 60) / 4, ch = Math.min(170, (room - 86) / 2);
        ctx.fillStyle = "#3a2a2f"; ctx.font = "700 36px " + F; ctx.fillText("我的知识卡", 76, gy + 40);
        D.CARDS.forEach(function (c, n) {
          var on = state.cards.indexOf(c.k) >= 0, x = 70 + (n % 4) * (cw + 20), cy = gy + 66 + Math.floor(n / 4) * (ch + 20);
          ctx.fillStyle = on ? "#ffffff" : "#f6ebe7"; rr(ctx, x, cy, cw, ch, 22); ctx.fill();
          if (on) { ctx.fillStyle = c.c; rr(ctx, x, cy, cw, 10, 5); ctx.fill(); }
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.font = "400 " + Math.round(Math.min(52, ch * 0.32)) + "px " + F; ctx.fillStyle = on ? "#3a2a2f" : "#c9b6b9";
          ctx.fillText(on ? c.big : "?", x + cw / 2, cy + 10 + (ch - 10) * 0.36);
          ctx.font = "700 " + (ch < 110 ? 24 : 28) + "px " + F; ctx.fillText(on ? c.t : "未解锁", x + cw / 2, cy + 10 + (ch - 10) * 0.74);
          ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
        });
      }
      ctx.fillStyle = "#74626a"; ctx.font = "400 28px " + F; ctx.textAlign = "center";
      ctx.fillText("经期小百科 · 装备研究所", W / 2, H - 82);
      ctx.fillText("健康科普，不替代医生建议", W / 2, H - 40);
      ctx.textAlign = "left";
      return cv.toDataURL("image/png");
    });
  }

  function homeLabel() {
    var n = LEVELS.filter(function (l) { return l.card && state.done[l.id]; }).length;
    $("#home-go").textContent = n === 0 ? "开始闯关" : n === 8 ? "回到地图" : "继续闯关（" + n + "/8）";
  }

  // ---------- 顶部避让：状态栏、刘海、容器胶囊 ----------
  // 顶栏放在「安全区顶部」与「胶囊 / 顶部按钮底部」中较大者的下方；取不到实测值时用 CSS 里的保守默认值。
  function applyWindowInfo(info) {
    if (!info || !info.safeArea) return false;
    var mb = info.menuButtons || {};
    var vis = function (r) { return r && r.width > 0 && r.height > 0; };
    var rects = vis(mb.capsule) ? [mb.capsule] : [mb.back, mb.me, mb.share].filter(vis);
    var top = rects.reduce(function (t, r) { return Math.max(t, r.bottom); }, info.safeArea.top || 0);
    document.documentElement.style.setProperty("--bar-top", Math.ceil(top + 6) + "px");
    return true;
  }
  if (P && P.inContainer()) {
    applyWindowInfo(P.windowInfoSync());
    var refreshInsets = function () { P.windowInfo().then(applyWindowInfo); };
    refreshInsets();
    window.addEventListener("resize", refreshInsets);
  } else {
    // 普通浏览器（体验 demo）：没有容器胶囊，只避开刘海
    document.documentElement.style.setProperty("--bar-top", "env(safe-area-inset-top, 0px)");
  }

  // ---------- 启动 ----------
  $("#home-guide").innerHTML = guideSvg("happy");
  $("#reset").addEventListener("click", function () {
    if (!window.confirm("清空所有闯关进度和知识卡？")) return;
    state = { done: {}, cards: [], seen: [], picks: ["pad"] }; save(); go("home");
  });
  try { window.history.replaceState({ v: "home" }, ""); } catch (e) { /* 忽略 */ }
  if (P) {
    P.load().then(function (r) {
      storageOk = r.ok;
      var d = r.data;
      if (d && typeof d === "object") {
        if (d.done && typeof d.done === "object") state.done = d.done;
        if (Array.isArray(d.cards)) state.cards = d.cards.filter(function (k) { return !!cardOf(k); });
        if (Array.isArray(d.seen)) state.seen = d.seen;
        if (Array.isArray(d.picks)) state.picks = d.picks;
      }
      if (!storageOk) $("#home-note").textContent = "健康科普，不替代医生建议 · 当前环境无法保存进度，关掉后会从头开始";
      else if (r.data === null) $("#home-note").textContent = "健康科普，不替代医生建议 · 进度读取失败，这次的进度会重新保存";
      homeLabel();
      if (current === "map") renderMap();
    });
  }
})();
