import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

const html = readFileSync("public/console/index.html", "utf8");
const tick = async (n = 15) => {
  for (let i = 0; i < n; i++) await new Promise((r) => realTimeout(r, 0));
};
const $ = (id: string) => document.getElementById(id) as any;
const button = (text: string) => [...document.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent!.startsWith(text))!;
let contract: any;
let calls: { method: string; path: string; body: any }[];
let slow: Record<string, Promise<void>>;
let auths: string[] = [];
const listeners: any[] = [];
const realTimeout = globalThis.setTimeout;

const doc = (id: string) => ({ id, kind: "sign", name: id, pageCount: 1, finalSha256: null });
let hash = "#sfk_testtesttesttesttest";
let refuse = false;
let late: { path: string; body: any; error?: Promise<void> } | null = null;
let reloads = 0;
/** keep=true 表示整页重新加载：地址里没有密钥，只有 sessionStorage。 */
async function start(open = true, keep = false, revisit = false) {
  vi.resetModules();
  document.body.innerHTML = html.slice(html.indexOf("<body>") + 6, html.indexOf("</body>"));
  if (!keep && !revisit) sessionStorage.clear();
  location.hash = keep ? "" : hash;
  for (const off of listeners.splice(0)) removeEventListener("hashchange", off);
  const add = globalThis.addEventListener;
  vi.stubGlobal("addEventListener", (type: string, fn: any) => {
    if (type === "hashchange") listeners.push(fn);
    add.call(globalThis, type, fn);
  });
  vi.stubGlobal("fetch", async (url: string, options: any = {}) => {
    const path = url.replace("/v1", "");
    auths.push(options.headers?.Authorization);
    if (refuse) return new Response(JSON.stringify({ error: { code: "unauthorized" } }), { status: 401 });
    const method = options.method ?? "GET";
    const body = typeof options.body === "string" ? JSON.parse(options.body) : options.body;
    calls.push({ method, path, body });
    const json = (v: unknown) => new Response(JSON.stringify(v));
    if (path === "/contracts" && method === "GET") return json({ contracts: [{ id: "c", title: contract.title, status: contract.status, signed: 0, signers: 1 }] });
    if (path === "/dev/mail") return json({ mail: [] });
    if (path.endsWith("/fields")) contract = { ...contract, fields: body.fields };
    if (path.endsWith("/recipients")) contract = { ...contract, recipients: body.recipients.map((r: any, i: number) => ({ id: `r${i + 1}`, documents: [], ...r })) };
    if (late && path.endsWith(late.path)) {
      if (late.error) await late.error;
      return new Response(late.body, { status: 422 });
    }
    if (path.endsWith("/links")) return json({ links: [{ recipientId: "r1", name: "架空 太郎", url: "https://sign.test/x" }] });
    if (path.includes("/documents?")) await slow.upload;
    if (path.endsWith("/send")) {
      contract = { ...contract, status: "awaiting_signature", passcode: body.passcode };
      return json({ contract, links: [{}], passcodes: body.passcode ? [{ recipientId: "r1", name: "王", passcode: "11112222" }] : [] });
    }
    if (path.endsWith("/passcode")) return json({ passcode: "33334444" });
    if (path.endsWith("/cancel")) contract = { ...contract, status: "cancelled", cancelReason: body.reason, cancelledBy: "x" };
    const pdf = /documents\/(\w+)\/(source|final)\.pdf/.exec(path);
    if (pdf) {
      await slow[pdf[1]];
      return new Response(new TextEncoder().encode(pdf[1]));
    }
    return json(contract);
  });
  // @ts-expect-error 页面脚本是纯 JS
  await import("../../public/console/console.js");
  await tick();
  if (!open) return;
  document.querySelector<HTMLButtonElement>("#list button")!.click();
  await tick();
}
beforeEach(() => {
  calls = [];
  auths = [];
  refuse = false;
  late = null;
  reloads = 0;
  vi.stubGlobal("setTimeout", (fn: any, ms = 0) => (ms >= 1000 ? 0 : realTimeout(fn, ms))); // 延时刷新不留到测试结束之后
  location.reload = () => void reloads++;
  hash = "#sfk_testtesttesttesttest";
  slow = {};
  contract = {
    id: "c",
    title: "契約",
    status: "draft",
    passcode: false,
    documents: [doc("A"), doc("B")],
    recipients: [{ id: "r1", role: "signer", name: "王", email: "old@example.test", status: "unopened", documents: [] }],
    fields: [],
  };
  vi.stubGlobal("IntersectionObserver", class {
    observe() {}
  });
  vi.stubGlobal("scrollTo", () => {});
  (HTMLCanvasElement.prototype as any).getContext = () => null;
});
const edit = (index: number, value: string) => {
  const input = document.querySelector(".person")!.children[index] as HTMLInputElement;
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
};

describe("测试台 CONTRACT-03／04", () => {
  it("改了邮箱没保存：两个发起都禁用；硬点也不发；保存后才发", async () => {
    await start();
    edit(2, "new@example.test");
    expect([button("发起（只给链接）").disabled, button("发起并发邮件").disabled]).toEqual([true, true]);
    button("发起并发邮件").disabled = false;
    button("发起并发邮件").click();
    await tick();
    expect(calls.some((c) => c.path.endsWith("/send"))).toBe(false);
    expect($("msg").textContent).toContain("还没保存");
    button("保存参与人").click();
    await tick();
    button("发起并发邮件").click();
    await tick();
    expect(calls.find((c) => c.path.endsWith("/recipients"))!.body.recipients[0].email).toBe("new@example.test");
    expect(calls.find((c) => c.path.endsWith("/send"))!.body).toEqual({ delivery: "email", passcode: true });
  });
  it("只给链接不发邮件；口令只显示一次，刷新就没了", async () => {
    await start();
    button("发起（只给链接）").click();
    await tick();
    expect(calls.find((c) => c.path.endsWith("/send"))!.body.delivery).toBe("link");
    expect($("side").textContent).toContain("11112222");
    button("刷新").click();
    await tick();
    expect($("side").textContent).not.toContain("11112222");
    button("重新给口令").click();
    await tick();
    expect($("side").textContent).toContain("33334444");
  });
  it("可以关口令", async () => {
    await start();
    $("usePasscode").checked = false;
    button("发起（只给链接）").click();
    await tick();
    expect(calls.find((c) => c.path.endsWith("/send"))!.body.passcode).toBe(false);
    expect($("side").textContent).toContain("没有用口令");
  });
});

describe("测试台 CONTRACT-10 签名框跟着那一页所属的文件", () => {
  const place = () => document.querySelector(".page")!.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: 10, clientY: 10 }));
  it("放在当前显示的文件上；再点一下移除", async () => {
    await start();
    (document.querySelector(".page") as any).getBoundingClientRect = () => ({ left: 0, top: 0, width: 600, height: 800 });
    button("给 王").click();
    await tick(2);
    place();
    await tick();
    expect(contract.fields).toHaveLength(1);
    expect(contract.fields[0]).toMatchObject({ documentId: "A", recipientId: "r1", page: 1 });
    document.querySelector<HTMLElement>(".mark")!.click();
    await tick();
    expect(contract.fields).toEqual([]);
  });
  it("先选 A 再选 B，A 后到：显示的是 B", async () => {
    let release = () => {};
    await start();
    slow.A = new Promise<void>((r) => (release = r));
    const tabs = () => [...document.querySelectorAll<HTMLButtonElement>("#docTabs button")];
    tabs()[0].click();
    await tick(3);
    tabs()[1].click();
    await tick();
    const shown = document.querySelector(".page");
    release();
    await tick();
    expect(document.querySelector(".page")).toBe(shown);
    expect(document.querySelectorAll("#pages > .pages")).toHaveLength(1);
  });
});

describe("测试台 CONTRACT-05 取消", () => {
  it("不写理由不取消", async () => {
    contract.status = "awaiting_signature";
    await start();
    vi.stubGlobal("prompt", () => "  ");
    button("取消合同").click();
    await tick();
    expect(calls.some((c) => c.path.endsWith("/cancel"))).toBe(false);
    vi.stubGlobal("prompt", () => "金額の誤り");
    button("取消合同").click();
    await tick();
    expect($("view").textContent).toContain("金額の誤り");
  });
});

describe("测试台 密钥", () => {
  const enter = async (value: string) => {
    $("key").value = value;
    $("keyForm").dispatchEvent(new Event("submit", { cancelable: true }));
    await tick();
  };
  it("没带密钥：不请求，提示要填，不说成密钥不对", async () => {
    hash = "";
    await start(false);
    expect(auths).toEqual([]);
    expect($("keyForm").hidden).toBe(false);
    expect($("msg").textContent).toContain("先填");
  });
  it("粘贴密钥或整条网址都认；乱写的提示", async () => {
    hash = "";
    await start(false);
    await enter("hello");
    expect($("msg").textContent).toContain("认不出");
    expect(auths).toEqual([]);
    await enter("  https://sign.test/console/#sfk_pastedpastedpastedpasted \n");
    expect(auths[0]).toBe("Bearer sfk_pastedpastedpastedpasted");
    expect([$("keyForm").hidden, $("key").value, $("msg").textContent]).toEqual([true, "", "准备好了"]);
  });
  it("网址带的密钥用完从地址栏拿掉", async () => {
    await start(false);
    expect([location.hash, auths[0]]).toEqual(["", "Bearer sfk_testtesttesttesttest"]);
  });
  it("密钥失效：提示重新粘贴，输入框还在", async () => {
    refuse = true;
    await start(false);
    expect([$("keyForm").hidden, $("msg").textContent]).toEqual([false, "密钥不对或已失效，请重新粘贴"]);
  });
});

describe("测试台 CONTRACT-08 切换公司", () => {
  const A = "sfk_aaaaaaaaaaaaaaaaaaaaaaaa";
  const B = "sfk_bbbbbbbbbbbbbbbbbbbbbbbb";
  const change = async (key: string) => {
    location.hash = `#${key}`;
    dispatchEvent(new Event("hashchange"));
    await tick();
  };
  const everything = () => ["view", "pages", "docTabs", "list", "mail", "side"].map((id) => $(id).textContent + $(id).innerHTML).join("");
  /** 以 A 公司打开一份已发起、口令还显示着的合同。 */
  async function openA() {
    hash = `#${A}`;
    contract.title = "A社の契約";
    await start();
    button("发起（只给链接）").click();
    await tick();
    expect(everything()).toContain("A社の契約");
    expect(everything()).toContain("11112222");
  }
  it("切换成功：旧合同、PDF、参与人、口令立刻清空，从干净页面用新密钥重新开始", async () => {
    await openA();
    await change(B);
    expect(reloads).toBe(1);
    expect(everything()).toBe("");
    expect(auths.every((a) => a === `Bearer ${A}`)).toBe(true);
    contract = { ...contract, id: "c2", title: "B社の契約", status: "draft" };
    auths = [];
    await start(false, true);
    expect(auths.every((a) => a === `Bearer ${B}`)).toBe(true);
    expect(everything()).toContain("B社の契約");
    expect(everything()).not.toContain("A社の契約");
    expect(everything()).not.toContain("11112222");
  });
  it("新密钥无效：旧内容也不留", async () => {
    await openA();
    refuse = true;
    await change(B);
    await start(false, true);
    expect(everything()).not.toContain("A社の契約");
    expect([$("keyForm").hidden, $("msg").textContent]).toEqual([false, "密钥不对或已失效，请重新粘贴"]);
  });
  it("旧公司的 PDF、列表晚回来：写不进页面，也不拿新密钥去请求旧合同", async () => {
    hash = `#${A}`;
    await start();
    let release = () => {};
    slow.B = new Promise<void>((r) => (release = r));
    [...document.querySelectorAll<HTMLButtonElement>("#docTabs button")][1].click();
    await tick(3);
    await change(B);
    const before = auths.length;
    release();
    await tick();
    expect(everything()).toBe("");
    expect(auths.length).toBe(before);
    expect($("msg").className).not.toContain("error");
  });
  it("粘贴另一家的密钥同样清空；粘贴同一个密钥不重来", async () => {
    await openA();
    $("key").value = A;
    $("keyForm").dispatchEvent(new Event("submit", { cancelable: true }));
    await tick();
    expect(reloads).toBe(0);
    $("key").value = B;
    $("keyForm").dispatchEvent(new Event("submit", { cancelable: true }));
    await tick();
    expect([reloads, everything()]).toEqual([1, ""]);
  });
  for (const bad of ["sfk_short", "sfk_", "foo", "sfk_aaaa%20bbbb"]) {
    it(`已有 A 公司会话，重新打开页面带了认不出的密钥（${bad}）：不以 A 身份请求，不显示 A`, async () => {
      hash = `#${A}`;
      contract.title = "A社の契約";
      await start();
      auths = [];
      hash = `#${bad}`;
      await start(false, false, true);
      expect(auths).toEqual([]);
      expect(everything()).not.toContain("A社の契約");
      expect([$("keyForm").hidden, location.hash, sessionStorage.getItem("signflow")]).toEqual([false, "", null]);
      expect($("msg").textContent).toContain("密钥不完整");
    });
    it(`同页换成认不出的密钥（${bad}）：清空 A，之后的旧请求不写回`, async () => {
      hash = `#${A}`;
      contract.title = "A社の契約";
      await start();
      let release = () => {};
      slow.B = new Promise<void>((r) => (release = r));
      [...document.querySelectorAll<HTMLButtonElement>("#docTabs button")][1].click();
      await tick(3);
      const before = auths.length;
      await change(bad);
      release();
      await tick();
      expect([everything(), auths.length - before, sessionStorage.getItem("signflow")]).toEqual(["", 0, null]);
      expect($("msg").textContent).toContain("密钥不完整");
      await start(false, true);
      expect(auths.length).toBe(before);
    });
  }
  it("认不出之后再填 B：整页重来，旧操作不会用 B 的密钥续做", async () => {
    await openA();
    await change("sfk_short");
    $("key").value = B;
    $("keyForm").dispatchEvent(new Event("submit", { cancelable: true }));
    await tick();
    expect(reloads).toBe(1);
    expect(auths.every((a) => a === `Bearer ${A}`)).toBe(true);
  });
  it("多步操作跑到一半换公司：后半段不再发请求", async () => {
    hash = `#${A}`;
    await start();
    let release = () => {};
    slow.upload = new Promise<void>((r) => (release = r));
    const input = document.querySelector<HTMLInputElement>("input[type=file]")!;
    Object.defineProperty(input, "files", { value: [new File(["1"], "1.pdf"), new File(["2"], "2.pdf")] });
    input.dispatchEvent(new Event("change"));
    await tick(3);
    const posts = () => calls.filter((c) => c.method === "POST" && c.path.includes("/documents?")).length;
    expect(posts()).toBe(1);
    await change("sfk_short");
    release();
    await tick();
    expect(posts()).toBe(1);
  });
  /** 响应头先到、正文晚到的 422，正文里有姓名和文件名。 */
  const slow422 = () => {
    let release = () => {};
    late = {
      path: "/send",
      body: new ReadableStream({
        start(c) {
          release = () => {
            c.enqueue(new TextEncoder().encode(JSON.stringify({ error: { code: "signer_without_field", detail: { recipients: [{ name: "架空 太郎" }], documents: [{ name: "架空文書" }] } } })));
            c.close();
          };
        },
      }),
    };
    return () => release();
  };
  for (const [name, key] of [["认不出的密钥", "sfk_short"], ["另一家的密钥", B]] as const)
    it(`422 正文晚到，期间换成${name}：提示不变，不出现旧公司的人名文件名`, async () => {
      hash = `#${A}`;
      await start();
      const release = slow422();
      button("发起（只给链接）").click();
      await tick();
      await change(key);
      const before = $("msg").textContent;
      release();
      await tick();
      expect($("msg").textContent).toBe(before);
      expect(document.body.textContent).not.toContain("架空");
    });
  it("会话没变：照常显示校验原因和名字", async () => {
    hash = `#${A}`;
    await start();
    const release = slow422();
    button("发起（只给链接）").click();
    await tick();
    release();
    await tick();
    expect($("msg").textContent).toBe("还有签署人没放签名框：架空 太郎、架空文書");
  });
  it("网络失败、复制完成晚到：期间换公司也不写回", async () => {
    await openA();
    button("显示链接").click();
    await tick();
    let copied = () => {};
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: () => new Promise<void>((r) => (copied = r)) } });
    button("复制").click();
    await tick(2);
    await change("sfk_short");
    const before = $("msg").textContent;
    copied();
    await tick();
    expect($("msg").textContent).toBe(before);

    hash = `#${A}`;
    contract.status = "draft";
    await start();
    let fail = () => {};
    late = { path: "/send", body: null, error: new Promise<void>((_, no) => (fail = () => no(new Error("架空の通信エラー")))) };
    button("发起（只给链接）").click();
    await tick(3);
    await change("sfk_short");
    const prompt_ = $("msg").textContent;
    fail();
    await tick();
    expect($("msg").textContent).toBe(prompt_);
  });
});
