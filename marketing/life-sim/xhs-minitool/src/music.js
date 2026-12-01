// 人生假如 · 配乐：WebAudio 现场合成，不含任何音频文件。
// 一段原创钢琴主旋律（8 小节，Am–F–C–G / F–G–C–C）贯穿一生，按人生阶段换编制：
//   room 房间：钢琴独奏，慢；child 童年：八音盒 + 轻柔分解和弦；youth 青年：钢琴 + 拨弦；
//   adult 当家 / 中年：钢琴 + 弦乐铺底；elder 晚年：钢琴独奏，更慢、留白更多；end 回放：钢琴 + 弦乐。
// 默认有音乐：第一次点击屏幕时创建 AudioContext 并开始（浏览器要求用户先操作）；右上角按钮可静音；页面隐藏时暂停。不用 Math.random（混响用种子噪声）。
(function (root) {
  "use strict";
  var MEL_A = [[76, 1], [74, 1], [72, 2], [67, 2], [69, 2], [72, 1], [74, 1], [76, 2], [77, 1], [76, 1], [74, 2]];
  var MEL_B = [[76, 1], [74, 1], [72, 2], [67, 2], [69, 2], [72, 1], [74, 1], [72, 2], [71, 1], [74, 1], [72, 2]];
  var CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62], [53, 57, 60], [55, 59, 62], [48, 52, 55], [48, 52, 55]];
  var SEC = {
    room: { bpm: 62, mel: "piano", acc: "lh", wet: .55, vol: .8 },
    child: { bpm: 80, mel: "box", acc: "arp", wet: .35, vol: .7 },
    youth: { bpm: 88, mel: "piano", acc: "pluck", wet: .4, vol: .8 },
    adult: { bpm: 74, mel: "piano", acc: "pad", wet: .5, vol: .8 },
    elder: { bpm: 56, mel: "piano", acc: "sparse", wet: .7, vol: .75 },
    end: { bpm: 60, mel: "piano", acc: "pad", wet: .65, vol: .8 }
  };
  var ac = null, master = null, dry = null, wet = null, on = false, sec = "room", bar = 0, nextBar = 0, iv = null;
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function seeded(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function setup() {
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return false;
    ac = new AC();
    master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
    dry = ac.createGain(); dry.connect(master);
    var len = Math.floor(ac.sampleRate * 2.8), buf = ac.createBuffer(2, len, ac.sampleRate), r = seeded(20261201);
    for (var c = 0; c < 2; c++) { var d = buf.getChannelData(c); for (var i = 0; i < len; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    var cv = ac.createConvolver(); cv.buffer = buf;
    wet = ac.createGain(); cv.connect(wet); wet.connect(master);
    dry.rv = cv;
    return true;
  }
  function out(node) { node.connect(dry); node.connect(dry.rv); }
  function env(t0, att, peak, dur) { var g = ac.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(peak, t0 + att); g.gain.exponentialRampToValueAtTime(0.0006, t0 + dur); return g; }
  function osc(type, f, t0, dur, g) { var o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(g); o.start(t0); o.stop(t0 + dur + .05); }
  function piano(m, t0, dur, vol) {
    var f = mtof(m), d = Math.max(1.2, dur * 1.8), g = env(t0, .006, vol, d), lp = ac.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.setValueAtTime(3200, t0); lp.frequency.exponentialRampToValueAtTime(900, t0 + d); g.connect(lp); out(lp);
    osc("sine", f, t0, d, g);
    var g2 = env(t0, .004, vol * .35, d * .55); g2.connect(lp); osc("sine", f * 2, t0, d * .55, g2);
    var g3 = env(t0, .003, vol * .12, d * .3); g3.connect(lp); osc("triangle", f * 3, t0, d * .3, g3);
  }
  function box(m, t0, vol) { var f = mtof(m + 12), g = env(t0, .003, vol * .8, .9); out(g); osc("triangle", f, t0, .9, g); var g2 = env(t0, .002, vol * .18, .4); out(g2); osc("sine", f * 4, t0, .4, g2); }
  function pluck(m, t0, vol) { var g = env(t0, .004, vol, .45), lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1600; g.connect(lp); out(lp); osc("sawtooth", mtof(m), t0, .45, g); }
  function pad(ch, t0, dur, vol) {
    ch.forEach(function (m) {
      var g = ac.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .9); g.gain.setValueAtTime(vol, t0 + dur - .3); g.gain.linearRampToValueAtTime(0, t0 + dur + .6);
      var lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900; g.connect(lp); out(lp);
      osc("sawtooth", mtof(m), t0, dur + .7, g); osc("sawtooth", mtof(m) * 1.004, t0, dur + .7, g);
    });
  }
  function scheduleBar(i, t0) {
    var s = SEC[sec], beat = 60 / s.bpm, ch = CHORDS[i % 8], mel = i % 8 < 4 ? MEL_A : MEL_B, pos = 0, start = (i % 4) * 4;
    wet.gain.setTargetAtTime(s.wet, t0, .5); dry.gain.setTargetAtTime(1 - s.wet * .5, t0, .5);
    mel.forEach(function (n) {
      if (pos >= start && pos < start + 4) {
        var t = t0 + (pos - start) * beat, dur = n[1] * beat;
        if (s.acc === "sparse" && n[1] < 2 && (pos % 2)) { pos += n[1]; return; }
        if (s.mel === "box") box(n[0], t, .12); else piano(n[0], t, dur, .16);
      }
      pos += n[1];
    });
    if (s.acc === "lh" || s.acc === "sparse") { piano(ch[0] - 12, t0, beat * 4, .09); if (s.acc === "lh") piano(ch[2] - 12, t0 + beat * 2, beat * 2, .06); }
    if (s.acc === "arp") for (var k = 0; k < 8; k++) box([ch[0], ch[1], ch[2], ch[1]][k % 4] - 12, t0 + k * beat / 2, .05);
    if (s.acc === "pluck") { piano(ch[0] - 12, t0, beat * 4, .08); for (var j = 0; j < 8; j++) pluck([ch[0], ch[2], ch[1] + 12, ch[2]][j % 4], t0 + j * beat / 2, .035); }
    if (s.acc === "pad") { piano(ch[0] - 12, t0, beat * 4, .08); pad(ch, t0, beat * 4, .016); }
    return beat * 4;
  }
  function pump() {
    if (!on || !ac) return;
    while (nextBar < ac.currentTime + .6) { nextBar += scheduleBar(bar, nextBar); bar++; }
  }
  var want = true; // 默认有音乐；第一次点击屏幕时开始（浏览器要求用户先操作才能出声），点按钮静音
  function start() {
    if (!ac && !setup()) return;
    on = true;
    if (ac.resume) ac.resume();
    master.gain.cancelScheduledValues(ac.currentTime); master.gain.setTargetAtTime(SEC[sec].vol, ac.currentTime, .6);
    nextBar = ac.currentTime + .1; bar = 0; clearInterval(iv); iv = setInterval(pump, 120); pump();
  }
  function stop() { if (!ac) return; on = false; master.gain.cancelScheduledValues(ac.currentTime); master.gain.setTargetAtTime(0, ac.currentTime, .25); clearInterval(iv); }
  var M = {
    isOn: function () { return want; },
    toggle: function () { want = !want; if (want) start(); else stop(); return want; },
    kick: function () { if (want && !on) start(); },
    set: function (s) { if (!SEC[s] || s === sec) return; sec = s; if (on && ac) master.gain.setTargetAtTime(SEC[s].vol, ac.currentTime, .8); }
  };
  if (root.document) root.document.addEventListener("pointerdown", function () { M.kick(); }, true);
  if (root.document) root.document.addEventListener("visibilitychange", function () {
    if (!ac) return;
    if (root.document.hidden) { if (ac.suspend) ac.suspend(); } else if (on && ac.resume) { ac.resume(); nextBar = Math.max(nextBar, ac.currentTime + .1); }
  });
  root.RJ_MUSIC = M;
})(window);
