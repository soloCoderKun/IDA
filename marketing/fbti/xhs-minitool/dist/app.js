// FBTI offline mini tool (Xiaohongshu 小工具). No network: everything is in the package.
// Two versions: 互动版 "H" (8 scene cards) and 标准版 "B" (32 slider items; friends answer 16, third person).
// Roles: "self" (rate yourself → profile code), "guess" (a friend enters your code → testimony code),
// "friend" (互动版 only: guess a friend without a code), plus "collect" (profile code + testimony codes → report).
(function () {
  "use strict";
  var D = window.FBTI_DATA, S = window.FBTI_SCORE, K = window.FBTI_CODES, P = window.FBTI_PLATFORM;
  var $ = function (id) { return document.getElementById(id); };
  var UNLOCK = 2, HIDDEN_MIN = 3, MODE_NAME = { H: "互动版", B: "标准版" };
  var state = { mode: "H", role: "self", nick: "", me: "", i: 0, answers: [], target: null };

  // ---------- Storage: container Storage when available, otherwise memory only (see platform.js) ----------
  var mem = {}, canSave = false;
  var store = {
    get: function () { return mem; },
    set: function (v) { mem = v; if (canSave) P.save(v).then(function (ok) { if (!ok) toast("没能保存到本机，关掉后可重新粘贴暗号恢复"); }); },
  };

  function show(id) {
    Array.prototype.forEach.call(document.querySelectorAll(".screen"), function (s) { s.classList.toggle("on", s.id === id); });
    window.scrollTo(0, 0);
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); }
  function tier(list, n) { for (var i = 0; i < list.length; i++) if (n <= list[i].max) return list[i]; return list[list.length - 1]; }
  function agent(n) { for (var i = 0; i < D.agentTitles.length; i++) if (n >= D.agentTitles[i].min) return D.agentTitles[i].t; return ""; }
  function mask(s) { return Array.from(s).map(function (ch, i, a) { return i === 0 || i === a.length - 1 ? ch : "▢"; }).join(""); }
  function toast(msg) { var t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(t._h); t._h = setTimeout(function () { t.hidden = true; }, 2200); }
  function hashStr(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }

  // Version-specific helpers
  function qs(mode, role) { return mode === "H" ? D.scenes : role === "self" ? D.selfQ : D.otherQ; }
  function pctOf(mode, role, answers) { return mode === "H" ? S.gameScore(D.scenes, answers) : S.score(qs("B", role), answers); }
  function label(mode, type) { return mode === "H" ? D.titles[type] : D.classicTypes[type]; } // [name, line]
  function named(mode, type) { return mode === "H" ? "「" + D.titles[type][0] + "」" : D.classicTypes[type][0]; }
  function agreeWord(mode) { return mode === "H" ? "默契度" : "吻合度"; }
  function matchOf(mode, profileAnswers, answers) {
    return mode === "H" ? S.matchRate(profileAnswers, answers) : S.classicMatch(pctOf("B", "self", profileAnswers), pctOf("B", "guess", answers));
  }

  // ---------- Home ----------
  function setPick(m) {
    state.mode = m;
    Array.prototype.forEach.call(document.querySelectorAll(".mode"), function (b) { b.classList.toggle("on", b.getAttribute("data-mode") === m); });
    $("go-self").textContent = m === "H" ? "测我自己（互动版 · 8 题）" : "测我自己（标准版 · 32 题）";
    $("go-friend").hidden = m !== "H";
  }
  function renderHome() {
    var st = store.get(), html = "", mine = st.self || {};
    ["H", "B"].forEach(function (m) {
      var me = mine[m]; if (!me) return;
      var rp = (st.reports || {})[me.key] || { testimonies: [] };
      html += "<b>我的" + MODE_NAME[m] + "档案</b>" + esc(me.nick) + " 自认是 " + esc(named(m, me.type)) + " · 已收证词 " + rp.testimonies.length + " 份<br>";
    });
    if (st.friends && st.friends.length) html += "<b>我猜过的朋友</b>" + st.friends.map(function (f) { return esc(f.nick) + "：「" + esc(D.titles[f.type][0]) + "」"; }).join("<br>");
    $("last").innerHTML = html; $("last").hidden = !html;
    setPick(st.pick || state.mode);
    show("s-home");
  }
  $("modes").addEventListener("click", function (e) {
    var b = e.target.closest(".mode"); if (!b) return;
    var st = store.get(); st.pick = b.getAttribute("data-mode"); store.set(st); setPick(st.pick);
  });

  document.addEventListener("click", function (e) {
    var cm = e.target.closest("[data-comment]");
    if (cm) { sendComment(cm.getAttribute("data-comment")); return; }
    var cb = e.target.closest("[data-combo]");
    if (cb) { cb.hidden = true; cb.nextElementSibling.hidden = false; return; }
    var t = e.target.closest("[data-go],[data-back],[data-home],[data-prev]");
    if (!t) return;
    if (t.hasAttribute("data-go")) go(t.getAttribute("data-go"));
    else if (t.hasAttribute("data-back") || t.hasAttribute("data-home")) renderHome();
    else if (t.hasAttribute("data-prev")) { if (state.i > 0) { state.i--; renderQ(); } else if (state.role === "guess") show("s-code"); else show("s-name"); }
  });

  function go(where) {
    if (where === "code") { $("code-in").value = ""; $("code-err").hidden = true; $("masked").hidden = true; $("code-nick").hidden = true; $("code-go").textContent = "验证暗号"; state.target = null; show("s-code"); return; }
    if (where === "collect") { openCollect(); return; }
    state.role = where;
    if (where === "friend") state.mode = "H";
    var me = ((store.get().self || {})[state.mode] || {});
    $("name-title").textContent = where === "self" ? "先报上你的代号" : "你要猜谁？";
    $("name-hint").textContent = where === "self" ? "会写在你的称号卡和" + MODE_NAME[state.mode] + "暗号里，朋友会看到。" : "输入朋友的昵称，接下来猜猜 TA 会怎么选。";
    $("nick").value = where === "self" ? (me.nick || "") : "";
    show("s-name"); setTimeout(function () { $("nick").focus(); }, 50);
  }

  // ---------- Nickname ----------
  function begin() {
    var n = K.trimName($("nick").value).slice(0, 12);
    if (!n) { $("nick").focus(); return; }
    state.nick = n; state.i = 0; state.answers = [];
    renderQ(); show("s-quiz");
  }
  $("name-go").addEventListener("click", begin);
  $("nick").addEventListener("keydown", function (e) { if (e.key === "Enter") begin(); });

  // ---------- Profile code → answer about the owner ----------
  $("code-go").addEventListener("click", function () {
    if (state.target) {
      var myName = K.trimName($("code-nick").value).slice(0, 12);
      if (!myName) { $("code-nick").focus(); toast("先填你的昵称，它会写进证词里"); return; }
      state.role = "guess"; state.mode = state.target.mode; state.me = myName; state.nick = state.target.name || "TA";
      state.i = 0; state.answers = []; renderQ(); show("s-quiz"); return;
    }
    var p = K.readProfile($("code-in").value), err = $("code-err");
    if (p.error) {
      err.textContent = p.error === "kind" ? "这是证词码（ZC- 开头），要交给暗号主人在「收证词」里粘贴。这里要填朋友的档案暗号（FBTI- 开头）。" : "暗号对不上，检查一下有没有漏复制？";
      err.hidden = false; return;
    }
    var own = (store.get().self || {})[p.mode];
    if (own && own.key === p.key) { err.textContent = "这是你自己的暗号，发给朋友吧～"; err.hidden = false; return; }
    err.hidden = true;
    state.target = p; $("code-in").value = p.code;
    var type = S.typeOf(pctOf(p.mode, "self", p.answers)), n = p.mode === "H" ? 8 : 16;
    $("masked").innerHTML = "这是 <b>" + esc(p.name) + "</b> 的" + MODE_NAME[p.mode] + "档案<br>TA 自认是「" + esc(mask(label(p.mode, type)[0])) + "」——答完揭晓";
    $("masked").hidden = false; $("code-nick").hidden = false;
    $("code-go").textContent = p.mode === "H" ? "开始猜（" + n + " 题）" : "开始评价（" + n + " 题）";
  });

  // ---------- Questions ----------
  function renderQ() {
    var list = qs(state.mode, state.role), total = list.length, q = list[state.i], other = state.role !== "self", B = state.mode === "B";
    $("qcount").textContent = (state.i + 1) + " / " + total;
    $("qbar").style.width = Math.round((state.i / total) * 100) + "%";
    $("q-badge").hidden = state.role !== "guess";
    $("q-badge").textContent = "这是 " + state.nick + " 的" + MODE_NAME[state.mode] + "档案";
    $("prompt").textContent = !other ? (B ? "这句话有多符合你？" : "") : B ? "以你对 " + state.nick + " 的了解，这句话有多符合 TA？" : "你觉得 " + state.nick + " 会怎么选？";
    $("prompt").hidden = !$("prompt").textContent;
    $("stext").textContent = B && other ? q.t.replace(/TA/g, state.nick) : q.t;
    var sc = $("scene"); sc.classList.remove("out", "in"); void sc.offsetWidth; sc.classList.add("in");
    $("opts").hidden = B; $("slide").hidden = !B;
    if (B) {
      var v = state.answers[state.i] != null ? state.answers[state.i] : 50;
      $("range").value = v; readout();
      $("next").textContent = state.i === total - 1 ? "完成" : "下一题";
      $("opts").innerHTML = "";
    } else {
      $("opts").innerHTML = q.options.map(function (o, k) {
        return '<button class="opt' + (state.answers[state.i] === k ? " sel" : "") + '" data-k="' + k + '"><b>' + "ABCD"[k] + "</b><span>" + esc(o.t) + "</span></button>";
      }).join("");
    }
  }
  function readout() { $("readout").textContent = D.scale[K.step($("range").value)]; }
  $("range").addEventListener("input", readout);
  $("next").addEventListener("click", function () {
    state.answers[state.i] = K.step($("range").value) * 25;
    advance();
  });
  $("opts").addEventListener("click", function (e) {
    var b = e.target.closest(".opt");
    if (!b) return;
    state.answers[state.i] = Number(b.getAttribute("data-k"));
    Array.prototype.forEach.call($("opts").children, function (x) { x.classList.toggle("sel", x === b); });
    advance();
  });
  function advance() {
    $("scene").classList.add("out");
    setTimeout(function () { if (state.i < qs(state.mode, state.role).length - 1) { state.i++; renderQ(); } else finish(); }, 260);
  }

  // ---------- Dimension bars ----------
  function bars(rows, o) { // rows from S.dims; o: { more, agree, desc, legend:[a,b] }
    var h = o.legend ? '<div class="legend"><span><i style="background:var(--self)"></i>' + o.legend[0] + '</span><span><i style="background:var(--fr)"></i>' + o.legend[1] + "</span></div>" : "";
    return h + rows.map(function (d) {
      var line = d.size < 8 ? fill(o.agree, { a: D.dimEnds[d.a], b: D.dimEnds[d.b] }) : fill(o.more, { pole: D.poles[d.toward], size: d.size });
      var lean = d.friends >= 50 ? d.a : d.b;
      return '<div class="dim"><div class="ends"><span>' + d.a + " " + D.dimEnds[d.a] + "</span><span>" + D.dimEnds[d.b] + " " + d.b + '</span></div>' +
        '<div class="track"><span class="mark s" style="left:' + (100 - d.self) + '%"></span><span class="mark f" style="left:' + (100 - d.friends) + '%"></span></div>' +
        "<p>" + esc(line) + "</p>" + (o.desc && d.size >= 8 ? '<p class="poledesc">' + D.dimEnds[lean] + "：" + esc(D.poleDesc[lean]) + "</p>" : "") + "</div>";
    }).join("");
  }
  function combineBlock(selfPct, otherPct, btn, intro) {
    var c = S.combine(selfPct, otherPct), t = D.classicTypes[c.type];
    var dims = S.DIMS.map(function (d) {
      var v = c.pct[d.id], lean = v >= 50 ? d.a : d.b, strength = v >= 50 ? v : 100 - v;
      return "<li><b>" + D.dimEnds[d.a] + " / " + D.dimEnds[d.b] + "</b> · 综合后偏" + D.poles[lean] + "（" + strength + '%）<br><span class="poledesc">' + esc(D.poleDesc[lean]) + "</span></li>";
    }).join("");
    return '<button class="btn ghost block" data-combo>' + btn + '</button><div class="combo" hidden><p class="kicker">综合评价</p><p class="small muted">' + esc(intro) +
      '</p><p class="small muted" style="margin-top:8px">综合两个视角，最接近的类型是</p><p class="combotype">' + esc(t[0]) + ' <span class="typecode" style="display:inline">' + c.type + '</span></p><p class="small">' + esc(t[1]) +
      "</p><ul>" + dims + '</ul><p class="small muted">综合评价只在你点开时显示，不会保存，也不会发给别人。</p></div>';
  }

  // ---------- Results ----------
  var COLORS = ["#F2603E", "#E0548A", "#9A4FD0", "#5B4BDB"];
  var card = null; // what the "make card" buttons draw
  var last = { profile: null, testimony: null, testimonyFor: "" };
  function finish() {
    if (state.role === "guess") return finishGuess();
    var B = state.mode === "B", pct = pctOf(state.mode, "self", state.answers), type = S.typeOf(pct), t = label(state.mode, type), st = store.get();
    var code = null;
    if (state.role === "self") {
      st.self = st.self || {};
      var prev = st.self[state.mode] || {};
      var same = prev.answers && prev.answers.join(",") === state.answers.join(",") && prev.nick === state.nick;
      code = same && prev.code ? prev.code : K.makeProfile(state.mode, state.answers, state.nick);
      st.self[state.mode] = { nick: state.nick, type: type, answers: state.answers.slice(), code: code, key: K.readProfile(code).key, t: Date.now() };
      last.profile = code;
    } else st.friends = [{ nick: state.nick, type: type }].concat((st.friends || []).filter(function (f) { return f.nick !== state.nick; })).slice(0, 5);
    store.set(st);
    $("r-kicker").textContent = B ? "FBTI 标准版 · 自评结果" : "FBTI 2026 年度调查报告";
    $("r-lead").textContent = state.role === "self" ? (B ? state.nick + " · 你的自评类型是" : state.nick + " · 调查局初步认定，你是") : "在你眼里，" + state.nick + " 是";
    $("r-title").textContent = named(state.mode, type);
    $("r-tiles").innerHTML = type.split("").map(function (c, i) { return '<span style="background:' + COLORS[i] + '">' + c + "</span>"; }).join("");
    $("r-roast").textContent = t[1];
    $("r-codebox").hidden = !code; $("r-code").textContent = code || "";
    $("r-codelabel").textContent = "你的" + MODE_NAME[state.mode] + "档案暗号";
    $("r-dims").innerHTML = S.DIMS.map(function (d) {
      var v = pct[d.id], lean = v >= 50 ? d.a : d.b;
      return '<div class="dim"><div class="ends"><span>' + d.a + " " + D.dimEnds[d.a] + "</span><span>" + D.dimEnds[d.b] + " " + d.b +
        '</span></div><div class="track"><span class="mark" style="left:' + (100 - v) + '%"></span></div>' +
        (B ? "<p>偏" + D.poles[lean] + "（" + (v >= 50 ? v : 100 - v) + '%）</p><p class="poledesc">' + esc(D.poleDesc[lean]) + "</p>" : "") + "</div>";
    }).join("");
    $("r-tip").textContent = state.role === "self"
      ? (B ? "把暗号发给几位信任的朋友，请 TA 们用暗号评价你（16 题），收回 2 份证词就能看到「自评 vs 他评」报告。" : "评论区玩法：把暗号贴在笔记评论区，互相猜对方，看谁最懂谁。")
      : "把截图发给 " + state.nick + "，让 TA 也测一下自己，看看「你眼中的 TA」和「TA 自认的」一不一样。";
    card = { lead: state.role === "self" ? (B ? state.nick + " 的自评类型" : state.nick + " 自认是") : "在我眼里，" + state.nick + " 是", title: named(state.mode, type), type: type, roast: t[1],
      hook: state.role === "self" ? (B ? "你眼中的我也是这样吗？用暗号来评评我" : "你同意吗？用暗号来猜猜我") : state.nick + "，你同意吗？", code: code };
    show("s-result");
  }

  function finishGuess() {
    var tg = state.target, B = tg.mode === "B";
    var ownPct = pctOf(tg.mode, "self", tg.answers), ownType = S.typeOf(ownPct);
    var minePct = pctOf(tg.mode, "guess", state.answers), mineType = S.typeOf(minePct);
    var m = matchOf(tg.mode, tg.answers, state.answers), mt = tier(B ? D.agreeTiers : D.matchTiers, m), ag = agent(m);
    var tcode = K.makeTestimony(tg, state.answers, state.me);
    last.testimony = tcode; last.testimonyFor = state.nick;
    $("g-kicker").textContent = B ? "评价已完成 · 证词已生成" : "证词已生成 🕵️";
    $("g-label").textContent = B ? "你的评价与 " + state.nick + " 自评的吻合度" : "你和 " + state.nick + " 的默契度";
    $("g-match").innerHTML = m + "<small>%</small>"; $("g-tier").textContent = mt.t[0]; $("g-tiertext").textContent = mt.t[1];
    $("g-agentbox").hidden = B; $("g-agent").textContent = ag;
    $("g-ownl").textContent = B ? state.nick + " 的自评" : state.nick + " 自认是";
    $("g-minel").textContent = "你眼中的 " + state.nick;
    $("g-own").textContent = named(tg.mode, ownType); $("g-mine").textContent = named(tg.mode, mineType);
    $("g-ownt").textContent = B ? ownType : ""; $("g-minet").textContent = B ? mineType : "";
    $("g-dims").hidden = !B; $("g-combine").hidden = !B;
    if (B) {
      $("g-dims").innerHTML = "<h3>你的评价与 TA 自评的差异</h3>" + bars(S.dims(ownPct, minePct), {
        legend: ["TA 的自评", "你的评价"], desc: true,
        more: "你觉得 TA 比 TA 自己认为的更{pole}（相差 {size}%）", agree: "在「{a} / {b}」上，你的看法与 TA 的自评基本一致",
      }) + '<p class="small muted">你看到的是 TA 的自评与你的评价的对比；TA 那边会看到你的名字和你的评价结果。</p>';
      $("g-combine").innerHTML = combineBlock(ownPct, minePct, "✨ 生成你们俩的综合评价", "把 " + state.nick + " 的自评和你的评价各按一半合在一起，看看综合两个视角后的 " + state.nick + "。");
    }
    $("g-code").textContent = tcode;
    $("make-agent").textContent = B ? "生成评价卡" : "生成探员卡";
    card = B
      ? { lead: "我眼中的 " + state.nick, title: label("B", mineType)[0], type: mineType, roast: "和 TA 自评的吻合度 " + m + "% · " + mt.t[0] + "\nTA 的自评：" + label("B", ownType)[0] + "（" + ownType + "）", hook: "你眼中的 TA 又是什么样？", code: null }
      : { lead: "我是 " + state.nick + " 的", title: "「" + ag + "」", type: null, roast: "默契度 " + m + "% · " + mt.t[0] + "\n我给 TA 贴的称号：「" + D.titles[mineType][0] + "」", hook: "你们谁比我更懂 TA？", code: null };
    show("s-guessed");
    if (m >= (B ? 85 : 88)) setTimeout(function () {
      queueAch([{ kind: "soul", badge: "💞", title: "灵魂复印件", sub: (B ? "吻合度 " : "默契度 ") + m + "%",
        body: "你对 " + state.nick + " 的了解，几乎和 TA 对自己的了解一样。这种朋友，一个人一辈子也遇不到几个。",
        card: { lead: "成就解锁 · 我和 " + state.nick, title: "「灵魂复印件」", type: null, roast: (B ? "评价吻合度 " : "默契度 ") + m + "%\n我眼中的 TA，就是 TA 眼中的自己", hook: "你也来猜猜 TA？", code: null } }]);
    }, 500);
  }

  // ---------- Collect testimonies / view a report ----------
  var current = null; // decoded profile being viewed
  var lastReport = null; // facts of the report on screen (for achievements)
  function openCollect() {
    var mine = store.get().self || {}, own = ["H", "B"].filter(function (m) { return mine[m]; });
    own.sort(function (a, b) { return (mine[b].t || 0) - (mine[a].t || 0); });
    $("p-mine").innerHTML = own.length > 1 ? own.map(function (m) { return '<button class="btn mini" data-own="' + m + '">我的' + MODE_NAME[m] + "暗号</button>"; }).join("") : "";
    $("p-in").value = own.length ? mine[own[0]].code : "";
    $("p-err").hidden = true; openProfile(); show("s-collect");
  }
  $("p-mine").addEventListener("click", function (e) {
    var b = e.target.closest("[data-own]"); if (!b) return;
    $("p-in").value = store.get().self[b.getAttribute("data-own")].code; openProfile();
  });
  function openProfile() {
    var raw = $("p-in").value.trim(), p = K.readProfile(raw);
    $("c-report").hidden = true;
    if (p.error) {
      current = null; $("c-box").hidden = true; card = null;
      $("p-err").textContent = p.error === "kind" ? "这是证词码（ZC- 开头）。请先在这里粘贴档案暗号（FBTI- 开头），再在第 ② 步粘贴证词码。" : "暗号对不上，检查一下有没有漏复制？";
      $("p-err").hidden = !raw; return;
    }
    $("p-err").hidden = true; $("c-box").hidden = false; current = p; $("t-in").value = ""; $("t-err").hidden = true;
    $("c-badge").textContent = "这是 " + p.name + " 的" + MODE_NAME[p.mode] + "档案";
    $("t-in").placeholder = "ZC-" + p.mode + "-XXXX-XXXX-…";
    renderCollect();
  }
  $("p-in").addEventListener("input", openProfile);
  function renderCollect() {
    var st = store.get(), p = current, B = p.mode === "B", rp = ((st.reports || {})[p.key]) || { testimonies: [] }, list = rp.testimonies, n = list.length;
    var selfPct = pctOf(p.mode, "self", p.answers), selfType = S.typeOf(selfPct);
    $("c-count").textContent = "「" + p.name + "」已收到 " + n + " 份证词" + (n < UNLOCK ? "，再收 " + (UNLOCK - n) + " 份就能揭晓" + (B ? "「朋友眼中的你」和差异指数。" : "「朋友认证称号」和滤镜指数。") : "。");
    $("c-list").innerHTML = list.map(function (t) {
      var ty = S.typeOf(pctOf(p.mode, "guess", t.answers));
      return "<li><b>" + esc(t.name) + " 的证词</b>：" + (B ? "认为你是「" + esc(label("B", ty)[0]) + "」" + ty : "认证你是「" + esc(D.titles[ty][0]) + "」") + "，" + agreeWord(p.mode) + " " + matchOf(p.mode, p.answers, t.answers) + "%</li>";
    }).join("");
    $("c-report").hidden = n < UNLOCK;
    lastReport = { key: p.key, mode: p.mode, name: p.name, n: n, selfType: selfType };
    if (n < UNLOCK) { card = null; return; }
    var pcts = list.map(function (t) { return pctOf(p.mode, "guess", t.answers); });
    var avg = S.average(pcts), frType = S.typeOf(avg);
    var filter = S.round5(S.filterIndex(selfPct, avg)), ft = tier(B ? D.gapTiers : D.filterTiers, filter);
    var matches = list.map(function (t) { return matchOf(p.mode, p.answers, t.answers); });
    var am = Math.round(matches.reduce(function (a, b) { return a + b; }, 0) / matches.length), mt = tier(B ? D.agreeTiers : D.matchTiers, am);
    $("c-kicker").textContent = B ? "评估报告" : "调查报告";
    $("c-selfl").textContent = B ? "自评" : "我以为自己是"; $("c-frl").textContent = B ? "朋友眼中" : "朋友认证";
    $("c-self").textContent = label(p.mode, selfType)[0]; $("c-selft").textContent = selfType;
    $("c-fr").textContent = label(p.mode, frType)[0]; $("c-frt").textContent = frType;
    $("c-ftitle").textContent = B ? "自评与他评的差异指数" : "自我滤镜厚度";
    $("c-mtitle").textContent = B ? "朋友评价与自评的平均吻合度" : "朋友平均默契度";
    $("c-filter").innerHTML = filter + "<small>%</small>"; $("c-ftier").textContent = ft.t[0]; $("c-ftext").textContent = ft.t[1];
    $("c-match").innerHTML = am + "<small>%</small>"; $("c-mtier").textContent = mt.t[0]; $("c-mtext").textContent = mt.t[1];
    var hid = S.hiddenId(n, HIDDEN_MIN, filter, pcts.map(S.typeOf)), h = hid && D.hidden[hid];
    $("c-hidden").hidden = !h; if (h) { $("c-hname").textContent = "「" + h[0] + "」"; $("c-htext").textContent = h[1]; }
    $("c-hnext").textContent = n < HIDDEN_MIN ? "再收 " + (HIDDEN_MIN - n) + " 份证词，有机会解锁隐藏称号。" : "";
    $("c-quote").textContent = "“" + D.quotes[hashStr(p.key) % D.quotes.length] + "”";
    $("c-head").hidden = $("c-dims").hidden = $("c-read").hidden = $("c-combine").hidden = !B;
    if (B) {
      var rows = S.dims(selfPct, avg), nm = function (ty) { return D.classicTypes[ty][0]; };
      if (frType === selfType) $("c-head").textContent = "你的自评与朋友们的评价一致，都是 " + selfType + "（" + nm(selfType) + "）。你对自己的认识与外界对你的印象高度吻合。";
      else {
        var top = rows.slice().sort(function (x, y) { return y.size - x.size; })[0];
        $("c-head").textContent = "你的自评为 " + selfType + "（" + nm(selfType) + "），而朋友们眼中的你更接近 " + frType + "（" + nm(frType) + "）。差异最大的是「" + D.dimEnds[top.a] + " / " + D.dimEnds[top.b] + "」维度：朋友觉得你比你以为的更" + D.poles[top.toward] + " " + top.size + "%。";
      }
      $("c-dims").innerHTML = "<h3>各维度对比</h3>" + bars(rows, { legend: ["我", "朋友"], desc: true, more: "朋友觉得你比你以为的更{pole} {size}%", agree: "在「{a} / {b}」上，朋友和你看法基本一致" }) +
        '<p class="small muted">每一行比较你的自评（橙色）与朋友的平均评价（紫色），下面是朋友更倾向的一侧的含义。</p>';
      $("c-read").innerHTML = "<p><b>你的自评：" + selfType + "（" + esc(nm(selfType)) + "）</b><br>" + esc(D.classicTypes[selfType][1]) + "</p>" +
        (frType !== selfType ? "<p><b>朋友眼中：" + frType + "（" + esc(nm(frType)) + "）</b><br>" + esc(D.classicTypes[frType][1]) + "</p>" : "");
      $("c-combine").innerHTML = combineBlock(selfPct, avg, "✨ 生成综合评价", "把你的自评和朋友们的平均评价各按一半合在一起。研究发现，自评和他评结合起来，往往比任何一方单独看都更全面。");
    }
    var best = list.map(function (t, i) { return { name: t.name, m: matches[i] }; }).sort(function (a, b) { return b.m - a.m; })[0];
    lastReport = { key: p.key, mode: p.mode, name: p.name, n: n, selfType: selfType, frType: frType, filter: filter, hidden: h, best: best, am: am };
    card = B
      ? { lead: "朋友眼中的 " + p.name, title: label("B", frType)[0], type: frType, roast: "自评：" + label("B", selfType)[0] + "（" + selfType + "）\n差异指数 " + filter + "% · " + ft.t[0] + "\n朋友平均吻合度 " + am + "%", hook: h ? "🏅 隐藏称号「" + h[0] + "」" : "基于 " + n + " 位朋友的评价", code: null }
      : { lead: "朋友认证 " + p.name + " 是", title: "「" + D.titles[frType][0] + "」", type: frType, roast: "我以为自己是「" + D.titles[selfType][0] + "」\n自我滤镜厚度 " + filter + "% · " + ft.t[0] + "\n默契王：" + best.name + " " + best.m + "%", hook: h ? "🏅 隐藏称号「" + h[0] + "」" : "基于 " + n + " 份朋友证词", code: null };
    // Extra pictures for a note (postNote takes 1–18 images): how I see myself, plus the hidden title if any.
    card.extras = [{ lead: p.name + (B ? " 的自评类型" : " 自认是"), title: named(p.mode, selfType), type: selfType, roast: label(p.mode, selfType)[1], hook: selfType === frType ? "朋友也这么觉得！" : "可朋友眼中的我是另一个样子……", code: null }];
    if (h) card.extras.push({ lead: "隐藏称号解锁 · " + p.name, title: "「" + h[0] + "」", type: null, roast: h[1], hook: "基于 " + n + " 份朋友证词", code: null });
    card.note = (B ? "朋友眼中的我是「" + label("B", frType)[0] + "」（" + frType + "），我的自评是「" + label("B", selfType)[0] + "」（" + selfType + "）。差异指数 " + filter + "%。"
      : "朋友认证我是「" + D.titles[frType][0] + "」，可我一直以为自己是「" + D.titles[selfType][0] + "」😂 自我滤镜厚度 " + filter + "%（" + ft.t[0] + "）。") +
      "\n" + n + " 位朋友交了证词，" + (B ? "平均吻合度 " : "默契王是 " + best.name + "，平均默契度 ") + am + "%。" + (h ? "\n还解锁了隐藏称号「" + h[0] + "」！" : "") +
      "\n你在朋友眼里又是什么样？打开笔记里的小工具测一测～";
  }
  $("t-go").addEventListener("click", function () {
    var err = $("t-err");
    if (!current) return;
    var r = K.readTestimony(current, $("t-in").value);
    if (r.error) {
      err.textContent = r.error === "kind" ? "这是档案暗号，不是证词码。证词码以 ZC- 开头，是朋友答完后发给你的。"
        : r.error === "mode" ? "这是" + MODE_NAME[r.mode] + "的证词码，填不进" + MODE_NAME[current.mode] + "档案。请让朋友用这个" + MODE_NAME[current.mode] + "暗号（FBTI-" + current.mode + "-…）重新答一次。"
        : "证词码对不上：可能漏复制了，或者它不是交给这个暗号的。";
      err.hidden = false; return;
    }
    var st = store.get(); st.reports = st.reports || {};
    var rp = st.reports[current.key] = st.reports[current.key] || { testimonies: [] };
    if (rp.testimonies.some(function (t) { return t.key === r.key; })) { err.textContent = "这份证词已经收过了。"; err.hidden = false; return; }
    var i = rp.testimonies.findIndex(function (t) { return t.name === r.name; }), msg;
    var added = i < 0;
    if (!added) { rp.testimonies[i] = { key: r.key, name: r.name, answers: r.answers }; msg = "已更新 " + r.name + " 的证词"; }
    else { rp.testimonies.push({ key: r.key, name: r.name, answers: r.answers }); msg = "收到 " + r.name + " 的证词（第 " + rp.testimonies.length + " 份）"; }
    store.set(st); err.hidden = true; $("t-in").value = ""; renderCollect();
    if (!(added && ownerAchievements(r.name))) toast(msg);
  });

  // ---------- Send a code to the comment editor (clipboard is disabled in the container) ----------
  function selectText(el) { try { var r = document.createRange(); r.selectNodeContents(el); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); } catch (e) {} }
  function sendComment(kind) {
    var isP = kind === "profile", code = isP ? last.profile : last.testimony, el = $(isP ? "r-code" : "g-code");
    if (!code) return;
    var mode = code.split("-")[1];
    var text = isP
      ? "我的 FBTI " + MODE_NAME[mode] + "暗号👇\n" + code + "\n打开这篇笔记的小工具，点「我有暗号，来猜 TA」粘贴进去，" + (mode === "H" ? "猜猜我会怎么选～" : "评评我是什么样的人～")
      : "给 " + last.testimonyFor + " 的证词码👇\n" + code + "\n（" + last.testimonyFor + "：打开小工具点「收证词 · 看报告」粘贴）";
    P.canComment().then(function (ok) {
      if (!ok) { selectText(el); toast("当前环境不能直接发评论：暗号已选中，请手动复制"); return; }
      if (!window.confirm("小工具会关闭并打开评论区，" + (isP ? "暗号" : "证词码") + "已经写进评论框，发出后朋友就能复制。继续吗？")) return;
      var img = isP && card && card.code === code ? renderCard(card) : Promise.resolve(null);
      img.then(function (dataUrl) { return P.comment({ content: text, dataUrl: dataUrl }); }).then(function (r) {
        if (r !== "ok") { selectText(el); toast("没能打开评论区：暗号已选中，请手动复制"); }
      });
    });
  }

  // ---------- Share cards (canvas, 1080×1440, no QR / no link) ----------
  var W = 1080, H = 1440;
  function font(w, s) { return w + " " + s + 'px "Inter", "Noto Sans SC", "PingFang SC", sans-serif'; }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function wrap(c, text, maxW) {
    var tokens = text.match(/[　-鿿＀-￯぀-ヿ]|[^\s　-鿿＀-￯぀-ヿ]+|\s+/g) || [], lines = [], line = "";
    tokens.forEach(function (tok) {
      var test = line + tok;
      if (c.measureText(test).width > maxW && line.trim()) {
        if (/^[、。，！？：；）」』…,.!?:;)]/.test(tok)) { line += tok; return; }
        lines.push(line.trim()); line = tok.trim() ? tok : "";
      } else line = test;
    });
    if (line.trim()) lines.push(line.trim());
    return lines;
  }
  function balanced(c, text, maxW) {
    var n = wrap(c, text, maxW).length;
    if (n < 2) return wrap(c, text, maxW);
    var lo = maxW * 0.4, hi = maxW;
    for (var i = 0; i < 14; i++) { var mid = (lo + hi) / 2; if (wrap(c, text, mid).length > n) lo = mid; else hi = mid; }
    return wrap(c, text, hi + 1);
  }
  function lines(c, text, x, y, maxW, lh) { c.textAlign = "center"; var ls = balanced(c, text, maxW); ls.forEach(function (l, i) { c.fillText(l, x, y + i * lh); }); return ls.length * lh; }
  function fit(c, text, w, max, min, maxW, maxLines) { for (var s = max; s > min; s -= 4) { c.font = font(w, s); if (wrap(c, text, maxW).length <= maxLines) return s; } c.font = font(w, min); return min; }
  function layout(c, k, tmax, rs) {
    var s = fit(c, k.title, 900, tmax, 56, 940, 2);
    var tl = balanced(c, k.title, 940).length, y = 320 + s * 1.25 + tl * Math.round(s * 1.2) - s * .2;
    var y0 = y; y += k.type ? 170 : 40;
    var rl = Math.round(rs * 1.45); c.font = font(400, rs);
    var ls = []; k.roast.split("\n").forEach(function (p) { ls = ls.concat(balanced(c, p, 820)); });
    var bh = ls.length * rl + 60, hy = Math.max(y + bh + 70, 900);
    c.font = font(800, 50); var hl = balanced(c, k.hook, 900).length;
    return { s: s, y: y0, rs: rs, rl: rl, ls: ls, bh: bh, hy: hy, end: hy + (hl - 1) * 66 + 20 };
  }
  function draw(c, k) {
    c.fillStyle = "#FBF7F2"; c.fillRect(0, 0, W, H);
    var g1 = c.createRadialGradient(140, 160, 10, 140, 160, 620); g1.addColorStop(0, "rgba(242,96,62,.30)"); g1.addColorStop(1, "rgba(242,96,62,0)"); c.fillStyle = g1; c.fillRect(0, 0, W, H);
    var g2 = c.createRadialGradient(980, 1240, 10, 980, 1240, 700); g2.addColorStop(0, "rgba(91,75,219,.28)"); g2.addColorStop(1, "rgba(91,75,219,0)"); c.fillStyle = g2; c.fillRect(0, 0, W, H);
    c.fillStyle = "#F2603E"; c.beginPath(); c.arc(88, 98, 18, 0, 7); c.fill();
    c.globalAlpha = .85; c.fillStyle = "#5B4BDB"; c.beginPath(); c.arc(106, 98, 18, 0, 7); c.fill(); c.globalAlpha = 1;
    c.fillStyle = "#1E1B2E"; c.font = font(800, 34); c.textAlign = "left"; c.textBaseline = "middle"; c.fillText("FBTI 2026 年度调查报告", 140, 98); c.textBaseline = "alphabetic";
    c.save(); c.translate(930, 100); c.rotate(.12); c.strokeStyle = "#F2603E"; c.lineWidth = 4; rr(c, -82, -28, 164, 56, 10); c.stroke();
    c.fillStyle = "#F2603E"; c.font = font(800, 24); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("仅供娱乐", 0, 2); c.restore(); c.textBaseline = "alphabetic";
    c.fillStyle = "#6B6578"; c.font = font(700, 42); c.textAlign = "center"; c.fillText(k.lead, W / 2, 320);
    c.fillStyle = "#1E1B2E";
    // Pick the largest title / text sizes whose stack (title, type tiles, text box, hook) ends above the footer.
    var L = null, tries = [[120, 40], [104, 36], [96, 34], [84, 32], [72, 30], [64, 28]];
    for (var ti = 0; ti < tries.length; ti++) { L = layout(c, k, tries[ti][0], tries[ti][1]); if (L.end <= 1140) break; }
    c.fillStyle = "#1E1B2E"; c.font = font(900, L.s); lines(c, k.title, W / 2, 320 + L.s * 1.25, 940, Math.round(L.s * 1.2));
    var y = L.y;
    if (k.type) {
      var tw = 110, gap = 16, x0 = (W - (tw * 4 + gap * 3)) / 2;
      for (var i = 0; i < 4; i++) {
        c.fillStyle = COLORS[i]; rr(c, x0 + i * (tw + gap), y + 10, tw, tw, 24); c.fill();
        c.fillStyle = "#fff"; c.font = font(800, 66); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(k.type[i], x0 + i * (tw + gap) + tw / 2, y + 14 + tw / 2);
      }
      c.textBaseline = "alphabetic"; y += tw + 60;
    } else y += 40;
    c.fillStyle = "rgba(255,255,255,.85)"; rr(c, 100, y - 20, W - 200, L.bh, 32); c.fill();
    c.font = font(400, L.rs); c.fillStyle = "#1E1B2E"; c.textAlign = "center"; L.ls.forEach(function (l, i) { c.fillText(l, W / 2, y + 22 + L.rs + i * L.rl); });
    c.fillStyle = "#5B4BDB"; c.font = font(800, 50); lines(c, k.hook, W / 2, L.hy, 900, 66);
    var fy = 1170; c.fillStyle = "#fff"; rr(c, 60, fy, W - 120, 200, 36); c.fill();
    c.fillStyle = "#1E1B2E"; c.textAlign = "center";
    if (k.code) {
      c.font = font(700, 28); c.fillText("我的档案暗号（打开 FBTI 小工具，用暗号来" + (k.code.indexOf("FBTI-B") === 0 ? "评我）" : "猜我）"), W / 2, fy + 48);
      var cs = fit(c, k.code, 800, 46, 22, 940, 3), cl = wrap(c, k.code.replace(/-/g, "- ").trim(), 940).map(function (l) { return l.replace(/- /g, "-"); });
      c.font = font(800, cs); cl.forEach(function (l, i) { c.fillText(l, W / 2, fy + 100 + i * cs * 1.2); });
    }
    else { c.font = font(800, 46); c.fillText("搜一搜「FBTI」", W / 2, fy + 92); c.fillStyle = "#6B6578"; c.font = font(400, 30); c.fillText("FBTI 朋友调查局 · 娱乐测试，不具有心理学诊断意义", W / 2, fy + 146); }
  }
  function renderCard(k) {
    var cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var ctx = cv.getContext("2d"), txt = [k.lead, k.title, k.roast, k.hook, k.code || ""].join("");
    var p = document.fonts && document.fonts.load ? Promise.all([document.fonts.load(font(800, 60), txt), document.fonts.load(font(400, 40), txt), document.fonts.load(font(700, 40), txt)]).catch(function () {}) : Promise.resolve();
    return p.then(function () { draw(ctx, k); return cv.toDataURL("image/png"); });
  }
  var shown = null; // { dataUrl, card }
  function makeCard() {
    if (!card) return;
    var k = card;
    renderCard(k).then(function (url) { shown = { dataUrl: url, card: k }; $("card-img").src = url; $("modal-hint").textContent = "保存或直接发笔记，记得带上 #FBTI"; $("modal").hidden = false; });
  }
  ["make-card", "make-agent", "make-report"].forEach(function (id) { $(id).addEventListener("click", makeCard); });
  $("save-img").addEventListener("click", function () {
    if (!shown) return;
    P.saveImage(shown.dataUrl).then(function (r) {
      $("modal-hint").textContent = r === "ok" ? "已保存到相册 ✅" : r === "unsupported" ? "当前环境不支持保存图片，可以截图保存。" : "保存失败（可能没有相册权限），可以截图保存。";
    });
  });
  $("post-note").addEventListener("click", function () {
    if (!shown) return;
    var k = shown.card;
    var text = (k.note || "我的 FBTI 结果🕵️ " + k.lead + " " + k.title + "\n你们觉得准吗？") + (k.code ? "\n我的暗号：" + k.code + "\n打开笔记里的小工具，用暗号来" + (k.code.indexOf("FBTI-B") === 0 ? "评评我" : "猜猜我") + "～" : "") + "\n#FBTI #朋友眼中的我 #人格测试";
    var extras = (k.extras || []).slice(0, 17);
    $("modal-hint").textContent = extras.length ? "正在准备 " + (extras.length + 1) + " 张图…" : "正在打开发布页…";
    extras.reduce(function (pr, x) { return pr.then(function (urls) { return renderCard(x).then(function (u) { return urls.concat(u); }); }); }, Promise.resolve([shown.dataUrl]))
      .then(function (urls) { return P.postNote({ title: "FBTI 朋友调查局", content: text, dataUrls: urls }); })
      .then(function (r) {
        $("modal-hint").textContent = r === "ok" ? "已打开发布页，编辑后就能发布" : r === "unsupported" ? "当前环境不能直接发笔记，可以截图后去发布。" : "没能打开发布页，可以截图后去发布。";
      });
  });
  $("close").addEventListener("click", function () { $("modal").hidden = true; if (achQueue.length) nextAch(); });
  $("modal").addEventListener("click", function (e) { if (e.target.id === "modal") $("modal").hidden = true; });

  // ---------- Achievements (reward animations, each shown once per profile) ----------
  var achQueue = [], achCard = null;
  function ownerAchievements(friendName) {
    var R = lastReport; if (!R) return false;
    var st = store.get(); st.ach = st.ach || {}; var done = st.ach[R.key] = st.ach[R.key] || {}, list = [];
    var nm = function (ty) { return label(R.mode, ty)[0]; };
    if (R.n >= 1 && !done.first) { done.first = 1; list.push({ kind: "first", badge: "🕵️", title: "第一位证人", sub: friendName + " 交来了第一份证词",
      body: "案子正式立案！再收 " + Math.max(0, UNLOCK - R.n) + " 份，就能揭晓朋友眼中的「" + R.name + "」。", stamp: "已立案",
      card: { lead: "成就解锁 · " + R.name, title: "「第一位证人」", type: null, roast: friendName + " 交来了第一份证词\n真相还差 " + Math.max(0, UNLOCK - R.n) + " 份", hook: "下一个证人是你吗？", code: null } }); }
    if (R.n >= UNLOCK && R.frType && !done.unlock) {
      done.unlock = 1;
      var diff = 0; for (var i = 0; i < 4; i++) if (R.selfType[i] !== R.frType[i]) diff++;
      list.push({ kind: "unlock", badge: "🔓", title: "真相解锁", sub: diff ? "你和朋友眼中的你，差了 " + diff + " 个字母！" : "完全一致！你在朋友眼里就是你以为的样子",
        flip: { a: [nm(R.selfType), R.selfType], b: [nm(R.frType), R.frType], diff: diff },
        body: diff ? "大多数人都以为自己被看得很清楚。其实你在朋友眼里，有一部分是你自己没注意到的样子。" : "表里如一，罕见！你的自我滤镜几乎是透明的。",
        card: { lead: "成就解锁 · " + R.name, title: "「真相解锁」", type: R.frType, roast: "我以为自己是：" + nm(R.selfType) + "（" + R.selfType + "）\n朋友眼中的我：" + nm(R.frType) + "（" + R.frType + "）" + (diff ? "\n差了 " + diff + " 个字母" : "\n完全一致"), hook: "你在朋友眼里是什么样？", code: null } });
      if (R.filter >= 55) list.push({ kind: "contrast", badge: "🎭", title: "反差之王", sub: (R.mode === "B" ? "差异指数 " : "自我滤镜厚度 ") + R.filter + "%",
        body: "你以为的你和朋友眼中的你，几乎是两个人。去问问朋友：TA 们到底看到了什么？",
        card: { lead: "成就解锁 · " + R.name, title: "「反差之王」", type: null, roast: (R.mode === "B" ? "差异指数 " : "自我滤镜厚度 ") + R.filter + "%\n我以为的我 ≠ 朋友眼中的我", hook: "你的反差有多大？", code: null } });
    }
    if (R.hidden && !done.hidden) { done.hidden = 1; list.push({ kind: "hidden", badge: "🏅", title: R.hidden[0], sub: "隐藏称号解锁", body: R.hidden[1],
      card: { lead: "隐藏称号解锁 · " + R.name, title: "「" + R.hidden[0] + "」", type: null, roast: R.hidden[1], hook: "基于 " + R.n + " 份朋友证词", code: null } }); }
    if (!list.length) return false;
    store.set(st); queueAch(list); return true;
  }
  function queueAch(list) { achQueue = achQueue.concat(list); if ($("ach").hidden) nextAch(); }
  function confetti(box) {
    var colors = ["#F2603E", "#E0548A", "#9A4FD0", "#5B4BDB", "#FFC145"], html = "";
    for (var i = 0; i < 36; i++) html += '<i style="left:' + Math.round(Math.random() * 100) + "%;background:" + colors[i % 5] + ";animation-delay:" + (Math.random() * .5).toFixed(2) + "s;animation-duration:" + (1.6 + Math.random() * 1.2).toFixed(2) + "s;transform:rotate(" + Math.round(Math.random() * 360) + 'deg)"></i>';
    box.innerHTML = html;
  }
  function nextAch() {
    var a = achQueue.shift(), el = $("ach");
    if (!a) { el.hidden = true; return; }
    achCard = a.card;
    el.className = "ach k-" + a.kind; el.hidden = false;
    $("ach-badge").textContent = a.badge; $("ach-title").textContent = a.title; $("ach-sub").textContent = a.sub; $("ach-body").textContent = a.body;
    $("ach-stamp").hidden = !a.stamp; $("ach-stamp").textContent = a.stamp || "";
    $("ach-flip").hidden = !a.flip;
    if (a.flip) {
      $("ach-a").innerHTML = "<small>我以为的我</small><b>" + esc(a.flip.a[0]) + "</b><span>" + a.flip.a[1] + "</span>";
      $("ach-b").innerHTML = "<small>朋友眼中的我</small><b>" + esc(a.flip.b[0]) + "</b><span>" + a.flip.b[1].split("").map(function (c, i) { return a.flip.a[1][i] !== c ? "<em>" + c + "</em>" : c; }).join("") + "</span>";
    }
    confetti($("ach-confetti"));
    void el.offsetWidth; el.classList.add("go");
    $("ach-next").textContent = achQueue.length ? "下一个成就 ›" : "太好了";
  }
  $("ach-next").addEventListener("click", nextAch);
  $("ach-card").addEventListener("click", function () { if (achCard) { card = achCard; $("ach").hidden = true; makeCard(); } });

  // ---------- Opening animation (mirror vs friends) ----------
  var introTimers = [];
  function playIntro() {
    var el = $("intro"), steps = ["s1", "s2", "s3", "s4", "s5"], at = [0, 1500, 3000, 4700, 6600];
    introTimers.forEach(clearTimeout); introTimers = [];
    el.className = "intro"; el.hidden = false;
    steps.forEach(function (c, i) { introTimers.push(setTimeout(function () { el.className = "intro " + c; }, at[i] + 60)); });
  }
  function closeIntro() {
    var el = $("intro");
    introTimers.forEach(clearTimeout); introTimers = [];
    el.classList.add("out");
    setTimeout(function () { el.hidden = true; el.className = "intro"; }, 450);
    var st = store.get(); if (!st.introSeen) { st.introSeen = 1; store.set(st); }
  }
  $("intro-skip").addEventListener("click", closeIntro);
  $("intro-go").addEventListener("click", closeIntro);
  $("why").addEventListener("click", playIntro);

  // ---------- Start ----------
  setPick("H");
  P.load().then(function (r) {
    mem = r.data || {}; canSave = r.ok;
    $("store-note").hidden = r.ok;
    if (document.querySelector("#s-home.on")) renderHome();
    if (!mem.introSeen) playIntro();
  });
})();
