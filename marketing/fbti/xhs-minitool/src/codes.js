// Offline codes so friends can play without a server (v2: nicknames + 32-bit check).
//  - Profile code  "FBTI-…": owner's nickname + 8 choices.
//  - Testimony code "ZC-…":  friend's nickname + 8 guesses; its check value is computed over the profile code's
//    payload too, so it only validates together with that one profile code.
// Bytes are obfuscated with a keystream from a random salt (so answers/names can't be read off the code) and
// written in Crockford base32 (no I, L, O, U), grouped by 4 with "-". Spaces, dashes and line breaks are ignored on input.
// Known limit: everything runs offline, so this stops typos and made-up codes, not someone who reverse-engineers the JS.
(function (root) {
  "use strict";
  var ALPHA = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  var V_PROFILE = 0x51, V_TESTIMONY = 0x52, MAX_NAME_BYTES = 36;

  function utf8(s) { return Array.from(unescape(encodeURIComponent(s))).map(function (c) { return c.charCodeAt(0); }); }
  function fromUtf8(bytes) { try { return decodeURIComponent(escape(String.fromCharCode.apply(null, bytes))); } catch (e) { return null; } }
  function fmix(h) { h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0; }
  function hash32(bytes, seed) { var h = (0x811c9dc5 ^ seed) >>> 0; for (var i = 0; i < bytes.length; i++) { h ^= bytes[i]; h = Math.imul(h, 0x01000193) >>> 0; } return fmix(h ^ bytes.length); }
  function keystream(salt, n) { var out = [], x = fmix((salt + 0x9e3779b9) >>> 0) || 1; for (var i = 0; i < n; i++) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; out.push(x & 0xff); } return out; }
  function u32(h) { return [(h >>> 24) & 255, (h >>> 16) & 255, (h >>> 8) & 255, h & 255]; }
  function pack(choices) { var v = 0; for (var i = 0; i < 8; i++) v = (v << 2) | (choices[i] & 3); return [(v >>> 8) & 255, v & 255]; }
  function unpack(b) { var v = (b[0] << 8) | b[1], out = []; for (var i = 7; i >= 0; i--) out[i] = (v >>> ((7 - i) * 2)) & 3; return out; }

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
  function clean(input, prefix) {
    var s = String(input || "").toUpperCase().replace(/[^0-9A-Z]/g, "");
    if (s.indexOf(prefix) === 0) s = s.slice(prefix.length);
    return s.replace(/O/g, "0").replace(/[IL]/g, "1").replace(/U/g, "V");
  }
  function trimName(name) {
    var chars = Array.from(String(name || "").replace(/\s+/g, " ").trim()), out = [];
    for (var i = 0; i < chars.length; i++) { if (utf8(out.concat(chars[i]).join("")).length > MAX_NAME_BYTES) break; out.push(chars[i]); }
    return out.join("");
  }

  // Layout (before obfuscation): [version, salt, choices(2), nameLen, name…, check(4)]; bytes after `salt` are XORed.
  function encode(version, salt, choices, name, extraForCheck) {
    var nb = utf8(trimName(name));
    var plain = [version, salt].concat(pack(choices), [nb.length], nb);
    var check = u32(hash32((extraForCheck || []).concat(plain), version * 7919));
    var body = plain.slice(2).concat(check), ks = keystream(salt, body.length);
    return [version, salt].concat(body.map(function (b, i) { return b ^ ks[i]; }));
  }
  function decode(bytes, version, extraForCheck) {
    if (!bytes || bytes.length < 2 + 2 + 1 + 4 || bytes[0] !== version) return null;
    var salt = bytes[1], ks = keystream(salt, bytes.length - 2);
    var body = bytes.slice(2).map(function (b, i) { return b ^ ks[i]; });
    var nameLen = body[2];
    if (body.length !== 2 + 1 + nameLen + 4) return null;
    var plain = [version, salt].concat(body.slice(0, 3 + nameLen));
    var check = body.slice(3 + nameLen);
    var want = u32(hash32((extraForCheck || []).concat(plain), version * 7919));
    for (var i = 0; i < 4; i++) if (check[i] !== want[i]) return null;
    var name = fromUtf8(body.slice(3, 3 + nameLen));
    if (name == null) return null;
    return { choices: unpack(body.slice(0, 2)), name: name, payload: plain };
  }

  function makeProfile(choices, name, salt) {
    salt = salt == null ? Math.floor(Math.random() * 256) : salt & 255;
    return "FBTI-" + group(b32(encode(V_PROFILE, salt, choices, name)));
  }
  function readProfile(input) {
    var s = clean(input, "FBTI"), bytes = unb32(s), d = decode(bytes, V_PROFILE);
    return d ? { code: "FBTI-" + group(s), key: s, choices: d.choices, name: d.name, payload: d.payload } : null;
  }
  function makeTestimony(profile, guesses, name, salt) {
    salt = salt == null ? Math.floor(Math.random() * 256) : salt & 255;
    return "ZC-" + group(b32(encode(V_TESTIMONY, salt, guesses, name, profile.payload)));
  }
  function readTestimony(profile, input) {
    var s = clean(input, "ZC"), bytes = unb32(s), d = decode(bytes, V_TESTIMONY, profile.payload);
    return d ? { code: "ZC-" + group(s), key: s, guesses: d.guesses || d.choices, name: d.name } : null;
  }
  root.FBTI_CODES = { makeProfile: makeProfile, readProfile: readProfile, makeTestimony: makeTestimony, readTestimony: readTestimony, trimName: trimName };
})(typeof window !== "undefined" ? window : globalThis);
