// 2 つの独立したブラウザセッションで IDA v0.1 の主要な流れを確認する。
// 使い方: サーバーを起動したうえで  BASE_URL=http://localhost:3000 npm run e2e
// 前提: IDA_DEMO_MODE=on。AI は demo（固定出力）でも実モデルでもよい（AI の文言には依存しない）
import { createRequire } from "node:module";
// プロジェクトに playwright があればそれを、なければ環境にあるものを使う（npm i -D playwright でも可）
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SHOTS = process.env.SHOTS_DIR ?? "test-results/e2e";
mkdirSync(SHOTS, { recursive: true });

const log = (...a) => console.log("•", ...a);
const browser = await chromium.launch();
const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: Number(process.env.E2E_DSF ?? 1), locale: "ja-JP", isMobile: true, hasTouch: true };

async function session(name) {
  const ctx = await browser.newContext(phone);
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  page.on("pageerror", (e) => console.error(`[${name}] pageerror`, e.message));
  return { ctx, page, name };
}

async function shot(s, label) {
  await s.page.screenshot({ path: `${SHOTS}/${label}.png`, fullPage: true });
}

async function loginAs(s, key) {
  await s.page.goto(`${BASE}/demo`);
  await s.page.click(`button[data-persona="${key}"]`);
  await s.page.waitForURL("**/intro");
}

async function waitForText(page, text, timeout = 20000) {
  await page.getByText(text, { exact: false }).first().waitFor({ timeout });
}

// --- 0. デモデータを初期化 ---
const admin = await session("admin");
await admin.page.goto(`${BASE}/`);
await shot(admin, "00-home");
// 紹介ページ（/about）：3 言語で表示でき、体験への導線がある
for (const [lang, line] of [["ja", "最初のひとことは、あなたから。"], ["en", "The first word is yours."], ["zh", "第一句话，由你来说。"]]) {
  await admin.page.goto(`${BASE}/about?lang=${lang}`);
  await admin.page.locator(".story-lines p", { hasText: line }).waitFor({ state: "attached" });
  await admin.page.locator('.about-cta a[href="/demo"]').waitFor();
}
log("about page: ja / en / zh");
for (const [path, title] of [["/privacy?lang=ja", "プライバシーポリシー"], ["/terms?lang=ja", "利用規約"], ["/privacy?lang=en", "Privacy policy"], ["/terms?lang=zh", "用户条款"]]) {
  await admin.page.goto(`${BASE}${path}`);
  await admin.page.getByRole("heading", { level: 1, name: title }).waitFor();
}
await admin.page.locator('footer a[href^="mailto:hello@attention-alpha.com"]').waitFor({ state: "attached" });
log("legal pages and footer links");
// 言語の切り替え：選んだ言語は cookie に残り、アプリの画面にも効く。最後は日本語に戻しておく（以降の手順は日本語の文言で確認する）
await admin.page.goto(`${BASE}/demo?lang=en`);
await admin.page.waitForURL((u) => !u.search.includes("lang="));
await admin.page.getByRole("button", { name: "Reset demo data" }).waitFor();
assert.equal(await admin.page.getAttribute("html", "lang"), "en");
await admin.page.goto(`${BASE}/demo?lang=zh`);
await admin.page.getByRole("button", { name: "重置演示数据" }).waitFor();
await admin.page.goto(`${BASE}/demo?lang=ja`);
await admin.page.getByRole("button", { name: "デモデータをリセットする" }).waitFor();
log("language switch: ?lang= is remembered in a cookie and applies to app screens");
await admin.page.goto(`${BASE}/demo`);
await admin.page.getByRole("button", { name: "デモデータをリセットする" }).click();
await admin.page.waitForURL("**/demo?reset=1");
log("demo data reset");

const A = await session("葵");
const B = await session("蓮");

// --- 1. 葵：下書きを確認して承認 → 候補なし（空状態）---
await loginAs(A, "aoi");
await waitForText(A.page, "まずは、話したいことを書いてみませんか。");
await A.page.goto(`${BASE}/profile/edit`);
await shot(A, "01-aoi-edit");
// 「いつものAIで下書きする」：貼り付けた下書きが話題欄に入ることを確認してから元に戻す
await A.page.getByText("いつものAIで下書きする").first().click();
await A.page.fill("#paste", "1. テスト用の下書きその一です。\n2. テスト用の下書きその二です。");
await A.page.getByRole("button", { name: "この下書きを話題に入れる" }).click();
assert.equal(await A.page.inputValue("#topic-0"), "テスト用の下書きその一です。");
await shot(A, "02-aoi-byoai");
await A.page.reload(); // 保存していないので元の下書きに戻る
await A.page.getByRole("button", { name: "内容を確認する" }).click();
await A.page.waitForURL("**/profile/review");
await waitForText(A.page, "この内容が使われる範囲");
await shot(A, "03-aoi-review");
await A.page.getByRole("button", { name: "紹介を受け取る" }).click();
await A.page.waitForURL("**/intro");
await waitForText(A.page, "いまは、ご紹介できる方がいません。");
await shot(A, "04-aoi-empty");
log("葵: approved → empty state (no candidates yet)");

// 硬い条件の説明（デモページ）
await A.page.goto(`${BASE}/demo`);
const reason = async (key) => A.page.locator(`tr[data-candidate="${key}"] td[data-reason]`).getAttribute("data-reason");
assert.equal(await reason("ken"), "age");
assert.equal(await reason("misaki"), "intent");
assert.equal(await reason("minato"), "paused");
assert.equal(await reason("ren"), "noProfile");
await shot(A, "05-aoi-demo-explain");
log("hard conditions: 健=age, 美咲=intent, 湊=paused, 蓮=noProfile");

// --- 2. 蓮：承認 → 自動で葵さんが推薦される ---
await loginAs(B, "ren");
await B.page.goto(`${BASE}/profile/review`);
await B.page.getByRole("button", { name: "紹介を受け取る" }).click();
await B.page.waitForURL("**/intro");
await waitForText(B.page, "葵さんのことば", 45000); // 実モデルでは生成に時間がかかる
await waitForText(B.page, "AIが提案した会話のきっかけ");
const bodyText = await B.page.locator("main").innerText();
assert.ok(!/%|％/.test(bodyText), "no match percentage");
await shot(B, "06-ren-card");
log("蓮: approved → card for 葵 appears");

// --- 3. 蓮が「話してみたい」→ 待機。葵にはまだ伝わらない ---
await B.page.getByRole("button", { name: "話してみたい" }).click();
await waitForText(B.page, "相手の返事を待っています。");
await shot(B, "07-ren-waiting");
await A.page.goto(`${BASE}/intro`);
await waitForText(A.page, "蓮さんのことば");
// 最初の問いは AI が生成する（demo では固定文、実モデルでは毎回違う）ので、文言ではなく存在を確かめる
await A.page.locator(".opener p").first().waitFor();
const opener = (await A.page.locator(".opener p").first().innerText()).trim();
assert.ok(opener.length > 0, "opener is shown");
assert.equal(await A.page.getByText("相手の返事を待っています。").count(), 0);
await shot(A, "08-aoi-card");
log("葵: sees card with opener; 蓮's yes is private");

// --- 4. 葵も「話してみたい」→ 部屋がひらく ---
await A.page.getByRole("button", { name: "話してみたい" }).click();
await A.page.waitForURL("**/rooms/**");
const roomUrl = A.page.url();
await waitForText(A.page, "AIが提案した会話のきっかけ");
await shot(A, "09-aoi-room");
// 開場の問いは入力欄に入るだけ。本人が直してから送る
await A.page.getByRole("button", { name: "入力欄に入れる" }).click();
assert.ok((await A.page.inputValue("#composer")).trim().length > 0, "opener copied into the composer (not sent)");
assert.equal(await A.page.locator(".msg").count(), 0, "nothing is sent automatically");
await A.page.fill("#composer", "はじめまして、葵です。離れてみて初めて気づいた東京の好きなところ、ぜひ聞いてみたいです。");
await A.page.getByRole("button", { name: "送る" }).click();
await waitForText(A.page, "はじめまして、葵です。");
log("葵: first message sent by the human");

// 蓮：紹介ページに「会話がひらきました」→ 部屋で受信 → 返信
await B.page.goto(`${BASE}/intro`);
await waitForText(B.page, "会話がひらきました。");
await B.page.getByRole("link", { name: /会話へ/ }).first().click();
await B.page.waitForURL("**/rooms/**");
assert.equal(B.page.url(), roomUrl);
await waitForText(B.page, "はじめまして、葵です。");
await B.page.fill("#composer", "はじめまして、蓮です。夜の神田川沿いを歩くのが、戻ってきてから好きになりました。");
await B.page.getByRole("button", { name: "送る" }).click();
await waitForText(A.page, "夜の神田川沿い", 10000); // ポーリングで届く
await shot(A, "10-aoi-room-reply");
await shot(B, "11-ren-room");
log("蓮: received and replied; 葵 received the reply");

// 本人だけの振り返り（相手には見えない）→ 蓮が「会話を終える」→ 葵側は送信できなくなる
await A.page.getByText("この会話のあと、いまの気持ちは？").waitFor({ timeout: 10000 });
await A.page.getByText("また話したい", { exact: true }).click();
await waitForText(A.page, "記録しました。");
await B.page.reload();
assert.equal(await B.page.locator('input[name="reflection"]:checked').count(), 0, "reflection is private");
await B.page.getByRole("button", { name: "会話を終える" }).click();
await B.page.fill("#report", "");
await B.page.getByRole("dialog").getByRole("button", { name: "会話を終える" }).click();
await waitForText(B.page, "この会話は終了しました。");
await waitForText(A.page, "この会話は終了しました。", 10000);
assert.equal(await A.page.locator("#composer").count(), 0);
await shot(A, "10b-aoi-room-closed");
log("reflection private; conversation ended without a reason shown");

// --- 5. 第三者（健）は部屋にもAPIにも入れない ---
const C = await session("健");
await loginAs(C, "ken");
const roomId = roomUrl.split("/rooms/")[1];
const r1 = await C.page.goto(`${BASE}/rooms/${roomId}`);
assert.equal(r1.status(), 404);
// ブラウザ内の fetch で確認（プロキシ環境でもブラウザと同じ経路を通る）
const [apiGet, apiPost] = await C.page.evaluate(async (id) => {
  const g = await fetch(`/api/rooms/${id}/messages`);
  const p = await fetch(`/api/rooms/${id}/messages`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ body: "x", clientMsgId: "client-xxxxxx" }),
  });
  return [g.status, p.status];
}, roomId);
assert.equal(apiGet, 404);
assert.equal(apiPost, 404);
log("third party: room page 404, API 404");

// --- 6. 撤回：千尋が話題を取り下げる → 朔の保留中の紹介が失効 ---
const S = await session("朔");
await loginAs(S, "saku");
await waitForText(S.page, "千尋さんのことば");
await shot(S, "12-saku-card");
const D = await session("千尋");
await loginAs(D, "chihiro");
await D.page.goto(`${BASE}/settings`);
await D.page.getByRole("button", { name: "取り下げる" }).click();
await waitForText(D.page, "紹介はお休み中です。");
await S.page.reload();
await waitForText(S.page, "前回の紹介は終了しました。");
assert.equal(await S.page.getByText("千尋さんのことば").count(), 0);
await shot(S, "13-saku-after-withdraw");
// 古いカードからの同意も、サーバーが拒否する
const stale = await S.page.evaluate(async () => {
  const r = await fetch("/api/intro");
  return (await r.json()).state.kind;
});
assert.notEqual(stale, "card");
log("withdrawal: 朔's pending intro invalidated server-side");

// --- 7. 招待コードで新しい（実在想定の）ユーザーが参加 → 話題を書いて承認 ---
const N = await session("新規");
await N.page.goto(`${BASE}/`);
await N.page.getByRole("link", { name: "はじめる" }).click();
await N.page.waitForURL("**/join");
await N.page.fill("#nickname", "テスト");
await N.page.fill("#age", "28");
await N.page.getByText("18歳以上であることを確認しました").click();
await N.page.getByText("友人", { exact: true }).click();
// 規約に同意しないと参加できない（ブラウザの必須チェック）→ 同意して参加
await N.page.getByText("利用規約とプライバシーポリシーに同意します").click();
await N.page.getByRole("button", { name: "参加する" }).click();
await N.page.waitForURL("**/profile/edit");
await N.page.fill("#topic-0", "最近、地方移住について調べています。");
await N.page.fill("#topic-1", "銭湯めぐりの話なら、いくらでもできます。");
await N.page.getByRole("button", { name: "内容を確認する" }).click();
await N.page.waitForURL("**/profile/review");
await N.page.getByRole("button", { name: "紹介を受け取る" }).click();
await N.page.waitForURL("**/intro");
// 友人どうしで条件の合う美咲さん（架空）が紹介される
await waitForText(N.page, "美咲さんのことば", 45000);
await shot(N, "15-newuser-card");
log("new user: joined with invite → approved → introduced to 美咲 (friend)");

// --- 7b. 問いの交換：届いた問いに答える／自分の問いを出し、答えから会話をひらく ---
await N.page.goto(`${BASE}/questions`);
await waitForText(N.page, "美咲さんからの問い");
await N.page.fill('article[data-question="美咲"] textarea', "温泉が近い町に住んだら、毎日が少し旅行みたいでした。");
await N.page.locator('article[data-question="美咲"]').getByRole("button", { name: "答える" }).click();
await waitForText(N.page, "答えました");
await N.page.fill("#q-text", "最近、誰かに話してみたいと思ったことは何ですか？");
await N.page.getByRole("button", { name: "問いを届ける" }).click();
await waitForText(N.page, "人に届きました");
await waitForText(N.page, "デモ用の自動回答"); // 架空の美咲さんが固定の回答を返す
await shot(N, "16-question-answers");
await N.page.locator('button[data-talk="美咲"]').click();
await N.page.waitForURL("**/rooms/**");
await waitForText(N.page, "問いの交換から生まれた会話のきっかけ");
await shot(N, "17-question-room");
log("question exchange: answered 美咲's question; asked one, got a labelled demo answer, opened a room");

// --- 8. 観察メモ ---
await admin.page.goto(`${BASE}/demo`);
const k = async (key) => admin.page.locator(`td[data-k="${key}"]`).innerText();
assert.equal(Number(await k("rooms")) >= 2, true);
assert.equal(await k("firstSent"), "1");
assert.equal(await k("replied"), "1");
assert.match(await k("reflections"), /また話したい 1/);
await shot(admin, "14-demo-observation");
log("observation: firstSent=1 replied=1");

// --- 9. ログイン中にデモデータがリセットされても、保存操作でエラー画面にならない ---
const X = await session("期限切れ");
await loginAs(X, "aoi");
await X.page.goto(`${BASE}/profile/edit`);
await admin.page.goto(`${BASE}/demo`);
await admin.page.getByRole("button", { name: "デモデータをリセットする" }).click();
await admin.page.waitForURL("**/demo?reset=1");
await X.page.getByRole("button", { name: "内容を確認する" }).click();
await X.page.waitForURL("**/demo?expired=1");
await waitForText(X.page, "ログインの有効期限が切れました");
assert.equal(await X.page.getByText("Application error").count(), 0);
log("expired session: redirected to /demo with a notice (no error page)");

await browser.close();
console.log("\nE2E OK");
