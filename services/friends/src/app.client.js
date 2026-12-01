// Browser script (served at /app.js, imported by the Worker as text). No dependencies.
// 1) quiz stepper  2) copy / share  3) share images drawn on <canvas>  4) small usage beacons.
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  document.documentElement.classList.add("js");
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

  // ---------- Sound (off by default; remembered per browser) ----------
  var soundOn = false, actx = null;
  try { soundOn = localStorage.getItem("fr_sound") === "1"; } catch (e) {}
  function blip(freq) {
    if (!soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = "sine"; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.12, actx.currentTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.14);
      o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.15);
    } catch (e) {}
  }
  function paintSound(b) { b.textContent = (soundOn ? "🔊 " : "🔇 ") + (soundOn ? b.dataset.on : b.dataset.off); b.setAttribute("aria-pressed", soundOn ? "true" : "false"); }
  $$("[data-sound]").forEach(function (b) {
    paintSound(b);
    b.addEventListener("click", function () {
      soundOn = !soundOn;
      try { localStorage.setItem("fr_sound", soundOn ? "1" : "0"); } catch (e) {}
      paintSound(b); blip(660);
    });
  });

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
      if (t.hasAttribute("data-next")) {
        if (cur === 0 && !introOk()) return;
        if (cur === 0 && form.dataset.startEv) ev(form.dataset.startEv);
        show(cur + 1);
      }
      else history.length > 1 ? history.back() : show(cur - 1);
    });
    // Tapping the option that is already selected (after going back) also moves on.
    var wasChecked = false;
    form.addEventListener("pointerdown", function (e) {
      var lab = e.target.closest("label.choice");
      wasChecked = !!(lab && lab.querySelector("input:checked"));
    });
    form.addEventListener("click", function (e) {
      var lab = e.target.closest("label.choice");
      if (lab && wasChecked && steps[cur].contains(lab)) { wasChecked = false; show(cur + 1); }
    });
    form.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.target.name === "nickname") { e.preventDefault(); if (introOk()) show(1); }
    });
    form.addEventListener("change", function (e) {
      var el = e.target;
      if (el.type === "radio" && /^[qc]\d+$/.test(el.name)) {
        var step = steps[cur];
        blip(el.name.charAt(0) === "c" ? 520 + Number(el.value) * 90 : 600);
        if (form.classList.contains("game")) {
          setTimeout(function () { if (step.contains(el)) step.classList.add("fly"); }, 120);
          setTimeout(function () { step.classList.remove("fly"); if (steps[cur] === step) show(cur + 1); }, 400);
        } else setTimeout(function () { if (steps[cur].contains(el)) show(cur + 1); }, 220);
      }
      if (el.name === "adj") updateAdj();
      // Slider answer: releasing the thumb moves on to the next question.
      if (el.type === "range") {
        var st = steps[cur];
        blip(400 + Number(el.value) * 4);
        setTimeout(function () { if (steps[cur] === st && st.contains(el)) show(cur + 1); }, 380);
      }
    });
    // Live readout while dragging.
    function paintRange(r) {
      var labels = JSON.parse(r.dataset.labels || "[]"), v = Number(r.value);
      var idx = v <= 15 ? 0 : v <= 35 ? 1 : v < 65 ? 2 : v < 85 ? 3 : 4;
      var out = r.parentNode.querySelector(".readout");
      if (out && labels.length) { out.textContent = labels[idx]; out.className = "readout" + (idx < 2 ? " dis" : idx > 2 ? " agr" : ""); }
    }
    $$("input[type=range]", form).forEach(function (r) {
      paintRange(r);
      r.addEventListener("input", function () { paintRange(r); });
    });
    var count = $("[data-adjcount]", form);
    var countTpl = count ? count.textContent.replace(/\d+(?=\s*\/)/, "{k}") : "";
    var submit = $("[data-submit]", form);
    function updateAdj() {
      var boxes = $$("input[name=adj]", form);
      var k = boxes.filter(function (b) { return b.checked; }).length;
      boxes.forEach(function (b) { b.disabled = !b.checked && k >= pick; });
      if (count) count.textContent = countTpl.replace("{k}", k);
      if (submit && boxes.length) submit.disabled = k !== pick;
    }
    updateAdj();
    form.addEventListener("submit", function (e) {
      if (!introOk()) { e.preventDefault(); show(0); return; }
      for (var i = 1; i < total - 1; i++) {
        if (!steps[i].querySelector("input:checked, input[type=range]")) { e.preventDefault(); show(i); return; }
      }
      if (submit) { submit.disabled = true; }
    });
    if (err) {
      for (var i = 1; i < total - 1; i++) if (!steps[i].querySelector("input:checked, input[type=range]")) { show(i, false); break; }
    }
  }

  // ---------- Copy / share ----------
  document.addEventListener("click", function (e) {
    var c = e.target.closest("[data-copy]");
    if (c) {
      copy(c.getAttribute("data-copy")).then(function () {
        toast(c.dataset.toast || D.copied || "✓");
        c.classList.add("done");
      });
      if (c.dataset.ev) ev(c.dataset.ev);
    }
    if (e.target.closest("[data-share]")) {
      ev("share_invite");
      if (navigator.share) navigator.share({ title: D.shareTitle, text: D.shareText, url: D.shareUrl }).catch(function () {});
      else copy(D.shareText + " " + D.shareUrl).then(function () { toast(D.copied); });
    }
    var cardBtn = e.target.closest("[data-card]");
    if (cardBtn) makeCard(cardBtn.dataset.card, cardBtn.hasAttribute("data-noqr"));
    if (e.target.closest("[data-close]") || e.target.id === "cardModal") $("#cardModal").classList.remove("on");
  });
  $$("details[data-ev-open]").forEach(function (d) {
    d.addEventListener("toggle", function () { if (d.open) ev(d.dataset.evOpen); });
  });
  $$("form[data-confirm]").forEach(function (f) {
    f.addEventListener("submit", function (e) { if (!confirm(f.dataset.confirm)) e.preventDefault(); });
  });

  // ---------- Share images (drawn on <canvas>, 1080×1440) ----------
  var W = 1080, H = 1440;
  var C = { bg: "#FBF7F2", ink: "#1E1B2E", muted: "#6B6578", self: "#F2603E", selfSoft: "#FFE6DE", fr: "#5B4BDB", frSoft: "#E7E4FF", line: "#ECE5DA" };
  function cjkFamily() { return D.lang === "ja" ? '"Noto Sans JP"' : D.lang === "zh" ? '"Noto Sans SC"' : '"Noto Sans JP", "Noto Sans SC"'; }
  function font(weight, size) { return weight + " " + size + 'px "Inter", ' + cjkFamily() + ", sans-serif"; }
  function loadFonts(texts) {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var all = texts.join("");
    return Promise.all([
      document.fonts.load(font(800, 100), "FBTIENSPJ0123456789%"),
      document.fonts.load(font(700, 60), all),
      document.fonts.load(font(400, 40), all),
    ]).catch(function () {});
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  // Line breaking for CJK (per character, no closing punctuation at line start) and Latin (per word).
  function wrap(ctx, text, maxW) {
    var tokens = text.match(/[　-鿿＀-￯぀-ヿ]|[^\s　-鿿＀-￯぀-ヿ]+|\s+/g) || [];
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
  // Largest font size (from max down) at which text fits in maxLines lines.
  function fit(ctx, text, weight, max, min, maxW, maxLines) {
    for (var s = max; s > min; s -= 4) { ctx.font = font(weight, s); if (wrap(ctx, text, maxW).length <= maxLines) return s; }
    ctx.font = font(weight, min); return min;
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
  // Header: logo + "FBTI 2026 年度调查报告" + a "CONFIDENTIAL"-style stamp.
  function header(ctx) {
    logo(ctx, 64, 64, 64);
    ctx.fillStyle = C.ink; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.font = font(800, 34); ctx.fillText(D.report, 140, 97);
    ctx.textBaseline = "alphabetic";
    ctx.save(); ctx.translate(930, 100); ctx.rotate(0.12);
    ctx.strokeStyle = C.self; ctx.lineWidth = 4; rr(ctx, -82, -28, 164, 56, 10); ctx.stroke();
    ctx.fillStyle = C.self; ctx.font = font(800, 24); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("FBTI · " + new Date().getFullYear(), 0, 2);
    ctx.restore(); ctx.textBaseline = "alphabetic";
  }
  function qr(ctx, x, y, size, m) {
    m = m || D.qr;
    var n = m.length, q = 3, cell = size / (n + q * 2);
    ctx.fillStyle = "#fff"; rr(ctx, x, y, size, size, 24); ctx.fill();
    ctx.fillStyle = C.ink;
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (m[r][c] === "1") ctx.fillRect(Math.floor(x + (c + q) * cell), Math.floor(y + (r + q) * cell), Math.ceil(cell), Math.ceil(cell));
  }
  function footer(ctx, scan, noQr, matrix) {
    var y = 1170, h = 200;
    ctx.fillStyle = "#fff"; rr(ctx, 60, y, W - 120, h, 36); ctx.fill();
    if (noQr) {
      ctx.fillStyle = C.ink; ctx.font = font(800, 44); ctx.textAlign = "center"; ctx.fillText(D.noQr, W / 2, y + 95);
      ctx.fillStyle = C.muted; ctx.font = font(400, 30); ctx.fillText(D.report, W / 2, y + 145);
      return;
    }
    qr(ctx, 80, y + 10, 180, matrix);
    ctx.fillStyle = C.ink; ctx.font = font(700, 38);
    var used = textLines(ctx, scan, 300, y + 85, 680, 50, "left");
    ctx.fillStyle = C.muted; ctx.font = font(400, 30); ctx.textAlign = "left";
    ctx.fillText(D.host, 300, y + 85 + used + 4);
  }
  function fileNo(ctx) {
    ctx.fillStyle = C.muted; ctx.font = font(700, 26); ctx.textAlign = "left"; ctx.fillText(D.fileNo, 140, 150);
  }
  function drawA(ctx, noQr) {
    var A = D.a;
    background(ctx); header(ctx); fileNo(ctx);
    ctx.fillStyle = C.muted; ctx.font = font(700, 42); ctx.textAlign = "center";
    ctx.fillText(A.selfIs, W / 2, 320);
    ctx.fillStyle = C.ink;
    var t = D.lang === "en" ? "“" + A.title + "”" : "「" + A.title + "」";
    var s = fit(ctx, t, 800, 120, 64, 940, 2);
    var used = textLines(ctx, t, W / 2, 320 + s * 1.25, 940, Math.round(s * 1.2));
    var y = 320 + s * 1.25 + used - s * 0.2;
    var tw = 110, gap = 16, x0 = (W - (tw * 4 + gap * 3)) / 2, cols = [C.self, "#E0548A", "#9A4FD0", C.fr];
    for (var i = 0; i < 4; i++) {
      ctx.fillStyle = cols[i]; rr(ctx, x0 + i * (tw + gap), y + 10, tw, tw, 24); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = font(800, 66); ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(A.type[i], x0 + i * (tw + gap) + tw / 2, y + 10 + tw / 2 + 4);
    }
    ctx.textBaseline = "alphabetic";
    y += tw + 60;
    // The roast line in a soft card.
    ctx.font = font(400, 40);
    var lines = balanced(ctx, A.roast, 820);
    var bh = lines.length * 58 + 70;
    ctx.fillStyle = "rgba(255,255,255,.85)"; rr(ctx, 100, y - 20, W - 200, bh, 32); ctx.fill();
    ctx.fillStyle = C.ink; ctx.textAlign = "center";
    lines.forEach(function (l, i) { ctx.fillText(l, W / 2, y + 42 + i * 58); });
    // Hook that drives the friend loop.
    ctx.fillStyle = C.fr; ctx.font = font(800, 52);
    textLines(ctx, A.hook, W / 2, Math.max(y + bh + 100, 980), 900, 68);
    footer(ctx, A.scan, noQr);
  }
  function drawInvite(ctx, noQr) {
    background(ctx); header(ctx);
    ctx.fillStyle = C.ink; ctx.font = font(800, 84);
    var lines = wrap(ctx, D.invite.title, 900).length;
    var top = 190 + (960 - (lines * 112 + 450)) / 2 + 84;
    var h = textLines(ctx, D.invite.title, W / 2, top, 900, 112);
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
    footer(ctx, D.invite.scan, noQr);
  }
  function drawResult(ctx, noQr) {
    var R = D.result;
    background(ctx); header(ctx); fileNo(ctx);
    ctx.fillStyle = C.ink; fit(ctx, R.title, 800, 56, 40, 940, 1);
    ctx.textAlign = "center"; ctx.fillText(R.title, W / 2, 255);
    // The contrast is the hero: what I thought vs what friends certified.
    var y = 300, pw = 450, ph = 300;
    [[60, R.selfLabel, R.selfName, C.self, C.selfSoft, -0.03, R.selfType], [W - 60 - pw, R.friendsLabel, R.friendName, C.fr, C.frSoft, 0.03, R.friendType]].forEach(function (p) {
      ctx.save(); ctx.translate(p[0] + pw / 2, y + ph / 2); ctx.rotate(p[5]);
      ctx.fillStyle = p[4]; rr(ctx, -pw / 2, -ph / 2, pw, ph, 40); ctx.fill();
      ctx.fillStyle = p[3]; ctx.textAlign = "center";
      ctx.font = font(700, 32); ctx.fillText(p[1], 0, -ph / 2 + 66);
      var s = fit(ctx, p[2], 800, 64, 36, pw - 60, 1);
      if (wrap(ctx, p[2], pw - 60).length > 1) s = fit(ctx, p[2], 800, 56, 34, pw - 60, 2);
      var lines = balanced(ctx, p[2], pw - 60);
      var lh = Math.round(s * 1.2), top = -lines.length * lh / 2 + s * 0.85 + 30;
      lines.forEach(function (l, i) { ctx.fillText(l, 0, top + i * lh - 14); });
      ctx.font = font(800, 32); ctx.globalAlpha = 0.7; ctx.fillText(p[6].split("").join(" "), 0, ph / 2 - 34); ctx.globalAlpha = 1;
      ctx.restore();
    });
    ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(W / 2, y + ph / 2, 44, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = font(800, 40); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("→", W / 2, y + ph / 2 + 2);
    ctx.textBaseline = "alphabetic";
    var fy = y + ph + 60;
    ctx.fillStyle = "#fff"; rr(ctx, 60, fy, W - 120, 300, 40); ctx.fill();
    ctx.fillStyle = C.muted; ctx.font = font(700, 34); ctx.textAlign = "center"; ctx.fillText(R.filterLabel, W / 2, fy + 66);
    ctx.fillStyle = C.self; ctx.font = font(800, 150); ctx.fillText(R.filter + "%", W / 2, fy + 210);
    ctx.fillStyle = C.ink; ctx.font = font(800, 40); ctx.fillText(R.filterTier, W / 2, fy + 272);
    var ey = fy + 300 + 56;
    ctx.fillStyle = C.muted; ctx.font = font(400, 30); ctx.fillText(R.based, W / 2, ey);
    ctx.font = font(700, 36); ctx.fillStyle = C.fr;
    [R.king, R.hidden].filter(Boolean).forEach(function (txt, i) { ctx.fillText(txt, W / 2, ey + 56 + i * 52); });
    // QR points at the home page: whoever sees this card is a potential new subject.
    var host = D.host; D.host = D.homeHost;
    footer(ctx, R.homeScan, noQr, D.homeQr);
    D.host = host;
  }
  // Saving: <a download> with a data: URL does nothing on iOS Safari and in WeChat, so
  //  - WeChat / other in-app browsers: no downloads at all → tell people to long-press the image (data: URL img works there);
  //  - phones with the Web Share API for files: open the share sheet (it has "Save Image");
  //  - everything else: download a Blob URL.
  var UA = navigator.userAgent || "";
  var inApp = /MicroMessenger|WeChat|QQ\/|Weibo|Line\/|FBAN|FBAV|Instagram|XiaoHongShu|xhsdiscover/i.test(UA);
  var mobile = /iPhone|iPad|iPod|Android/i.test(UA) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(UA));
  var lastBlob = null, lastName = "fbti.png", lastDataUrl = "";
  function dataUrlToBlob(u) {
    var parts = u.split(","), bin = atob(parts[1]), arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: "image/png" });
  }
  function currentBlob() { return lastBlob || (lastDataUrl ? (lastBlob = dataUrlToBlob(lastDataUrl)) : null); }
  function fileOf(b) { try { return new File([b], lastName, { type: "image/png" }); } catch (e) { return null; } }
  function download(b) {
    var url = URL.createObjectURL(b), a = document.createElement("a");
    a.href = url; a.download = lastName; a.rel = "noopener"; a.style.display = "none";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    toast(D.savedHint || "✓");
  }
  function makeCard(kind, noQr) {
    if (kind === "result" && !D.result) return;
    ev(kind === "result" ? "share_card_b" : kind === "a" ? "share_card_a" : "card_invite");
    var canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d");
    var texts = [D.brand, D.report, D.fileNo, D.nickname, D.invite.title, D.invite.scan, D.host, D.noQr, D.a.selfIs, D.a.title, D.a.roast, D.a.hook, D.a.scan];
    if (D.result) texts.push(D.result.title, D.result.selfLabel, D.result.friendsLabel, D.result.selfName, D.result.friendName, D.result.filterLabel, D.result.filterTier, D.result.king, D.result.hidden, D.result.based, D.result.homeScan);
    loadFonts(texts).then(function () {
      if (kind === "result") drawResult(ctx, noQr); else if (kind === "a") drawA(ctx, noQr); else drawInvite(ctx, noQr);
      lastDataUrl = canvas.toDataURL("image/png");
      lastBlob = null;
      lastName = "fbti-" + kind + (noQr ? "-noqr" : "") + ".png";
      $("#cardImg").src = lastDataUrl;
      $("#cardTipWx").hidden = !inApp;
      $("#cardTip").hidden = inApp;
      $("#cardSave").hidden = inApp;
      $("#cardModal").classList.add("on");
      if (canvas.toBlob) canvas.toBlob(function (b) { if (b) lastBlob = b; });
    });
  }
  var saveBtn = $("#cardSave");
  if (saveBtn) {
    saveBtn.addEventListener("click", function () {
      ev("card_save");
      var b = currentBlob();
      if (!b) return;
      if (inApp) { toast(D.longPress); return; }
      var f = fileOf(b);
      if (mobile && f && navigator.canShare && navigator.canShare({ files: [f] })) {
        navigator.share({ files: [f] }).catch(function (e) { if (e && e.name !== "AbortError") download(b); });
        return;
      }
      download(b);
    });
  }
  var shareBtn = $("#cardShare");
  if (shareBtn) {
    shareBtn.addEventListener("click", function () {
      ev("card_share");
      var b = currentBlob(), f = b && fileOf(b);
      if (f && navigator.canShare && navigator.canShare({ files: [f] })) {
        navigator.share({ files: [f], title: D.shareTitle, text: D.shareUrl }).catch(function () {});
        return;
      }
      if (inApp) { toast(D.longPress); return; }
      if (navigator.share) navigator.share({ title: D.shareTitle, text: D.shareText, url: D.shareUrl }).catch(function () {});
      else if (b) download(b);
    });
  }
})();
