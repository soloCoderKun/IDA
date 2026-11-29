/**
 * 一次只认一份「已展示」的文件。
 * 每次打开都画进新容器，只有仍被选中的那次才挂上去；挂上之前 shown 一直是 null，不能签。
 * shown 里的 sha256 按实际展示的字节算，提交时用它：看的是哪份，签的就是哪份。
 * 正文画不出来（包括之后才画的页）就收回 shown，重新打开成功才放行。
 */
export function createViewer({ load, render, digest, createHost, mount, onFail = () => {} }) {
  let turn = 0;
  let shown = null;
  return {
    get shown() {
      return shown;
    },
    async open(doc) {
      const mine = ++turn;
      let failed = false;
      shown = null;
      mount(null);
      const bytes = await load(doc);
      if (mine !== turn) return null;
      const sha256 = await digest(bytes);
      if (mine !== turn) return null;
      const host = createHost();
      await render(host, doc, bytes, (cause) => {
        failed = true;
        if (mine !== turn) return;
        shown = null;
        onFail(cause);
      });
      if (mine !== turn || failed) return null;
      mount(host);
      shown = { id: doc.id, sha256 };
      return shown;
    },
    close() {
      turn++;
      shown = null;
      mount(null);
    },
  };
}
