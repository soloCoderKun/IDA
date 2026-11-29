import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
// @ts-expect-error 测试替身是纯 JS
import { control } from "./fake-pdfjs.mjs";

const html = readFileSync("public/sign/index.html", "utf8");
const tick = async (n = 12) => {
  for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 0));
};
const $ = (id: string) => document.getElementById(id) as any;
const tab = (name: string) => [...document.querySelectorAll<HTMLButtonElement>("#docs button")].find((b) => b.textContent!.startsWith(name))!;
let posts: any[] = [];
let signed: Set<string>;
let gated = false;
let fetched: string[] = [];
let hold: Promise<void> | null = null;
let observers: { cb: (e: any[]) => void; els: Element[] }[];

const doc = (id: string) => ({
  id,
  kind: "sign",
  name: id,
  pageCount: 1,
  sha256: "",
  signedAt: signed.has(id) ? "2026-11-25T00:00:00Z" : null,
  fields: [{ page: 1, x: 0.1, y: 0.1, width: 0.3, height: 0.1 }],
});
async function start(ids: string[]) {
  vi.resetModules();
  const fresh: any = await import("./fake-pdfjs.mjs" as string);
  Object.assign(fresh.control, { pages: control.pages, fail: control.fail, painted: control.painted });
  document.body.innerHTML = html.slice(html.indexOf("<body>") + 6, html.indexOf("</body>"));
  location.hash = "#route-route-ro.recipient-rec.mac-mac-mac-m";
  vi.stubGlobal("fetch", async (url: string, options: any = {}) => {
    const json = (v: unknown) => new Response(JSON.stringify(v));
    if (url.endsWith("/passcode")) {
      const { passcode } = JSON.parse(options.body);
      if (passcode !== "12345678") return new Response(JSON.stringify({ error: { code: "passcode_wrong" } }), { status: 403 });
      gated = false;
      return json({ ok: true });
    }
    if (gated) return new Response(JSON.stringify({ error: { code: "passcode_required", detail: { state: "issued" } } }), { status: 403 });
    if (url.endsWith("/open"))
      return json({ company: "c", title: "t", name: "n", role: "signer", contractStatus: "awaiting_signature", status: "viewed", consent: { version: "v", text: "同意" }, documents: ids.map(doc) });
    if (url.endsWith("/sign")) {
      const body = JSON.parse(options.body);
      posts.push(body);
      signed.add(body.documentId);
      return json({});
    }
    fetched.push(url);
    const body = new TextEncoder().encode(url.split("/").pop()!);
    await hold;
    return new Response(body);
  });
  // @ts-expect-error 页面脚本是纯 JS
  await import("../../public/sign/sign.js");
  await tick();
}
function draw() {
  const pad = $("pad");
  pad.getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 100 });
  const fire = (type: string, x: number, y: number) =>
    pad.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { button: 0, pointerId: 1, clientX: x, clientY: y }));
  fire("pointerdown", 30, 30);
  fire("pointermove", 150, 80);
  fire("pointermove", 270, 20);
  fire("pointerup", 270, 20);
}
function agree() {
  $("agree").checked = true;
  $("agree").dispatchEvent(new Event("change"));
}
beforeEach(() => {
  posts = [];
  signed = new Set();
  gated = false;
  fetched = [];
  hold = null;
  observers = [];
  control.pages = 1;
  control.fail = new Set();
  control.painted = [];
  vi.stubGlobal("IntersectionObserver", class {
    els: Element[] = [];
    constructor(public cb: (e: any[]) => void) {
      observers.push(this);
    }
    observe(el: Element) {
      this.els.push(el);
    }
  });
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
  });
  vi.stubGlobal("scrollTo", () => {});
  const proto = HTMLCanvasElement.prototype as any;
  proto.getContext = () => new Proxy({}, { get: () => () => {}, set: () => true });
  proto.setPointerCapture = () => {};
  Object.defineProperty(proto, "clientWidth", { configurable: true, value: 300 });
  Object.defineProperty(proto, "clientHeight", { configurable: true, value: 100 });
});

describe("CONTRACT-10 同意和签名只属于当前这份", () => {
  it("正常：写了、同意了才能签，提交的是当前文件", async () => {
    await start(["A"]);
    expect($("sign").disabled).toBe(true);
    draw();
    expect($("sign").disabled).toBe(true);
    agree();
    expect($("sign").disabled).toBe(false);
    $("sign").click();
    await tick();
    expect(posts.map((p) => p.documentId)).toEqual(["A"]);
    expect(posts[0].documentSha256).toMatch(/^[0-9a-f]{64}$/);
  });
  it("在 A 写了没签，切到 B 只勾同意：不能签", async () => {
    await start(["A", "B"]);
    draw();
    tab("B").click();
    await tick();
    agree();
    expect($("sign").disabled).toBe(true);
    $("sign").click();
    await tick();
    expect(posts).toEqual([]);
    draw();
    expect($("sign").disabled).toBe(false);
  });
  it("签完 A 自动进入 B：A 的笔迹和同意都不带过去", async () => {
    await start(["A", "B"]);
    draw();
    agree();
    $("sign").click();
    await tick();
    expect($("docName").textContent).toBe("B");
    expect($("agree").checked).toBe(false);
    agree();
    expect($("sign").disabled).toBe(true);
  });
});

describe("CONTRACT-03／10 正文画不出来就不能签", () => {
  it("单页绘制失败：签名区收起，重试成功后放行", async () => {
    control.fail.add("A:1");
    await start(["A"]);
    draw();
    agree();
    expect([$("signBox").hidden, $("sign").disabled, $("retry").hidden]).toEqual([true, true, false]);
    $("sign").disabled = false;
    $("sign").click();
    await tick();
    expect(posts).toEqual([]);
    control.fail.clear();
    $("retry").click();
    await tick();
    draw();
    agree();
    expect([$("signBox").hidden, $("sign").disabled, $("retry").hidden]).toEqual([false, false, true]);
  });
  it("后面的页绘制失败：已放行的也收回", async () => {
    control.pages = 2;
    control.fail.add("A:2");
    await start(["A"]);
    draw();
    agree();
    expect($("sign").disabled).toBe(false);
    const { cb, els } = observers.at(-1)!;
    cb([{ isIntersecting: true, target: els[1] }]);
    await tick();
    expect([$("signBox").hidden, $("sign").disabled, $("retry").hidden]).toEqual([true, true, false]);
  });
  it("旧文件后来才失败，不影响当前文件", async () => {
    control.pages = 2;
    control.fail.add("A:2");
    await start(["A", "B"]);
    const { cb, els } = observers.at(-1)!;
    tab("B").click();
    await tick();
    draw();
    agree();
    cb([{ isIntersecting: true, target: els[1] }]);
    await tick();
    expect([$("docName").textContent, $("sign").disabled]).toEqual(["B", false]);
  });
});

describe("CONTRACT-11 口令页", () => {
  const submit = async (value: string) => {
    $("code").value = value;
    $("gate").dispatchEvent(new Event("submit", { cancelable: true }));
    await tick();
  };
  it("通过前不显示任何内容；输错提示；全角数字也认", async () => {
    gated = true;
    await start(["A"]);
    expect([$("gate").hidden, $("signBox").hidden, $("title").textContent, $("who").textContent]).toEqual([false, true, "電子署名", ""]);
    await submit("00000000");
    expect([$("gateError").hidden, $("gate").hidden]).toEqual([false, false]);
    await submit("１２３４ ５６７８");
    expect([$("gate").hidden, $("title").textContent, $("docName").textContent]).toEqual([true, "t", "A"]);
  });
  it("签到一半通过状态过期：内容收起，回到口令页", async () => {
    await start(["A"]);
    draw();
    agree();
    gated = true;
    $("sign").click();
    await tick();
    expect([$("gate").hidden, $("signBox").hidden, $("title").textContent, $("docName").textContent]).toEqual([false, true, "電子署名", ""]);
    expect(document.querySelectorAll("#pages .page").length).toBe(0);
    expect(posts).toEqual([]);
  });
  /** 页面开着的时候口令失效：之后的操作要回到口令页，什么都不留。 */
  const expectGated = () => {
    expect([$("gate").hidden, $("signBox").hidden, $("docHead").hidden, $("docs").hidden]).toEqual([false, true, true, true]);
    expect([$("title").textContent, $("docName").textContent, document.querySelectorAll("#pages .page").length]).toEqual(["電子署名", "", 0]);
  };
  const exportsMade = () => {
    const made: unknown[] = [];
    URL.createObjectURL = (b: any) => (made.push(b), "blob:x");
    URL.revokeObjectURL = () => {};
    HTMLAnchorElement.prototype.click = () => {};
    return made;
  };
  it("口令有效：每次保存都向服务端要", async () => {
    const made = exportsMade();
    await start(["A"]);
    const before = fetched.length;
    $("save").click();
    await tick();
    $("save").click();
    await tick();
    expect([made.length, fetched.length - before]).toEqual([2, 2]);
  });
  it("口令失效后点保存：不导出，回到口令页，提示不被盖掉", async () => {
    const made = exportsMade();
    await start(["A"]);
    gated = true;
    $("save").click();
    await tick();
    expect(made).toEqual([]);
    expectGated();
    expect($("state").textContent).toContain("暗証番号の入力が必要です");
  });
  it("口令失效后切回看过的文件：不显示，回到口令页", async () => {
    await start(["A", "B"]);
    tab("B").click();
    await tick();
    gated = true;
    tab("A").click();
    await tick();
    expectGated();
  });
  it("保存的请求还在路上时已回到口令页：不导出", async () => {
    const made = exportsMade();
    await start(["A", "B"]);
    let release = () => {};
    hold = new Promise<void>((r) => (release = r));
    $("save").click();
    await tick();
    hold = null;
    gated = true;
    tab("B").click();
    await tick();
    release();
    await tick();
    expect(made).toEqual([]);
    expectGated();
  });
  it("重新输入口令后恢复", async () => {
    await start(["A"]);
    gated = true;
    $("save").click();
    await tick();
    await submit("12345678");
    expect([$("gate").hidden, $("docName").textContent, document.querySelectorAll("#pages .page").length]).toEqual([true, "A", 1]);
  });
});
