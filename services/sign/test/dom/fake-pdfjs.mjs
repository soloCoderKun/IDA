// 代替 pdf.js：页数与各页能不能画由测试控制，其余走真实的页面代码。
export const GlobalWorkerOptions = {};
export const control = { pages: 1, fail: new Set(), painted: [] };
export function getDocument({ data }) {
  const name = new TextDecoder().decode(data);
  return {
    promise: Promise.resolve({
      numPages: control.pages,
      getPage: async (n) => ({
        getViewport: ({ scale }) => ({ width: 595 * scale, height: 842 * scale }),
        render: () => ({
          promise: control.fail.has(`${name}:${n}`)
            ? Promise.reject(new Error("paint failed"))
            : Promise.resolve(control.painted.push(`${name}:${n}`)),
        }),
      }),
    }),
  };
}
