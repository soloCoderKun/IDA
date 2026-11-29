import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { hit, hashKey, prune } from "../../src/ratelimit.js";

// Minimal D1-compatible wrapper over node:sqlite, running the real migration.
function fakeD1() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../../migrations/0001_init.sql", import.meta.url), "utf8"));
  return {
    raw: db,
    prepare(sql) {
      let args = [];
      const stmt = { bind: (...a) => { args = a; return stmt; }, first: async () => db.prepare(sql).get(...args) ?? null, run: async () => db.prepare(sql).run(...args), all: async () => ({ results: db.prepare(sql).all(...args) }) };
      return stmt;
    },
  };
}

test("allows up to the limit, then refuses", async () => {
  const db = fakeD1();
  const o = { salt: "s", scope: "report", ip: "1.2.3.4", limit: 3 };
  for (let i = 1; i <= 3; i++) assert.equal((await hit(db, o)).ok, true);
  const r = await hit(db, o);
  assert.equal(r.ok, false);
  assert.equal(r.count, 4);
  assert.equal((await hit(db, { ...o, ip: "5.6.7.8" })).ok, true, "other IPs are independent");
  assert.equal((await hit(db, { ...o, scope: "lead" })).ok, true, "scopes are independent");
});

test("resets the next day", async () => {
  const db = fakeD1();
  const o = { salt: "s", scope: "report", ip: "1.2.3.4", limit: 1 };
  await hit(db, { ...o, now: new Date("2026-11-28T10:00:00Z") });
  assert.equal((await hit(db, { ...o, now: new Date("2026-11-28T20:00:00Z") })).ok, false);
  assert.equal((await hit(db, { ...o, now: new Date("2026-11-29T00:01:00Z") })).ok, true);
});

test("never stores the IP, and keys rotate daily", async () => {
  const db = fakeD1();
  await hit(db, { salt: "s", scope: "report", ip: "203.0.113.9" });
  const rows = db.raw.prepare("SELECT * FROM usage").all();
  assert.equal(rows.length, 1);
  assert.ok(!JSON.stringify(rows).includes("203.0.113.9"));
  assert.notEqual(await hashKey("s", "2026-11-28", "report", "x"), await hashKey("s", "2026-11-29", "report", "x"));
  assert.notEqual(await hashKey("s", "d", "report", "x"), await hashKey("t", "d", "report", "x"));
});

test("peek does not count; prune drops old days", async () => {
  const db = fakeD1();
  const o = { salt: "s", scope: "report", ip: "1", limit: 1 };
  assert.equal((await hit(db, { ...o, peek: true })).count, 0);
  await hit(db, { ...o, now: new Date("2026-11-01T00:00:00Z") });
  await prune(db, new Date("2026-11-29T00:00:00Z"));
  assert.equal(db.raw.prepare("SELECT COUNT(*) AS n FROM usage").get().n, 0);
});

test("no database: always allowed (local dev)", async () => {
  assert.equal((await hit(undefined, { salt: "s", scope: "report", ip: "1" })).ok, true);
});
