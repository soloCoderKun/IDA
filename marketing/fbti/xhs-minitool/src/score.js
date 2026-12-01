// FBTI scoring for the offline mini tool. Same algorithm as services/friends/src/quiz.js (gameScore/typeOf);
// build.mjs checks both give identical results. Classic script (no modules): defines window.FBTI_SCORE.
(function (root) {
  "use strict";
  var DIMS = [{ id: "EI", a: "E", b: "I" }, { id: "SN", a: "S", b: "N" }, { id: "TF", a: "T", b: "F" }, { id: "JP", a: "J", b: "P" }];
  function gameScore(scenes, choices) {
    var sum = { EI: 0, SN: 0, TF: 0, JP: 0 }, max = { EI: 0, SN: 0, TF: 0, JP: 0 }, firstMain = {};
    scenes.forEach(function (s, i) {
      var o = s.options[choices[i]], w = (o && o.w) || {};
      Object.keys(w).forEach(function (k) { sum[k] += w[k]; });
      if (w[s.dim] && firstMain[s.dim] == null) firstMain[s.dim] = Math.sign(w[s.dim]);
      Object.keys(max).forEach(function (k) {
        max[k] += Math.max.apply(null, s.options.map(function (op) { return Math.abs(op.w[k] || 0); }));
      });
    });
    var out = {};
    DIMS.forEach(function (d) {
      var pct = 50 + (sum[d.id] / (max[d.id] || 1)) * 50;
      if (sum[d.id] === 0 && firstMain[d.id]) pct = firstMain[d.id] > 0 ? 52 : 48;
      out[d.id] = Math.max(0, Math.min(100, Math.round(pct)));
    });
    return out;
  }
  function typeOf(pct) { return DIMS.map(function (d) { return pct[d.id] >= 50 ? d.a : d.b; }).join(""); }
  root.FBTI_SCORE = { DIMS: DIMS, gameScore: gameScore, typeOf: typeOf };
})(typeof window !== "undefined" ? window : globalThis);
// Extras (same as services/friends/src/quiz.js): match rate, self-filter index, hidden titles.
(function (root) {
  "use strict";
  var S = root.FBTI_SCORE;
  S.matchRate = function (own, guess) { var n = 0; for (var i = 0; i < own.length; i++) if (own[i] === guess[i]) n++; return Math.round((n / own.length) * 100); };
  S.average = function (list) { var out = {}; S.DIMS.forEach(function (d) { out[d.id] = list.reduce(function (s, p) { return s + p[d.id]; }, 0) / list.length; }); return out; };
  S.round5 = function (x) { return Math.round(x / 5) * 5; };
  S.filterIndex = function (selfPct, friendsPct) {
    var sq = S.DIMS.reduce(function (s, d) { return s + Math.pow(selfPct[d.id] - friendsPct[d.id], 2); }, 0) / S.DIMS.length;
    return Math.min(100, Math.round(Math.sqrt(sq) * 1.3));
  };
  S.hiddenId = function (n, min, filter, raterTypes, now) {
    if (n < min) return null;
    if (raterTypes.length >= min && raterTypes.every(function (t) { return t === raterTypes[0]; })) return "unanimous";
    if (filter <= 5) return "transparent";
    if (filter >= 85) return "maxfilter";
    var md = (now || new Date()).toISOString().slice(5, 10);
    if (md >= "12-24" && md <= "12-31") return "yearend";
    return null;
  };
})(typeof window !== "undefined" ? window : globalThis);
// 标准版 (classic, same as quiz.js score / classicMatch / combine). qs: [{dim, key}], vals: slider values in the same order.
(function (root) {
  "use strict";
  var S = root.FBTI_SCORE;
  S.score = function (qs, vals) {
    var out = {};
    S.DIMS.forEach(function (d) {
      var v = [];
      qs.forEach(function (q, i) { if (q.dim === d.id && vals[i] != null) v.push(q.key > 0 ? vals[i] : 100 - vals[i]); });
      out[d.id] = v.length ? Math.round(v.reduce(function (a, b) { return a + b; }, 0) / v.length) : 50;
    });
    return out;
  };
  S.classicMatch = function (selfPct, friendPct) {
    var gap = S.DIMS.reduce(function (s, d) { return s + Math.abs(selfPct[d.id] - friendPct[d.id]); }, 0) / S.DIMS.length;
    return Math.max(0, Math.min(100, Math.round(100 - gap * 1.5)));
  };
  S.combine = function (selfPct, otherPct) {
    var pct = {}; S.DIMS.forEach(function (d) { pct[d.id] = Math.round((selfPct[d.id] + otherPct[d.id]) / 2); });
    return { pct: pct, type: S.typeOf(pct) };
  };
  /** Per-dimension comparison (as quiz.js compare().dims): friends value rounded to 5. */
  S.dims = function (selfPct, friendsPct) {
    return S.DIMS.map(function (d) {
      var s = selfPct[d.id], f = S.round5(friendsPct[d.id]), diff = f - s;
      return { id: d.id, a: d.a, b: d.b, self: s, friends: f, diff: diff, toward: diff >= 0 ? d.a : d.b, size: Math.abs(diff) };
    });
  };
})(typeof window !== "undefined" ? window : globalThis);
