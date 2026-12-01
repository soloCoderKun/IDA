// Offline "codes" so friends can play without a server.
//  - Profile code (档案暗号) "FBTI-XXXXXX": the owner's 8 choices, lightly obfuscated, with a check value.
//  - Testimony code (证词码) "ZC-XXXXXX": a friend's 8 guesses, bound to one profile code (another person's
//    testimony won't validate), with a check value.
// 30 bits each → 6 characters of Crockford base32. This is obfuscation against peeking, not cryptography.
(function (root) {
  "use strict";
  var ALPHA = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford base32 (no I, L, O, U)
  function fnv(nums) { var h = 0x811c9dc5; for (var i = 0; i < nums.length; i++) { h ^= nums[i] & 0xff; h = Math.imul(h, 0x01000193) >>> 0; } return h; }
  function stream(seed) { var x = (seed * 2654435761 + 0x9e3779b9) >>> 0; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; return x >>> 0; }
  function pack(choices) { var v = 0; for (var i = 0; i < 8; i++) v = (v << 2) | (choices[i] & 3); return v >>> 0; }
  function unpack(v) { var out = []; for (var i = 7; i >= 0; i--) out[i] = (v >>> ((7 - i) * 2)) & 3; return out; }
  function toB32(bits30) { var s = ""; for (var i = 5; i >= 0; i--) s += ALPHA[(bits30 >>> (i * 5)) & 31]; return s; }
  function fromB32(str) {
    var v = 0;
    for (var i = 0; i < 6; i++) { var k = ALPHA.indexOf(str[i]); if (k < 0) return -1; v = v * 32 + k; }
    return v;
  }
  function clean(input) {
    var s = String(input || "").toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/^(FBTI|ZC)/, "");
    s = s.replace(/O/g, "0").replace(/[IL]/g, "1");
    return s.length === 6 ? s : null;
  }
  // Profile code: salt(8) | (choices ^ stream(salt))(16) | check(6)
  function makeProfile(choices, salt) {
    salt = salt == null ? Math.floor(Math.random() * 256) : salt & 0xff;
    var c = pack(choices), obf = (c ^ stream(salt)) & 0xffff, check = fnv([salt, c >>> 8, c]) & 0x3f;
    return "FBTI-" + toB32(((salt << 22) | (obf << 6) | check) >>> 0);
  }
  function readProfile(input) {
    var s = clean(input); if (!s) return null;
    var v = fromB32(s); if (v < 0) return null;
    var salt = (v >>> 22) & 0xff, obf = (v >>> 6) & 0xffff, check = v & 0x3f;
    var c = (obf ^ stream(salt)) & 0xffff;
    if ((fnv([salt, c >>> 8, c]) & 0x3f) !== check) return null;
    return { code: "FBTI-" + s, choices: unpack(c) };
  }
  // Testimony code: tag(8, from the profile code) | (guesses ^ stream(tag))(16) | check(6)
  function tagOf(profileCode) { var s = clean(profileCode) || ""; return fnv(s.split("").map(function (ch) { return ch.charCodeAt(0); })) & 0xff; }
  function makeTestimony(profileCode, guesses) {
    var tag = tagOf(profileCode), g = pack(guesses), obf = (g ^ stream(tag + 101)) & 0xffff, check = fnv([tag, g >>> 8, g, 7]) & 0x3f;
    return "ZC-" + toB32(((tag << 22) | (obf << 6) | check) >>> 0);
  }
  function readTestimony(profileCode, input) {
    var s = clean(input); if (!s) return null;
    var v = fromB32(s); if (v < 0) return null;
    var tag = (v >>> 22) & 0xff, obf = (v >>> 6) & 0xffff, check = v & 0x3f;
    if (tag !== tagOf(profileCode)) return { error: "other" };
    var g = (obf ^ stream(tag + 101)) & 0xffff;
    if ((fnv([tag, g >>> 8, g, 7]) & 0x3f) !== check) return null;
    return { code: "ZC-" + s, guesses: unpack(g) };
  }
  root.FBTI_CODES = { makeProfile: makeProfile, readProfile: readProfile, makeTestimony: makeTestimony, readTestimony: readTestimony };
})(typeof window !== "undefined" ? window : globalThis);
