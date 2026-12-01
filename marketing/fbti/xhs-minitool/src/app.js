// FBTI offline mini tool (Xiaohongshu 小工具). No network: no fetch / XHR, everything is in the package.
// Modes: "self" (rate yourself) and "friend" (guess what a friend would pick → the title you'd give them).
(function () {
  "use strict";
  var D = window.FBTI_DATA, S = window.FBTI_SCORE;
  var $ = function (id) { return document.getElementById(id); };
  var state = { mode: "self", nick: "", i: 0, choices: [] };
  var store = { get: function () { try { return JSON.parse(localStorage.getItem("fbti_mt") || "{}"); } catch (e) { return {}; } },
    set: function (v) { try { localStorage.setItem("fbti_mt", JSON.stringify(v)); } catch (e) {} } };

  function show(id) {
    Array.prototype.forEach.call(document.querySelectorAll(".screen"), function (s) { s.classList.toggle("on", s.id === id); });
    window.scrollTo(0, 0);
  }
  function fill(s, v) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; }); }

  // ---------- Home ----------
  function renderLast() {
    var st = store.get(), box = $("last"), html = "";
    if (st.self) html += "<b>上次的自述</b>" + esc(st.self.nick) + " 自认是「" + esc(D.titles[st.self.type][0]) + "」<br>";
    if (st.friends && st.friends.length) html += "<b>你猜过的朋友</b>" + st.friends.map(function (f) { return esc(f.nick) + "：「" + esc(D.titles[f.type][0]) + "」"; }).join("<br>");
    box.innerHTML = html; box.hidden = !html;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-go],[data-back],[data-home],[data-prev]");
    if (!t) return;
    if (t.hasAttribute("data-go")) {
      state.mode = t.getAttribute("data-go");
      $("name-title").textContent = state.mode === "self" ? "先报上你的代号" : "你要猜谁？";
      $("name-hint").textContent = state.mode === "self" ? "会写在你的称号卡上。" : "输入朋友的昵称，接下来猜猜 TA 会怎么选。";
      $("nick").value = state.mode === "self" ? ((store.get().self || {}).nick || "") : "";
      show("s-name"); setTimeout(function () { $("nick").focus(); }, 50);
    } else if (t.hasAttribute("data-back") || t.hasAttribute("data-home")) { renderLast(); show("s-home"); }
    else if (t.hasAttribute("data-prev")) { if (state.i > 0) { state.i--; renderCard(); } else show("s-name"); }
  });

  // ---------- Nickname ----------
  function begin() {
    var n = $("nick").value.replace(/\s+/g, " ").trim().slice(0, 12);
    if (!n) { $("nick").focus(); return; }
    state.nick = n; state.i = 0; state.choices = [];
    renderCard(); show("s-quiz");
  }
  $("name-go").addEventListener("click", begin);
  $("nick").addEventListener("keydown", function (e) { if (e.key === "Enter") begin(); });

  // ---------- Scene cards ----------
  function renderCard() {
    var s = D.scenes[state.i], total = D.scenes.length;
    $("qcount").textContent = (state.i + 1) + " / " + total;
    $("qbar").style.width = Math.round((state.i / total) * 100) + "%";
    $("prompt").textContent = state.mode === "friend" ? fill("你觉得 {n} 会怎么选？", { n: state.nick }) : "";
    $("prompt").hidden = state.mode !== "friend";
    $("stext").textContent = s.text;
    var sc = $("scene"); sc.classList.remove("out", "in"); void sc.offsetWidth; sc.classList.add("in");
    $("opts").innerHTML = s.options.map(function (o, k) {
      return '<button class="opt' + (state.choices[state.i] === k ? " sel" : "") + '" data-k="' + k + '"><b>' + "ABCD"[k] + "</b><span>" + esc(o.t) + "</span></button>";
    }).join("");
  }
  $("opts").addEventListener("click", function (e) {
    var b = e.target.closest(".opt");
    if (!b) return;
    var k = Number(b.getAttribute("data-k"));
    state.choices[state.i] = k;
    Array.prototype.forEach.call($("opts").children, function (x) { x.classList.toggle("sel", x === b); });
    $("scene").classList.add("out");
    setTimeout(function () {
      if (state.i < D.scenes.length - 1) { state.i++; renderCard(); } else finish();
    }, 260);
  });

  // ---------- Result ----------
  var COLORS = ["#F2603E", "#E0548A", "#9A4FD0", "#5B4BDB"];
  var result = null;
  function finish() {
    var pct = S.gameScore(D.scenes, state.choices), type = S.typeOf(pct), t = D.titles[type];
    result = { mode: state.mode, nick: state.nick, type: type, pct: pct };
    var st = store.get();
    if (state.mode === "self") st.self = { nick: state.nick, type: type };
    else st.friends = [{ nick: state.nick, type: type }].concat((st.friends || []).filter(function (f) { return f.nick !== state.nick; })).slice(0, 5);
    store.set(st);
    $("r-lead").textContent = state.mode === "self" ? state.nick + " · 调查局初步认定，你是" : "在你眼里，" + state.nick + " 是";
    $("r-title").textContent = "「" + t[0] + "」";
    $("r-tiles").innerHTML = type.split("").map(function (c, i) { return '<span style="background:' + COLORS[i] + '">' + c + "</span>"; }).join("");
    $("r-roast").textContent = t[1];
    $("r-dims").innerHTML = S.DIMS.map(function (d) {
      return '<div class="dim"><div class="ends"><span>' + d.a + " " + D.dimEnds[d.a] + "</span><span>" + D.dimEnds[d.b] + " " + d.b +
        '</span></div><div class="track"><span class="mark" style="left:' + (100 - pct[d.id]) + '%"></span></div></div>';
    }).join("");
    $("r-tip").textContent = state.mode === "self"
      ? "想知道朋友眼中的你？让朋友也打开这个小工具，点「猜猜我的朋友」并输入「" + state.nick + "」，再对比你们俩的截图。"
      : "把截图发给 " + state.nick + "，让 TA 也测一下自己，看看「你眼中的 TA」和「TA 自认的」一不一样。";
    show("s-result");
  }

  // ---------- Share card (canvas, 1080×1440, no QR / no link) ----------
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
  function draw(c) {
    var t = D.titles[result.type];
    c.fillStyle = "#FBF7F2"; c.fillRect(0, 0, W, H);
    var g1 = c.createRadialGradient(140, 160, 10, 140, 160, 620); g1.addColorStop(0, "rgba(242,96,62,.30)"); g1.addColorStop(1, "rgba(242,96,62,0)"); c.fillStyle = g1; c.fillRect(0, 0, W, H);
    var g2 = c.createRadialGradient(980, 1240, 10, 980, 1240, 700); g2.addColorStop(0, "rgba(91,75,219,.28)"); g2.addColorStop(1, "rgba(91,75,219,0)"); c.fillStyle = g2; c.fillRect(0, 0, W, H);
    // header
    c.fillStyle = "#F2603E"; c.beginPath(); c.arc(88, 98, 18, 0, 7); c.fill();
    c.globalAlpha = .85; c.fillStyle = "#5B4BDB"; c.beginPath(); c.arc(106, 98, 18, 0, 7); c.fill(); c.globalAlpha = 1;
    c.fillStyle = "#1E1B2E"; c.font = font(800, 34); c.textAlign = "left"; c.textBaseline = "middle"; c.fillText("FBTI 2026 年度调查报告", 140, 98); c.textBaseline = "alphabetic";
    c.save(); c.translate(930, 100); c.rotate(.12); c.strokeStyle = "#F2603E"; c.lineWidth = 4; rr(c, -82, -28, 164, 56, 10); c.stroke();
    c.fillStyle = "#F2603E"; c.font = font(800, 24); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("仅供娱乐", 0, 2); c.restore(); c.textBaseline = "alphabetic";
    // lead + title
    c.fillStyle = "#6B6578"; c.font = font(700, 42); c.textAlign = "center";
    c.fillText(result.mode === "self" ? result.nick + " 自认是" : "在我眼里，" + result.nick + " 是", W / 2, 320);
    c.fillStyle = "#1E1B2E";
    var tt = "「" + t[0] + "」", s = fit(c, tt, 900, 120, 64, 940, 2);
    var used = lines(c, tt, W / 2, 320 + s * 1.25, 940, Math.round(s * 1.2)), y = 320 + s * 1.25 + used - s * .2;
    var tw = 110, gap = 16, x0 = (W - (tw * 4 + gap * 3)) / 2;
    for (var i = 0; i < 4; i++) {
      c.fillStyle = COLORS[i]; rr(c, x0 + i * (tw + gap), y + 10, tw, tw, 24); c.fill();
      c.fillStyle = "#fff"; c.font = font(800, 66); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(result.type[i], x0 + i * (tw + gap) + tw / 2, y + 14 + tw / 2);
    }
    c.textBaseline = "alphabetic"; y += tw + 60;
    c.font = font(400, 40); var ls = balanced(c, t[1], 820), bh = ls.length * 58 + 70;
    c.fillStyle = "rgba(255,255,255,.85)"; rr(c, 100, y - 20, W - 200, bh, 32); c.fill();
    c.fillStyle = "#1E1B2E"; c.textAlign = "center"; ls.forEach(function (l, i) { c.fillText(l, W / 2, y + 42 + i * 58); });
    c.fillStyle = "#5B4BDB"; c.font = font(800, 50);
    lines(c, result.mode === "self" ? "你同意吗？来猜猜我是哪种人" : result.nick + "，你同意吗？", W / 2, Math.max(y + bh + 100, 980), 900, 66);
    // footer (no QR, no link)
    var fy = 1170; c.fillStyle = "#fff"; rr(c, 60, fy, W - 120, 200, 36); c.fill();
    c.fillStyle = "#1E1B2E"; c.font = font(800, 46); c.textAlign = "center"; c.fillText("搜一搜「FBTI」", W / 2, fy + 92);
    c.fillStyle = "#6B6578"; c.font = font(400, 30); c.fillText("FBTI 朋友调查局 · 娱乐测试，不具有心理学诊断意义", W / 2, fy + 146);
  }
  $("make-card").addEventListener("click", function () {
    var cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var ctx = cv.getContext("2d");
    var p = document.fonts && document.fonts.load ? Promise.all([document.fonts.load(font(800, 60), "FBTI「」" + D.titles[result.type][0]), document.fonts.load(font(400, 40), D.titles[result.type][1])]).catch(function () {}) : Promise.resolve();
    p.then(function () { draw(ctx); $("card-img").src = cv.toDataURL("image/png"); $("modal").hidden = false; });
  });
  $("close").addEventListener("click", function () { $("modal").hidden = true; });
  $("modal").addEventListener("click", function (e) { if (e.target.id === "modal") $("modal").hidden = true; });

  renderLast();
})();
