// Offline codes so friends can play without a server.
//  - Profile code   "FBTI-H-…" (互动版) / "FBTI-B-…" (标准版): owner's nickname + answers.
//  - Testimony code "ZC-H-…"   / "ZC-B-…": friend's nickname + answers. Its check value is computed over the
//    profile code's bytes too, so it only validates together with that one profile code.
// The version letter is visible and also part of the checked bytes (each kind/mode has its own version byte).
// Answers: 互动版 = 8 scene choices (2 bits each). 标准版 = slider answers quantised to 5 steps (0/25/50/75/100),
// packed 3 per 7 bits (5³ = 125 ≤ 128): 32 self items → 10 bytes, 16 friend items → 6 bytes.
// Bytes after the salt are XORed with a keystream from a random salt (answers and names can't be read off the code)
// and written in Crockford base32 (no I, L, O, U) in groups of 4. Spaces, dashes and line breaks are ignored on input.
// Known limit: everything runs offline, so this stops typos and made-up codes, not someone who reverse-engineers the JS.
(function (root) {
  "use strict";
  var ALPHA = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  var MAX_NAME_BYTES = 36;
  // version bytes: [mode][kind]
  var VER = { H: { p: 0x51, t: 0x52 }, B: { p: 0x53, t: 0x54 } };
  var COUNT = { H: { p: 8, t: 8 }, B: { p: 32, t: 16 } };
  var PREFIX = { p: "FBTI", t: "ZC" };

  function utf8(s) { return Array.from(unescape(encodeURIComponent(s))).map(function (c) { return c.charCodeAt(0); }); }
  function fromUtf8(bytes) { try { return decodeURIComponent(escape(String.fromCharCode.apply(null, bytes))); } catch (e) { return null; } }
  function fmix(h) { h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0; }
  function hash32(bytes, seed) { var h = (0x811c9dc5 ^ seed) >>> 0; for (var i = 0; i < bytes.length; i++) { h ^= bytes[i]; h = Math.imul(h, 0x01000193) >>> 0; } return fmix(h ^ bytes.length); }
  function keystream(salt, n) { var out = [], x = fmix((salt + 0x9e3779b9) >>> 0) || 1; for (var i = 0; i < n; i++) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; out.push(x & 0xff); } return out; }
  function u32(h) { return [(h >>> 24) & 255, (h >>> 16) & 255, (h >>> 8) & 255, h & 255]; }

  // Bit writer / reader (MSB first)
  function writeBits(groups) { // groups: [[value, nbits], …] → bytes
    var out = [], acc = 0, n = 0;
    groups.forEach(function (g) { for (var b = g[1] - 1; b >= 0; b--) { acc = (acc << 1) | ((g[0] >>> b) & 1); n++; if (n === 8) { out.push(acc); acc = 0; n = 0; } } });
    if (n) out.push(acc << (8 - n));
    return out;
  }
  function reader(bytes) { var pos = 0; return function (nbits) { var v = 0; for (var i = 0; i < nbits; i++, pos++) v = (v << 1) | ((bytes[pos >> 3] >>> (7 - (pos & 7))) & 1); return v; }; }
  function answerBytes(mode, count) { return mode === "H" ? Math.ceil(count * 2 / 8) : Math.ceil(Math.ceil(count / 3) * 7 / 8); }
  /** 标准版 slider value (0–100) → step 0–4. */
  function step(v) { return Math.max(0, Math.min(4, Math.round(Number(v) / 25))); }
  function pack(mode, answers) {
    if (mode === "H") return writeBits(answers.map(function (c) { return [c & 3, 2]; }));
    var groups = [];
    for (var i = 0; i < answers.length; i += 3) {
      var v = 0; for (var j = 0; j < 3; j++) v = v * 5 + (i + j < answers.length ? step(answers[i + j]) : 0);
      groups.push([v, 7]);
    }
    return writeBits(groups);
  }
  function unpack(mode, bytes, count) {
    var read = reader(bytes), out = [];
    if (mode === "H") { for (var i = 0; i < count; i++) out.push(read(2)); return out; }
    for (var k = 0; k < count; k += 3) {
      var v = read(7); if (v > 124) return null;
      var d = [Math.floor(v / 25), Math.floor(v / 5) % 5, v % 5];
      for (var j = 0; j < 3 && k + j < count; j++) out.push(d[j] * 25);
    }
    return out;
  }

  function b32(bytes) {
    var out = "", bits = 0, val = 0;
    for (var i = 0; i < bytes.length; i++) { val = (val << 8) | bytes[i]; bits += 8; while (bits >= 5) { out += ALPHA[(val >>> (bits - 5)) & 31]; bits -= 5; } val &= (1 << bits) - 1; }
    if (bits > 0) out += ALPHA[(val << (5 - bits)) & 31];
    return out;
  }
  function unb32(str) {
    var out = [], bits = 0, val = 0;
    for (var i = 0; i < str.length; i++) {
      var k = ALPHA.indexOf(str[i]); if (k < 0) return null;
      val = (val << 5) | k; bits += 5;
      if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; val &= (1 << bits) - 1; }
    }
    return out;
  }
  function group(s) { return s.match(/.{1,4}/g).join("-"); }
  function trimName(name) {
    var chars = Array.from(String(name || "").replace(/\s+/g, " ").trim()), out = [];
    for (var i = 0; i < chars.length; i++) { if (utf8(out.concat(chars[i]).join("")).length > MAX_NAME_BYTES) break; out.push(chars[i]); }
    return out.join("");
  }

  /** Look at a pasted string: which kind ("p" profile / "t" testimony), which mode ("H"/"B"), and the body. */
  function inspect(input) {
    var s = String(input || "").toUpperCase().replace(/[^0-9A-Z]/g, "");
    var kind = s.indexOf("FBTI") === 0 ? "p" : s.indexOf("ZC") === 0 ? "t" : null;
    if (!kind) return null;
    s = s.slice(PREFIX[kind].length);
    var mode = s[0] === "H" ? "H" : s[0] === "B" ? "B" : null;
    if (!mode) return { kind: kind, mode: null };
    var body = s.slice(1).replace(/O/g, "0").replace(/[IL]/g, "1").replace(/U/g, "V");
    return { kind: kind, mode: mode, body: body };
  }
  function show(kind, mode, body) { return PREFIX[kind] + "-" + mode + "-" + group(body); }

  // Layout (before obfuscation): [version, salt, answers…, nameLen, name…, check(4)]; bytes after `salt` are XORed.
  function encode(kind, mode, salt, answers, name, extraForCheck) {
    if (answers.length !== COUNT[mode][kind]) throw new Error("wrong answer count");
    var version = VER[mode][kind], nb = utf8(trimName(name));
    var plain = [version, salt].concat(pack(mode, answers), [nb.length], nb);
    var check = u32(hash32((extraForCheck || []).concat(plain), version * 7919));
    var body = plain.slice(2).concat(check), ks = keystream(salt, body.length);
    return show(kind, mode, b32([version, salt].concat(body.map(function (b, i) { return b ^ ks[i]; }))));
  }
  function decode(kind, mode, body, extraForCheck) {
    var bytes = unb32(body), version = VER[mode][kind], count = COUNT[mode][kind], ab = answerBytes(mode, count);
    if (!bytes || bytes.length < 2 + ab + 1 + 4 || bytes[0] !== version) return null;
    var salt = bytes[1], ks = keystream(salt, bytes.length - 2);
    var plainBody = bytes.slice(2).map(function (b, i) { return b ^ ks[i]; });
    var nameLen = plainBody[ab];
    if (plainBody.length !== ab + 1 + nameLen + 4) return null;
    var plain = [version, salt].concat(plainBody.slice(0, ab + 1 + nameLen));
    var check = plainBody.slice(ab + 1 + nameLen), want = u32(hash32((extraForCheck || []).concat(plain), version * 7919));
    for (var i = 0; i < 4; i++) if (check[i] !== want[i]) return null;
    var answers = unpack(mode, plainBody.slice(0, ab), count), name = fromUtf8(plainBody.slice(ab + 1, ab + 1 + nameLen));
    if (!answers || name == null) return null;
    return { answers: answers, name: name, payload: plain, key: mode + body };
  }

  function rndSalt(salt) { return salt == null ? Math.floor(Math.random() * 256) : salt & 255; }
  /** mode "H": answers = 8 choice indexes; mode "B": 32 slider values (quantised to 5 steps). */
  function makeProfile(mode, answers, name, salt) { return encode("p", mode, rndSalt(salt), answers, name); }
  /** → { code, key, mode, answers, name, payload } | { error: "kind" | "mode" | "check" } */
  function readProfile(input) {
    var c = inspect(input);
    if (!c) return { error: "check" };
    if (c.kind !== "p") return { error: "kind" };
    if (!c.mode) return { error: "check" };
    var d = decode("p", c.mode, c.body);
    return d ? { code: show("p", c.mode, c.body), key: d.key, mode: c.mode, answers: d.answers, name: d.name, payload: d.payload } : { error: "check" };
  }
  function makeTestimony(profile, answers, name, salt) { return encode("t", profile.mode, rndSalt(salt), answers, name, profile.payload); }
  /** → { code, key, answers, name } | { error: "kind" | "mode" | "check", mode? } */
  function readTestimony(profile, input) {
    var c = inspect(input);
    if (!c) return { error: "check" };
    if (c.kind !== "t") return { error: "kind" };
    if (!c.mode) return { error: "check" };
    if (c.mode !== profile.mode) return { error: "mode", mode: c.mode };
    var d = decode("t", c.mode, c.body, profile.payload);
    return d ? { code: show("t", c.mode, c.body), key: d.key, answers: d.answers, name: d.name } : { error: "check" };
  }
  root.FBTI_CODES = { makeProfile: makeProfile, readProfile: readProfile, makeTestimony: makeTestimony, readTestimony: readTestimony, trimName: trimName, step: step, COUNT: COUNT };
})(typeof window !== "undefined" ? window : globalThis);
