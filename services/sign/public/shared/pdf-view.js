import * as pdfjs from "/vendor/pdfjs/pdf.min.mjs";

pdfjs.GlobalWorkerOptions.workerSrc = "/vendor/pdfjs/pdf.worker.min.mjs";

/**
 * 把 PDF 画进 host。每页一个 .page。第一页先画好才返回（画不出来就抛错），其余滚到附近才画。
 * onPage(el, 页码) 用来放签名框；onFail(错误) 在之后的页画不出来时调用。width 是将要显示的宽度。
 */
export async function renderPdf(host, bytes, onPage = () => {}, { onFail = () => {}, width = 0 } = {}) {
  const pdf = await pdfjs.getDocument({
    data: bytes,
    isEvalSupported: false,
    enableXfa: false,
    cMapUrl: "/vendor/pdfjs/cmaps/",
    cMapPacked: true,
    standardFontDataUrl: "/vendor/pdfjs/standard_fonts/",
    wasmUrl: "/vendor/pdfjs/wasm/",
    iccUrl: "/vendor/pdfjs/iccs/",
  }).promise;
  host.replaceChildren();
  const pages = [];
  const paint = async (el, page) => {
    if (el.dataset.painted) return;
    el.dataset.painted = "1";
    try {
      await draw(el, page);
    } catch (cause) {
      delete el.dataset.painted;
      throw cause;
    }
  };
  const draw = async (el, page) => {
    const base = page.getViewport({ scale: 1 });
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const wide = Math.max(320, el.clientWidth || width);
    const viewport = page.getViewport({ scale: (wide * ratio) / base.width });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    await page.render({ canvas, canvasContext: canvas.getContext("2d"), viewport }).promise;
    el.prepend(canvas);
  };
  const watcher = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting)
          paint(entry.target, pages[Number(entry.target.dataset.page) - 1]).catch(onFail);
    },
    { rootMargin: "800px 0px" },
  );
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    pages.push(page);
    const size = page.getViewport({ scale: 1 });
    const el = document.createElement("div");
    el.className = "page";
    el.dataset.page = String(n);
    el.style.aspectRatio = `${size.width} / ${size.height}`;
    host.append(el);
    onPage(el, n);
    if (n === 1) await paint(el, page);
    watcher.observe(el);
  }
  return pdf.numPages;
}

export function placeMark(pageEl, field, content, tag = "div") {
  const mark = document.createElement(tag);
  mark.className = "mark";
  Object.assign(mark.style, {
    left: `${field.x * 100}%`,
    top: `${field.y * 100}%`,
    width: `${field.width * 100}%`,
    height: `${field.height * 100}%`,
  });
  if (typeof content === "string") mark.textContent = content;
  else if (content) mark.append(content);
  pageEl.append(mark);
  return mark;
}
