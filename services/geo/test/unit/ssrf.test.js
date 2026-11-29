import { test } from "node:test";
import assert from "node:assert/strict";
import { checkUrl, normalizeInput, parseIPv6, isPrivateIPv6 } from "../../src/ssrf.js";

const ok = (u) => assert.equal(checkUrl(u).ok, true, u);
const no = (u, reason) => { const r = checkUrl(u); assert.equal(r.ok, false, u); if (reason) assert.equal(r.reason, reason, u); };

test("allows ordinary public URLs", () => {
  ok("https://example.com/");
  ok("http://example.co.jp/path?q=1");
  ok("https://sub.domain.example.org:443/"); // default port is dropped
  ok("http://example.com:80/");
  ok("https://8.8.8.8/");
  ok("https://[2606:4700:4700::1111]/");
});

test("rejects other schemes, credentials and ports", () => {
  no("ftp://example.com/", "scheme");
  no("file:///etc/passwd", "scheme");
  no("javascript:alert(1)", "scheme");
  no("gopher://example.com/", "scheme");
  no("https://user:pw@example.com/", "credentials");
  no("https://example.com:8080/", "port");
  no("http://example.com:22/", "port");
  no("not a url", "invalid");
});

test("rejects localhost and internal names", () => {
  no("http://localhost/", "host");
  no("http://LOCALHOST./", "host");
  no("http://foo.localhost/", "host");
  no("http://printer.local/", "host");
  no("http://db.internal/", "host");
  no("http://intranet/", "host");
  no("https://geo.attention-alpha.com/", "host");
  no("https://preview-geo.attention-alpha.com/", "host");
});

test("rejects private and reserved IPv4 literals, including odd encodings", () => {
  for (const u of ["http://127.0.0.1/", "http://10.1.2.3/", "http://172.16.0.1/", "http://172.31.255.255/", "http://192.168.1.1/", "http://169.254.169.254/latest/meta-data", "http://0.0.0.0/", "http://100.64.0.1/", "http://224.0.0.1/", "http://255.255.255.255/", "http://2130706433/", "http://0x7f000001/", "http://0177.0.0.1/", "http://127.1/"]) no(u, "private");
  ok("http://172.32.0.1/");
});

test("rejects private IPv6 literals", () => {
  for (const u of ["http://[::1]/", "http://[::]/", "http://[fd00::1]/", "http://[fe80::1]/", "http://[::ffff:127.0.0.1]/", "http://[::ffff:10.0.0.1]/", "http://[ff02::1]/", "http://[64:ff9b::a00:1]/"]) no(u, "private");
});

test("IPv6 parsing", () => {
  assert.deepEqual(parseIPv6("::1"), [0, 0, 0, 0, 0, 0, 0, 1]);
  assert.equal(isPrivateIPv6(parseIPv6("2001:db8::1")), true);
  assert.equal(isPrivateIPv6(parseIPv6("2606:4700::1")), false);
});

test("normalizeInput adds a scheme", () => {
  assert.equal(normalizeInput(" example.com "), "https://example.com");
  assert.equal(normalizeInput("http://a.com"), "http://a.com");
  assert.equal(normalizeInput("//a.com/x"), "https://a.com/x");
  assert.equal(normalizeInput(""), "");
});

test("allowLocal is an explicit opt-in for tests", () => {
  assert.equal(checkUrl("http://127.0.0.1:8787/", { allowLocal: true }).ok, true);
  assert.equal(checkUrl("http://127.0.0.1:8787/").ok, false);
});
