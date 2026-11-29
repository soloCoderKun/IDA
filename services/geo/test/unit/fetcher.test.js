import { test } from "node:test";
import assert from "node:assert/strict";
import { safeFetch, Budget, LIMITS } from "../../src/fetcher.js";

const res = (status, body = "", headers = {}) => new Response(body, { status, headers });

test("follows redirects but re-checks each hop", async () => {
  const seen = [];
  const fetchImpl = async (u) => { seen.push(u); return u === "https://a.com/" ? res(301, "", { location: "http://127.0.0.1/admin" }) : res(200, "x"); };
  await assert.rejects(safeFetch("https://a.com/", { fetchImpl }), (e) => e.code === "blocked");
  assert.deepEqual(seen, ["https://a.com/"]);
});

test("stops after too many redirects", async () => {
  let n = 0;
  const fetchImpl = async () => res(302, "", { location: `https://a.com/${++n}` });
  await assert.rejects(safeFetch("https://a.com/", { fetchImpl }), (e) => e.code === "redirects");
  assert.equal(n, LIMITS.maxRedirects + 1);
});

test("refuses redirects off the site for site-level files", async () => {
  const fetchImpl = async () => res(301, "", { location: "https://evil.example.net/robots.txt" });
  await assert.rejects(safeFetch("https://a.com/robots.txt", { fetchImpl, sameHost: "a.com" }), (e) => e.code === "offhost");
  const ok = async (u) => u.includes("www.") ? res(200, "ok") : res(301, "", { location: "https://www.a.com/robots.txt" });
  assert.equal((await safeFetch("https://a.com/robots.txt", { fetchImpl: ok, sameHost: "a.com" })).text, "ok");
});

test("caps body size", async () => {
  const big = "a".repeat(3000);
  const r = await safeFetch("https://a.com/", { fetchImpl: async () => res(200, big), maxBytes: 1000 });
  assert.equal(r.text.length, 1000);
  assert.equal(r.truncated, true);
});

test("enforces the subrequest budget", async () => {
  const budget = new Budget(1);
  const fetchImpl = async () => res(200, "x");
  await safeFetch("https://a.com/", { fetchImpl, budget });
  await assert.rejects(safeFetch("https://a.com/", { fetchImpl, budget }), (e) => e.code === "budget");
});

test("maps network errors and timeouts", async () => {
  await assert.rejects(safeFetch("https://a.com/", { fetchImpl: async () => { throw new TypeError("fail"); } }), (e) => e.code === "network");
  await assert.rejects(safeFetch("https://a.com/", { fetchImpl: async () => { const e = new Error("t"); e.name = "TimeoutError"; throw e; } }), (e) => e.code === "timeout");
});

test("decodes declared charsets", async () => {
  const bytes = new Uint8Array([0x82, 0xa0]); // "あ" in Shift_JIS
  const r = await safeFetch("https://a.com/", { fetchImpl: async () => new Response(bytes, { headers: { "content-type": "text/html; charset=shift_jis" } }) });
  assert.equal(r.text, "あ");
});
