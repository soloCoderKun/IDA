// FBTI offline mini tool (Xiaohongshu 小工具). No network: no fetch / XHR, everything is in the package.
// Modes: "self" (rate yourself → profile code), "guess" (a friend enters your code and guesses → testimony code),
// "friend" (guess a friend without a code), and "collect" (you enter testimony codes → report, all local).
(function () {
  "use strict";
  var D = window.FBTI_DATA, S = window.FBTI_SCORE, K = window.FBTI_CODES;
  var $ = function (id) { return document.getElementById(id); };
  var UNLOCK = 2, HIDDEN_MIN = 3;
  var state = { mode: "self", nick: "", i: 0, choices: [], target: null };
  var store = { get: function () { try { return JSON.parse(localStorage.getItem("fbti_mt") || "{}"); } catch (e) { return {}; } },
    set: function (v) { try { localStorage.setItem("fbti_mt", JSON.stringify(v)); } catch (e) {} } };

  function show(id) {
    Array.prototype.forEach.call(document.querySelectorAll(".screen"), function (s) { s.classList.toggle("on", s.id === id); });
    window.scrollTo(0, 0);
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function tier(list, n) { for (var i = 0; i < list.length; i++) if (n <= list[i].max) return list[i]; return list[list.length - 1]; }
  function agent(n) { for (var i = 0; i < D.agentTitles.length; i++) if (n >= D.agentTitles[i].min) return D.agentTitles[i].t; return ""; }
  function mask(s) { return Array.from(s).map(function (ch, i, a) { return i === 0 || i === a.length - 1 ? ch : "▢"; }).join(""); }
  function toast(msg) { var t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(t._h); t._h = setTimeout(function () { t.hidden = true; }, 1800); }
  function copyText(text) {
    var ok = false;
    try {
      var ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); ok = document.execCommand("copy"); document.body.removeChild(ta);
    } catch (e) {}
    if (!ok && navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast("已复制 " + text); }, function () { toast("长按暗号即可复制"); });
    else toast(ok ? "已复制 " + text : "长按暗号即可复制");
  }

  // ---------- Home ----------
  function renderHome() {
    var st = store.get(), html = "";
    if (st.self) { var rp = (st.reports || {})[st.self.key] || { testimonies: [] }; html += "<b>我的档案</b>" + esc(st.self.nick) + " 自认是「" + esc(D.titles[st.self.type][0]) + "」 · 已收证词 " + rp.testimonies.length + " 份<br>"; }
    if (st.friends && st.friends.length) html += "<b>我猜过的朋友</b>" + st.friends.map(function (f) { return esc(f.nick) + "：「" + esc(D.titles[f.type][0]) + "」"; }).join("<br>");
    $("last").innerHTML = html; $("last").hidden = !html;
    show("s-home");
  }

  document.addEventListener("click", function (e) {
    var cp = e.target.closest("[data-copy]");
    if (cp) { copyText($(cp.getAttribute("data-copy")).textContent); return; }
    var t = e.target.closest("[data-go],[data-back],[data-home],[data-prev]");
    if (!t) return;
    if (t.hasAttribute("data-go")) go(t.getAttribute("data-go"));
    else if (t.hasAttribute("data-back") || t.hasAttribute("data-home")) renderHome();
    else if (t.hasAttribute("data-prev")) { if (state.i > 0) { state.i--; renderCard(); } else if (state.mode === "guess") show("s-code"); else show("s-name"); }
  });

  function go(where) {
    if (where === "code") { $("code-in").value = ""; $("code-err").hidden = true; $("masked").hidden = true; $("code-nick").hidden = true; $("code-go").textContent = "验证暗号"; state.target = null; show("s-code"); return; }
    if (where === "collect") { var me = store.get().self; $("p-in").value = me && me.code ? me.code : ""; $("p-err").hidden = true; openProfile(true); show("s-collect"); return; }
    state.mode = where;
    $("name-title").textContent = where === "self" ? "先报上你的代号" : "你要猜谁？";
    $("name-hint").textContent = where === "self" ? "会写在你的称号卡上。" : "输入朋友的昵称，接下来猜猜 TA 会怎么选。";
    $("nick").value = where === "self" ? ((store.get().self || {}).nick || "") : "";
    show("s-name"); setTimeout(function () { $("nick").focus(); }, 50);
  }

  // ---------- Nickname ----------
  function begin() {
    var n = $("nick").value.replace(/\s+/g, " ").trim().slice(0, 12);
    if (!n) { $("nick").focus(); return; }
    state.nick = n; state.i = 0; state.choices = [];
    renderCard(); show("s-quiz");
  }
  $("name-go").addEventListener("click", begin);
  $("nick").addEventListener("keydown", function (e) { if (e.key === "Enter") begin(); });

  // ---------- Profile code → guess ----------
  $("code-go").addEventListener("click", function () {
    if (state.target) {
      var myName = K.trimName($("code-nick").value).slice(0, 12);
      if (!myName) { $("code-nick").focus(); toast("先填你的昵称，它会写进证词里"); return; }
      state.mode = "guess"; state.me = myName; state.nick = state.target.name || "TA";
      state.i = 0; state.choices = []; renderCard(); show("s-quiz"); return;
    }
    var p = K.readProfile($("code-in").value);
    if (!p) { $("code-err").hidden = false; return; }
    var own = (store.get().self || {}).key;
    if (own && own === p.key) { $("code-err").textContent = "这是你自己的暗号，发给朋友吧～"; $("code-err").hidden = false; return; }
    $("code-err").hidden = true;
    state.target = p; $("code-in").value = p.code;
    var type = S.typeOf(S.gameScore(D.scenes, p.choices));
    $("masked").textContent = "「" + p.name + "」自认是「" + mask(D.titles[type][0]) + "」——猜完揭晓";
    $("masked").hidden = false; $("code-nick").hidden = false; $("code-go").textContent = "开始猜（8 题）";
  });

  // ---------- Scene cards ----------
  function renderCard() {
    var s = D.scenes[state.i], total = D.scenes.length, other = state.mode === "friend" || state.mode === "guess";
    $("qcount").textContent = (state.i + 1) + " / " + total;
    $("qbar").style.width = Math.round((state.i / total) * 100) + "%";
    $("prompt").textContent = other ? "你觉得 " + state.nick + " 会怎么选？" : "";
    $("prompt").hidden = !other;
    $("stext").textContent = s.text;
    var sc = $("scene"); sc.classList.remove("out", "in"); void sc.offsetWidth; sc.classList.add("in");
    $("opts").innerHTML = s.options.map(function (o, k) {
      return '<button class="opt' + (state.choices[state.i] === k ? " sel" : "") + '" data-k="' + k + '"><b>' + "ABCD"[k] + "</b><span>" + esc(o.t) + "</span></button>";
    }).join("");
  }
  $("opts").addEventListener("click", function (e) {
    var b = e.target.closest(".opt");
    if (!b) return;
    state.choices[state.i] = Number(b.getAttribute("data-k"));
    Array.prototype.forEach.call($("opts").children, function (x) { x.classList.toggle("sel", x === b); });
    $("scene").classList.add("out");
    setTimeout(function () { if (state.i < D.scenes.length - 1) { state.i++; renderCard(); } else finish(); }, 260);
  });

  // ---------- Results ----------
  var COLORS = ["#F2603E", "#E0548A", "#9A4FD0", "#5B4BDB"];
  var card = null; // what the "make card" buttons draw
  function finish() {
    var pct = S.gameScore(D.scenes, state.choices), type = S.typeOf(pct), t = D.titles[type], st = store.get();
    if (state.mode === "guess") return finishGuess(pct, type);
    var code = null;
    if (state.mode === "self") {
      var prev = st.self || {};
      var same = prev.choices && prev.choices.join("") === state.choices.join("") && prev.nick === state.nick;
      code = same && prev.code ? prev.code : K.makeProfile(state.choices, state.nick);
      st.self = { nick: state.nick, type: type, pct: pct, choices: state.choices.slice(), code: code, key: K.readProfile(code).key };
    } else st.friends = [{ nick: state.nick, type: type }].concat((st.friends || []).filter(function (f) { return f.nick !== state.nick; })).slice(0, 5);
    store.set(st);
    $("r-lead").textContent = state.mode === "self" ? state.nick + " · 调查局初步认定，你是" : "在你眼里，" + state.nick + " 是";
    $("r-title").textContent = "「" + t[0] + "」";
    $("r-tiles").innerHTML = type.split("").map(function (c, i) { return '<span style="background:' + COLORS[i] + '">' + c + "</span>"; }).join("");
    $("r-roast").textContent = t[1];
    $("r-codebox").hidden = !code; $("r-code").textContent = code || "";
    $("r-dims").innerHTML = S.DIMS.map(function (d) {
      return '<div class="dim"><div class="ends"><span>' + d.a + " " + D.dimEnds[d.a] + "</span><span>" + D.dimEnds[d.b] + " " + d.b +
        '</span></div><div class="track"><span class="mark" style="left:' + (100 - pct[d.id]) + '%"></span></div></div>';
    }).join("");
    $("r-tip").textContent = state.mode === "self"
      ? "评论区玩法：把暗号贴在笔记评论区，互相猜对方，看谁最懂谁。"
      : "把截图发给 " + state.nick + "，让 TA 也测一下自己，看看「你眼中的 TA」和「TA 自认的」一不一样。";
    card = { lead: state.mode === "self" ? state.nick + " 自认是" : "在我眼里，" + state.nick + " 是", title: t[0], type: type, roast: t[1],
      hook: state.mode === "self" ? "你同意吗？用暗号来猜猜我" : state.nick + "，你同意吗？", code: code };
    show("s-result");
  }

  function finishGuess(pct, type) {
    var tg = state.target, ownType = S.typeOf(S.gameScore(D.scenes, tg.choices));
    var m = S.matchRate(tg.choices, state.choices), mt = tier(D.matchTiers, m), ag = agent(m);
    var tcode = K.makeTestimony(tg, state.choices, state.me);
    $("g-label").textContent = "你和 " + state.nick + " 的默契度";
    $("g-match").innerHTML = m + "<small>%</small>"; $("g-tier").textContent = mt.t[0]; $("g-tiertext").textContent = mt.t[1];
    $("g-agent").textContent = ag;
    $("g-ownl").textContent = state.nick + " 自认是";
    $("g-own").textContent = "「" + D.titles[ownType][0] + "」"; $("g-mine").textContent = "「" + D.titles[type][0] + "」";
    $("g-code").textContent = tcode;
    card = { lead: "我是 " + state.nick + " 的", title: ag, type: null,
      roast: "默契度 " + m + "% · " + mt.t[0] + "\n我给 TA 贴的称号：「" + D.titles[type][0] + "」", hook: "你们谁比我更懂 TA？", code: null };
    show("s-guessed");
  }

  // ---------- Collect testimonies / view a report (profile code + testimony codes) ----------
  var current = null; // decoded profile being viewed
  function openProfile(quiet) {
    var p = K.readProfile($("p-in").value);
    $("c-box").hidden = !p; $("c-report").hidden = true;
    if (!p) { current = null; if (!quiet || $("p-in").value.trim()) $("p-err").hidden = !$("p-in").value.trim(); return; }
    $("p-err").hidden = true; current = p; $("t-in").value = ""; $("t-err").hidden = true;
    renderCollect();
  }
  $("p-in").addEventListener("input", function () { openProfile(true); });
  function renderCollect() {
    var st = store.get(), p = current, rp = ((st.reports || {})[p.key]) || { testimonies: [] }, list = rp.testimonies, n = list.length;
    var selfPct = S.gameScore(D.scenes, p.choices), selfType = S.typeOf(selfPct);
    $("c-count").textContent = "「" + p.name + "」已收到 " + n + " 份证词" + (n < UNLOCK ? "，再收 " + (UNLOCK - n) + " 份就能揭晓「朋友认证称号」和滤镜指数。" : "。");
    $("c-list").innerHTML = list.map(function (t) {
      var ty = S.typeOf(S.gameScore(D.scenes, t.guesses));
      return "<li><b>" + esc(t.name) + " 的证词</b>：认证你是「" + esc(D.titles[ty][0]) + "」，默契度 " + S.matchRate(p.choices, t.guesses) + "%</li>";
    }).join("");
    $("c-report").hidden = n < UNLOCK;
    if (n < UNLOCK) { card = null; return; }
    var pcts = list.map(function (t) { return S.gameScore(D.scenes, t.guesses); });
    var avg = S.average(pcts), frType = S.typeOf(avg);
    var filter = S.round5(S.filterIndex(selfPct, avg)), ft = tier(D.filterTiers, filter);
    var matches = list.map(function (t) { return S.matchRate(p.choices, t.guesses); });
    var am = Math.round(matches.reduce(function (a, b) { return a + b; }, 0) / matches.length), mt = tier(D.matchTiers, am);
    $("c-self").textContent = D.titles[selfType][0]; $("c-selft").textContent = selfType;
    $("c-fr").textContent = D.titles[frType][0]; $("c-frt").textContent = frType;
    $("c-filter").innerHTML = filter + "<small>%</small>"; $("c-ftier").textContent = ft.t[0]; $("c-ftext").textContent = ft.t[1];
    $("c-match").innerHTML = am + "<small>%</small>"; $("c-mtier").textContent = mt.t[0];
    var hid = S.hiddenId(n, HIDDEN_MIN, filter, pcts.map(S.typeOf)), h = hid && D.hidden[hid];
    $("c-hidden").hidden = !h; if (h) { $("c-hname").textContent = "「" + h[0] + "」"; $("c-htext").textContent = h[1]; }
    $("c-hnext").textContent = n < HIDDEN_MIN ? "再收 " + (HIDDEN_MIN - n) + " 份证词，有机会解锁隐藏称号。" : "";
    var best = list.map(function (t, i) { return { name: t.name, m: matches[i] }; }).sort(function (a, b) { return b.m - a.m; })[0];
    card = { lead: "朋友认证 " + p.name + " 是", title: D.titles[frType][0], type: frType,
      roast: "我以为自己是「" + D.titles[selfType][0] + "」\n自我滤镜厚度 " + filter + "% · " + ft.t[0] + "\n默契王：" + best.name + " " + best.m + "%",
      hook: h ? "🏅 隐藏称号「" + h[0] + "」" : "基于 " + n + " 份朋友证词", code: null };
  }
  $("t-go").addEventListener("click", function () {
    var err = $("t-err");
    if (!current) return;
    var r = K.readTestimony(current, $("t-in").value);
    if (!r) { err.textContent = "证词码对不上：可能漏复制了，或者它不是交给这个暗号的。"; err.hidden = false; return; }
    var st = store.get(); st.reports = st.reports || {};
    var rp = st.reports[current.key] = st.reports[current.key] || { testimonies: [] };
    if (rp.testimonies.some(function (t) { return t.key === r.key; })) { err.textContent = "这份证词已经收过了。"; err.hidden = false; return; }
    var i = rp.testimonies.findIndex(function (t) { return t.name === r.name; }), msg;
    if (i >= 0) { rp.testimonies[i] = { key: r.key, name: r.name, guesses: r.guesses }; msg = "已更新 " + r.name + " 的证词"; }
    else { rp.testimonies.push({ key: r.key, name: r.name, guesses: r.guesses }); msg = "收到 " + r.name + " 的证词（第 " + rp.testimonies.length + " 份）"; }
    store.set(st); err.hidden = true; $("t-in").value = ""; renderCollect(); toast(msg);
  });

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
    var tt = "「" + k.title + "」", s = fit(c, tt, 900, 120, 60, 940, 2);
    var used = lines(c, tt, W / 2, 320 + s * 1.25, 940, Math.round(s * 1.2)), y = 320 + s * 1.25 + used - s * .2;
    if (k.type) {
      var tw = 110, gap = 16, x0 = (W - (tw * 4 + gap * 3)) / 2;
      for (var i = 0; i < 4; i++) {
        c.fillStyle = COLORS[i]; rr(c, x0 + i * (tw + gap), y + 10, tw, tw, 24); c.fill();
        c.fillStyle = "#fff"; c.font = font(800, 66); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(k.type[i], x0 + i * (tw + gap) + tw / 2, y + 14 + tw / 2);
      }
      c.textBaseline = "alphabetic"; y += tw + 60;
    } else y += 40;
    c.font = font(400, 40);
    var ls = []; k.roast.split("\n").forEach(function (p) { ls = ls.concat(balanced(c, p, 820)); });
    var bh = ls.length * 58 + 70;
    c.fillStyle = "rgba(255,255,255,.85)"; rr(c, 100, y - 20, W - 200, bh, 32); c.fill();
    c.fillStyle = "#1E1B2E"; c.textAlign = "center"; ls.forEach(function (l, i) { c.fillText(l, W / 2, y + 42 + i * 58); });
    c.fillStyle = "#5B4BDB"; c.font = font(800, 50); lines(c, k.hook, W / 2, Math.max(y + bh + 100, 980), 900, 66);
    var fy = 1170; c.fillStyle = "#fff"; rr(c, 60, fy, W - 120, 200, 36); c.fill();
    c.fillStyle = "#1E1B2E"; c.textAlign = "center";
    if (k.code) {
      c.font = font(700, 28); c.fillText("我的档案暗号（在小红书搜「FBTI」，用暗号来猜我）", W / 2, fy + 48);
      var cs = fit(c, k.code, 800, 46, 22, 940, 3), cl = wrap(c, k.code.replace(/-/g, "- ").trim(), 940).map(function (l) { return l.replace(/- /g, "-"); });
      c.font = font(800, cs); cl.forEach(function (l, i) { c.fillText(l, W / 2, fy + 100 + i * cs * 1.2); });
    }
    else { c.font = font(800, 46); c.fillText("搜一搜「FBTI」", W / 2, fy + 92); c.fillStyle = "#6B6578"; c.font = font(400, 30); c.fillText("FBTI 朋友调查局 · 娱乐测试，不具有心理学诊断意义", W / 2, fy + 146); }
  }
  function makeCard() {
    if (!card) return;
    var cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var ctx = cv.getContext("2d"), txt = [card.lead, card.title, card.roast, card.hook, card.code || ""].join("");
    var p = document.fonts && document.fonts.load ? Promise.all([document.fonts.load(font(800, 60), txt), document.fonts.load(font(400, 40), txt), document.fonts.load(font(700, 40), txt)]).catch(function () {}) : Promise.resolve();
    p.then(function () { draw(ctx, card); $("card-img").src = cv.toDataURL("image/png"); $("modal").hidden = false; });
  }
  ["make-card", "make-agent", "make-report"].forEach(function (id) { $(id).addEventListener("click", makeCard); });
  $("close").addEventListener("click", function () { $("modal").hidden = true; });
  $("modal").addEventListener("click", function (e) { if (e.target.id === "modal") $("modal").hidden = true; });

  renderHome();
})();
