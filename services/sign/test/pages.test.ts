import { describe, expect, it } from "vitest";
// @ts-expect-error 页面脚本是纯 JS
import { participantsChanged } from "../public/console/participants.js";
// @ts-expect-error 页面脚本是纯 JS
import { createViewer } from "../public/sign/viewer.js";

const tick = () => new Promise((r) => setTimeout(r, 0));
function setup(step: "load" | "digest" | "render") {
  const gates: Record<string, () => void> = {};
  const gate = (name: string, doc: string) =>
    name === step ? new Promise<void>((r) => (gates[doc] = r)) : Promise.resolve();
  let mounted: { doc?: string } | null = null;
  const viewer = createViewer({
    load: async (d: { id: string }) => (await gate("load", d.id), d.id),
    digest: async (bytes: string) => (await gate("digest", bytes), `sha-${bytes}`),
    createHost: () => ({}),
    render: async (host: { doc?: string }, d: { id: string }) => {
      await gate("render", d.id);
      host.doc = d.id;
    },
    mount: (host: { doc?: string } | null) => (mounted = host),
  });
  return { viewer, gates, mounted: () => mounted?.doc ?? null };
}

describe("CONTRACT-03／#59 A2 签署页：看的是哪份，签的就是哪份", () => {
  for (const step of ["load", "digest", "render"] as const)
    it(`先选 A 再选 B，A 的 ${step} 最后才完成：显示和提交都是 B`, async () => {
      const t = setup(step);
      const a = t.viewer.open({ id: "A" });
      await tick();
      const b = t.viewer.open({ id: "B" });
      await tick();
      expect([t.viewer.shown, t.mounted()]).toEqual([null, null]);
      t.gates.B();
      await b;
      expect([t.viewer.shown, t.mounted()]).toEqual([{ id: "B", sha256: "sha-B" }, "B"]);
      t.gates.A();
      expect(await a).toBeNull();
      expect([t.viewer.shown, t.mounted()]).toEqual([{ id: "B", sha256: "sha-B" }, "B"]);
    });
  it("新文件还没显示出来之前，旧文件已经不能签", async () => {
    const t = setup("render");
    const a = t.viewer.open({ id: "A" });
    await tick();
    t.gates.A();
    await a;
    void t.viewer.open({ id: "B" });
    expect([t.viewer.shown, t.mounted()]).toEqual([null, null]);
  });
  it("渲染失败时不能签", async () => {
    const viewer = createViewer({
      load: async () => "x",
      digest: async () => "x",
      createHost: () => ({}),
      render: async () => {
        throw new Error("broken");
      },
      mount: () => undefined,
    });
    await expect(viewer.open({ id: "A" })).rejects.toThrow("broken");
    expect(viewer.shown).toBeNull();
  });
});

describe("CONTRACT-03／04 测试台：没保存的参与人不能发起", () => {
  const saved = [{ id: "r1", role: "signer", name: "王様", email: "old@example.test" }];
  it("没改过：可以", () => {
    expect(participantsChanged(saved, [{ ...saved[0] }])).toBe(false);
    expect(participantsChanged(saved, [{ ...saved[0] }, { role: "signer", name: "", email: null }])).toBe(false);
  });
  it("改了邮箱、新增签署人、只填了邮箱、改了角色、清空姓名：都算没保存", () => {
    for (const rows of [
      [{ ...saved[0], email: "new@example.test" }],
      [{ ...saved[0] }, { role: "signer", name: "鈴木", email: null }],
      [{ ...saved[0] }, { role: "signer", name: "", email: "x@example.test" }],
      [{ ...saved[0], role: "viewer" }],
      [{ ...saved[0], name: "" }],
    ])
      expect(participantsChanged(saved, rows)).toBe(true);
  });
});
