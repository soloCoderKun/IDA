/** 手写签名板。只记笔画坐标（0..1），不产生图片。 */
export class InkPad {
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.strokes = [];
    this.current = null;
    canvas.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || this.current) return;
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      this.pointer = e.pointerId;
      this.current = [this.at(e)];
      this.draw();
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!this.current || e.pointerId !== this.pointer) return;
      // 有的浏览器会返回空列表，那就用事件本身。
      const merged = e.getCoalescedEvents?.() ?? [];
      for (const p of merged.length ? merged : [e]) {
        const point = this.at(p);
        const last = this.current.at(-1);
        if (this.current.length < 2000 && Math.hypot(point[0] - last[0], point[1] - last[1]) > 0.002)
          this.current.push(point);
      }
      this.draw();
    });
    const end = (e) => {
      if (!this.current || e.pointerId !== this.pointer) return;
      if (this.strokes.length < 200) this.strokes.push(this.current);
      this.current = null;
      this.draw();
      this.onChange();
    };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    new ResizeObserver(() => this.resize()).observe(canvas);
  }
  at(e) {
    const r = this.canvas.getBoundingClientRect();
    const clamp = (v) => Math.round(Math.min(1, Math.max(0, v)) * 10000) / 10000;
    return [clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height)];
  }
  // 笔画按下笔时的签名板比例保存；画面转向后比例会变，所以已有笔画时不跟着拉伸。
  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    if (!this.strokes.length && !this.current) this.aspect = w / h;
    const d = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(w * d);
    this.canvas.height = Math.round(h * d);
    this.draw();
  }
  draw() {
    const c = this.canvas.getContext("2d");
    const { width, height } = this.canvas;
    c.clearRect(0, 0, width, height);
    c.lineWidth = 2.4 * (window.devicePixelRatio || 1);
    c.lineCap = c.lineJoin = "round";
    c.strokeStyle = getComputedStyle(this.canvas).color;
    for (const line of this.current ? [...this.strokes, this.current] : this.strokes) {
      c.beginPath();
      line.forEach(([x, y], i) => (i ? c.lineTo(x * width, y * height) : c.moveTo(x * width, y * height)));
      c.stroke();
    }
  }
  clear() {
    this.strokes = [];
    this.current = null;
    this.resize();
    this.onChange();
  }
  get length() {
    let total = 0;
    for (const line of this.strokes)
      for (let i = 1; i < line.length; i++)
        total += Math.hypot((line[i][0] - line[i - 1][0]) * this.aspect, line[i][1] - line[i - 1][1]);
    return total;
  }
  get ink() {
    return { aspect: Math.min(10, Math.max(0.2, this.aspect)), strokes: this.strokes };
  }
}

/** 把笔画变成可以放进签名框的 SVG（预览用）。 */
export function inkSvg({ aspect, strokes }) {
  const ns = "http://www.w3.org/2000/svg";
  const points = strokes.flat().map(([x, y]) => [x * aspect, y]);
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [l, t] = [Math.min(...xs), Math.min(...ys)];
  const [w, h] = [Math.max(Math.max(...xs) - l, 0.01), Math.max(Math.max(...ys) - t, 0.01)];
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", `${l - w * 0.05} ${t - h * 0.05} ${w * 1.1} ${h * 1.1}`);
  for (const line of strokes) {
    const path = document.createElementNS(ns, "polyline");
    path.setAttribute("points", line.map(([x, y]) => `${x * aspect},${y}`).join(" "));
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "1.6");
    path.setAttribute("vector-effect", "non-scaling-stroke");
    path.setAttribute("stroke-linecap", "round");
    svg.append(path);
  }
  return svg;
}
