import { test } from "node:test";
import assert from "node:assert/strict";
import { buildLeadMail } from "../../src/mail.js";

const decodeBody = (raw) => new TextDecoder().decode(Uint8Array.from(atob(raw.split("\r\n\r\n")[1].replace(/\r\n/g, "")), (c) => c.charCodeAt(0)));
const header = (raw, name) => raw.split("\r\n\r\n")[0].split("\r\n").find((l) => l.startsWith(name + ":"));

test("lead mail: subject, reply-to, all fields", () => {
  const m = buildLeadMail({ id: 7, name: "山田 花子", email: "hanako@example.co.jp", company: "Example", website: "https://example.co.jp/", message: "見積りをお願いします。\n2行目", lang: "ja", score: 48, plans: "full,monitor", time: "平日午後" }, { now: new Date("2026-11-30T01:00:00Z") });
  assert.equal(m.subject, "[GEO] お見積り依頼: https://example.co.jp/ (48)");
  assert.equal(m.from, "noreply@attention-alpha.com");
  assert.equal(m.to, "kunjob1024@gmail.com");
  assert.match(header(m.raw, "Reply-To"), /<hanako@example\.co\.jp>$/);
  assert.match(header(m.raw, "Subject"), /^Subject: =\?UTF-8\?B\?/);
  const body = decodeBody(m.raw);
  for (const s of ["山田 花子", "hanako@example.co.jp", "Example", "スコア: 48", "詳細診断と改善プラン、月次モニタリング", "平日午後", "見積りをお願いします。", "2行目", "ID: 7"]) assert.ok(body.includes(s), s);
});

test("lead mail: no header injection, preview tag, missing values", () => {
  const m = buildLeadMail({ name: "x\r\nBcc: evil@example.com", email: "a@b.co", website: "site\r\nBcc: e@x.com", lang: "en" }, { env: "preview" });
  const head = m.raw.split("\r\n\r\n")[0];
  assert.ok(!/^Bcc:/m.test(head));
  assert.match(m.subject, /^\[preview\] \[GEO\] お見積り依頼: site Bcc: e@x\.com \(-\)$/);
  assert.ok(m.raw.split("\r\n\r\n")[1].split("\r\n").every((l) => l.length <= 76));
});
