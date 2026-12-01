// Browser script (served at /app.js, imported by the Worker as text). No dependencies.
// 1) quiz stepper  2) copy / share  3) share images drawn on <canvas>  4) small usage beacons.
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var dataEl = $("#fr-data");
  var D = dataEl ? JSON.parse(dataEl.textContent) : {};

  function ev(name) {
    try {
      var body = new URLSearchParams({ e: name });
      if (navigator.sendBeacon) navigator.sendBeacon("/api/ev", body);
      else fetch("/api/ev", { method: "POST", body: body, keepalive: true });
    } catch (e) {}
  }
  function toast(msg) {
    var t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.classList.remove("on"); }, 1600);
  }
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (ok) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta); ok();
    });
  }

  // ---------- Quiz ----------
  var form = $("form[data-quiz]");
  if (form) {
    form.classList.add("js");
    var steps = $$(".step", form);
    var total = steps.length;
    var cur = 0;
    var bar = $(".bar i", form);
    var pick = Number(form.dataset.pick || 3);
    var err = $(".error", form);
    // If the server sent us back with an error, start on the first unanswered step.
    function show(i, push) {
      cur = Math.max(0, Math.min(total - 1, i));
      steps.forEach(function (s, k) { s.classList.toggle("on", k === cur); });
      if (bar) bar.style.width = Math.round((cur / (total - 1)) * 100) + "%";
      if (push !== false) try { history.pushState({ step: cur }, ""); } catch (e) {}
      var first = steps[cur].querySelector("input:checked") || steps[cur].querySelector("input:not([type=hidden])");
      window.scrollTo(0, 0);
      if (first && cur > 0) first.focus({ preventScroll: true });
    }
    try { history.replaceState({ step: 0 }, ""); } catch (e) {}
    window.addEventListener("popstate", function (e) { if (e.state && typeof e.state.step === "number") show(e.state.step, false); });
    function introOk() {
      var intro = steps[0];
      var nick = intro.querySelector("input[name=nickname]");
      if (nick) { if (!nick.value.trim()) { nick.focus(); nick.reportValidity && nick.reportValidity(); return false; } }
      var need = intro.dataset.need;
      if (need && !intro.querySelector("input[name=" + need + "]:checked")) {
        var r = intro.querySelector("input[name=" + need + "]");
        r && r.reportValidity && r.reportValidity();
        return false;
      }
      return true;
    }
    form.addEventListener("click", function (e) {
      var t = e.target.closest("[data-next],[data-back]");
      if (!t) return;
      e.preventDefault();
      if (t.hasAttribute("data-next")) { if (cur === 0 && !introOk()) return; show(cur + 1); }
      else history.length > 1 ? history.back() : show(cur - 1);
    });
    form.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.target.name === "nickname") { e.preventDefault(); if (introOk()) show(1); }
    });
    form.addEventListener("change", function (e) {
      var el = e.target;
      if (el.type === "radio" && /^q\d+$/.test(el.name)) {
        setTimeout(function () { if (steps[cur].contains(el)) show(cur + 1); }, 220);
      }
      if (el.name === "adj") updateAdj();
    });
    var count = $("[data-adjcount]", form);
    var countTpl = count ? count.textContent.replace(/\d+(?=\s*\/)/, "{k}") : "";
    var submit = $("[data-submit]", form);
    function updateAdj() {
      var boxes = $$("input[name=adj]", form);
      var k = boxes.filter(function (b) { return b.checked; }).length;
      boxes.forEach(function (b) { b.disabled = !b.checked && k >= pick; });
      if (count) count.textContent = countTpl.replace("{k}", k);
      if (submit) submit.disabled = k !== pick;
    }
    updateAdj();
    form.addEventListener("submit", function (e) {
      if (!introOk()) { e.preventDefault(); show(0); return; }
      for (var i = 1; i < total - 1; i++) {
        if (!steps[i].querySelector("input:checked")) { e.preventDefault(); show(i); return; }
      }
      if (submit) { submit.disabled = true; }
    });
    if (err) {
      for (var i = 1; i < total; i++) if (!steps[i].querySelector("input:checked")) { show(i, false); break; }
    }
  }

  // ---------- Copy / share ----------
  document.addEventListener("click", function (e) {
    var c = e.target.closest("[data-copy]");
    if (c) {
      copy(c.getAttribute("data-copy")).then(function () {
        toast(D.copied || "✓");
        c.classList.add("done");
      });
      if (c.dataset.ev) ev(c.dataset.ev);
    }
    if (e.target.closest("[data-share]")) {
      ev("share_click");
      if (navigator.share) navigator.share({ title: D.shareTitle, text: D.shareText, url: D.inviteUrl }).catch(function () {});
      else copy(D.shareText + " " + D.inviteUrl).then(function () { toast(D.copied); });
    }
    var cardBtn = e.target.closest("[data-card]");
    if (cardBtn) makeCard(cardBtn.dataset.card);
    if (e.target.closest("[data-close]") || e.target.id === "cardModal") $("#cardModal").classList.remove("on");
  });
  $$("form[data-confirm]").forEach(function (f) {
    f.addEventListener("submit", function (e) { if (!confirm(f.dataset.confirm)) e.preventDefault(); });
  });

  // ---------- Share images ----------
  var W = 1080, H = 1440;
  var C = { bg: "#FBF7F2", ink: "#1E1B2E", muted: "#6B6578", self: "#F2603E", selfSoft: "#FFE6DE", fr: "#5B4BDB", frSoft: "#E7E4FF", line: "#ECE5DA" };
  function cjkFamily() { return D.lang === "ja" ? '"Noto Sans JP"' : D.lang === "zh" ? '"Noto Sans SC"' : '"Noto Sans JP", "Noto Sans SC"'; }
  function font(weight, size) { return weight + " " + size + 'px "Inter", ' + cjkFamily() + ", sans-serif"; }
  function loadFonts(texts) {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var all = texts.join("");
    return Promise.all([
      document.fonts.load(font(800, 100), "ENFPISTJ0123456789"),
      document.fonts.load(font(700, 60), all),
      document.fonts.load(font(400, 40), all),
    ]).catch(function () {});
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  // Line breaking that works for CJK (per character, no closing punctuation at line start) and Latin (per word).
  function wrap(ctx, text, maxW) {
    var tokens = text.match(/[\u3000-\u9fff\uff00-\uffef\u3040-\u30ff]|[^\s\u3000-\u9fff\uff00-\uffef\u3040-\u30ff]+|\s+/g) || [];
    var lines = [], line = "";
    tokens.forEach(function (tok) {
      var test = line + tok;
      if (ctx.measureText(test).width > maxW && line.trim()) {
        if (/^[、。，！？：；）」』…,.!?:;)]/.test(tok)) { line += tok; return; }
        lines.push(line.trim()); line = tok.trim() ? tok : "";
      } else line = test;
    });
    if (line.trim()) lines.push(line.trim());
    return lines;
  }
  // Same number of lines, but as even as possible (no lonely last character).
  function balanced(ctx, text, maxW) {
    var n = wrap(ctx, text, maxW).length;
    if (n < 2) return wrap(ctx, text, maxW);
    var lo = maxW * 0.4, hi = maxW;
    for (var i = 0; i < 14; i++) { var mid = (lo + hi) / 2; if (wrap(ctx, text, mid).length > n) lo = mid; else hi = mid; }
    return wrap(ctx, text, hi + 1);
  }
  function textLines(ctx, text, x, y, maxW, lh, align) {
    ctx.textAlign = align || "center";
    var lines = (align || "center") === "center" ? balanced(ctx, text, maxW) : wrap(ctx, text, maxW);
    lines.forEach(function (l, i) { ctx.fillText(l, x, y + i * lh); });
    return lines.length * lh;
  }
  function background(ctx) {
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    var g1 = ctx.createRadialGradient(140, 160, 10, 140, 160, 620);
    g1.addColorStop(0, "rgba(242,96,62,.30)"); g1.addColorStop(1, "rgba(242,96,62,0)");
    ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);
    var g2 = ctx.createRadialGradient(980, 1240, 10, 980, 1240, 700);
    g2.addColorStop(0, "rgba(91,75,219,.28)"); g2.addColorStop(1, "rgba(91,75,219,0)");
    ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);
  }
  function logo(ctx, x, y, s) {
    ctx.save();
    ctx.fillStyle = C.self; ctx.beginPath(); ctx.arc(x + s * 0.375, y + s / 2, s * 0.28, 0, 7); ctx.fill();
    ctx.globalAlpha = 0.85; ctx.fillStyle = C.fr; ctx.beginPath(); ctx.arc(x + s * 0.625, y + s / 2, s * 0.28, 0, 7); ctx.fill();
    ctx.restore();
  }
  function brandRow(ctx) {
    logo(ctx, 72, 70, 64);
    ctx.fillStyle = C.ink; ctx.font = font(700, 34); ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(D.brand, 148, 103);
    ctx.textBaseline = "alphabetic";
  }
  function qr(ctx, x, y, size) {
    var m = D.qr, n = m.length, q = 3, cell = size / (n + q * 2);
    ctx.fillStyle = "#fff"; rr(ctx, x, y, size, size, 24); ctx.fill();
    ctx.fillStyle = C.ink;
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (m[r][c] === "1") ctx.fillRect(Math.floor(x + (c + q) * cell), Math.floor(y + (r + q) * cell), Math.ceil(cell), Math.ceil(cell));
  }
  function footer(ctx, scan) {
    var y = 1160, h = 210;
    ctx.fillStyle = "#fff"; rr(ctx, 60, y, W - 120, h, 36); ctx.fill();
    qr(ctx, 80, y + 15, 180);
    ctx.fillStyle = C.ink; ctx.font = font(700, 38);
    var used = textLines(ctx, scan, 300, y + 88, 680, 50, "left");
    ctx.fillStyle = C.muted; ctx.font = font(400, 30); ctx.textAlign = "left";
    ctx.fillText(D.host, 300, y + 88 + used + 4);
  }
  function drawInvite(ctx) {
    background(ctx); brandRow(ctx);
    ctx.fillStyle = C.ink; ctx.font = font(800, 84);
    var lines = wrap(ctx, D.invite.title, 900).length;
    var block = lines * 112 + 30 + 190 + 230; // title + tiles + name/meta
    var top = 190 + (960 - block) / 2 + 84;
    var h = textLines(ctx, D.invite.title, W / 2, top, 900, 112);
    // Four "?" tiles.
    var y = top + h - 20, tw = 190, gap = 24, x0 = (W - (tw * 4 + gap * 3)) / 2;
    var cols = [C.self, "#E0548A", "#9A4FD0", C.fr];
    for (var i = 0; i < 4; i++) {
      ctx.save(); ctx.translate(x0 + i * (tw + gap) + tw / 2, y + tw / 2); ctx.rotate((i % 2 ? 1 : -1) * 0.05);
      ctx.fillStyle = cols[i]; rr(ctx, -tw / 2, -tw / 2, tw, tw, 36); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = font(800, 120); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("?", 0, 6);
      ctx.restore();
    }
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = C.ink; ctx.font = font(700, 54); ctx.textAlign = "center";
    ctx.fillText("— " + D.nickname, W / 2, y + tw + 120);
    ctx.fillStyle = C.muted; ctx.font = font(400, 32);
    ctx.fillText(D.invite.meta, W / 2, y + tw + 190);
    footer(ctx, D.invite.scan);
  }
  function drawResult(ctx) {
    var R = D.result;
    background(ctx); brandRow(ctx);
    ctx.fillStyle = C.ink; ctx.font = font(800, 58);
    textLines(ctx, R.title, W / 2, 250, 940, 70);
    var y = 320, pw = 450, ph = 400;
    [[60, R.selfLabel, R.selfType, R.selfName, C.self, C.selfSoft, -0.03], [W - 60 - pw, R.friendsLabel, R.friendType, R.friendName, C.fr, C.frSoft, 0.03]].forEach(function (p) {
      ctx.save(); ctx.translate(p[0] + pw / 2, y + ph / 2); ctx.rotate(p[6]);
      ctx.fillStyle = p[5]; rr(ctx, -pw / 2, -ph / 2, pw, ph, 44); ctx.fill();
      ctx.fillStyle = p[4]; ctx.textAlign = "center";
      ctx.font = font(700, 36); ctx.fillText(p[1], 0, -110);
      ctx.font = font(800, 150); ctx.fillText(p[2], 0, 50);
      ctx.font = font(700, 34); ctx.fillText(p[3], 0, 130);
      ctx.restore();
    });
    // Arrow badge between the two.
    ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(W / 2, y + ph / 2, 46, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = font(800, 44); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("→", W / 2, y + ph / 2 + 2);
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = C.ink;
    var hy = y + ph + 110, fs = 52;
    // Shrink the headline until the headline + words fit above the footer (y 1160).
    for (; fs > 34; fs -= 4) { ctx.font = font(700, fs); if (hy + wrap(ctx, R.headline, 900).length * fs * 1.36 + 40 + 100 <= 1140) break; }
    var used = textLines(ctx, R.headline, W / 2, hy, 900, Math.round(fs * 1.36));
    // Top words.
    var cy = hy + used + 40;
    ctx.fillStyle = C.muted; ctx.font = font(400, 30); ctx.textAlign = "center";
    ctx.fillText(R.adjLabel, W / 2, cy);
    ctx.font = font(700, 36);
    var widths = R.adjectives.map(function (a) { return ctx.measureText(a).width + 60; });
    var totalW = widths.reduce(function (s, w) { return s + w; }, 0) + 20 * (widths.length - 1);
    var x = (W - totalW) / 2;
    R.adjectives.forEach(function (a, i) {
      ctx.fillStyle = "#fff"; rr(ctx, x, cy + 26, widths[i], 72, 36); ctx.fill();
      ctx.fillStyle = C.fr; ctx.textAlign = "center"; ctx.fillText(a, x + widths[i] / 2, cy + 75);
      x += widths[i] + 20;
    });
    footer(ctx, R.scan);
  }
  var lastBlob = null;
  function makeCard(kind) {
    if (kind === "result" && !D.result) return;
    ev(kind === "result" ? "card_result" : "card_invite");
    var canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d");
    var texts = [D.brand, D.nickname, D.invite.title, D.invite.scan, D.invite.meta, D.host];
    if (D.result) texts.push(D.result.title, D.result.headline, D.result.selfLabel, D.result.friendsLabel, D.result.selfName, D.result.friendName, D.result.adjLabel, D.result.scan, D.result.adjectives.join(""));
    loadFonts(texts).then(function () {
      kind === "result" ? drawResult(ctx) : drawInvite(ctx);
      var url = canvas.toDataURL("image/png");
      var img = $("#cardImg"); img.src = url;
      var a = $("#cardSave"); a.href = url; a.download = (kind === "result" ? "result" : "invite") + ".png";
      $("#cardModal").classList.add("on");
      lastBlob = null;
      if (canvas.toBlob) canvas.toBlob(function (b) { lastBlob = b; });
    });
  }
  var shareBtn = $("#cardShare");
  if (shareBtn) {
    shareBtn.addEventListener("click", function () {
      ev("card_share");
      if (lastBlob && navigator.canShare) {
        var file = new File([lastBlob], "share.png", { type: "image/png" });
        if (navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: D.shareTitle, text: D.inviteUrl }).catch(function () {}); return; }
      }
      if (navigator.share) navigator.share({ title: D.shareTitle, text: D.shareText, url: D.inviteUrl }).catch(function () {});
      else $("#cardSave").click();
    });
  }
})();
