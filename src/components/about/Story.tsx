"use client";
import { useEffect, useRef, useState } from "react";
import { DOT, LEFT_BRACKET, MARK_VIEWBOX, RIGHT_BRACKET } from "../brand";

/**
 * スクロールのストーリー。画面に貼りついた一文が、スクロールに合わせて切り替わる。
 * 1 文目：左の括弧だけ／2 文目：右の括弧が現れる／3 文目：あいだに点（AI が気づく）／4 文目：二つが近づき、点が灯る。
 */
export function Story({ label, lines, scrollHint }: { label: string; lines: string[]; scrollHint: string }) {
  const [active, setActive] = useState(0);
  const steps = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    steps.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <section className="story" aria-label={label} data-step={active}>
      <div className="story-sticky">
        <svg viewBox={MARK_VIEWBOX} className="story-mark" aria-hidden="true">
          <path className="story-l" d={LEFT_BRACKET} fill="var(--brand-ink)" />
          <path className="story-r" d={RIGHT_BRACKET} fill="var(--brand-ink)" />
          <circle className="story-dot" cx={DOT.cx} cy={DOT.cy} r={DOT.r} fill="var(--rose)" />
        </svg>
        <div className="story-lines">
          {lines.map((line, i) => (
            <p key={line} className={i === active ? "is-active" : undefined} aria-hidden={i === active ? undefined : "true"}>
              {line}
            </p>
          ))}
        </div>
        <ol className="story-progress" aria-hidden="true">
          {lines.map((line, i) => (
            <li key={line} className={i <= active ? "is-on" : undefined} />
          ))}
        </ol>
        <p className="story-hint" aria-hidden="true">
          {scrollHint} ↓
        </p>
      </div>
      {/* スクロール量をつくる見えない段（スクリーンリーダーには全文を順に読ませる） */}
      <div className="story-steps">
        {lines.map((line, i) => (
          <div
            key={line}
            className="story-step"
            data-i={i}
            ref={(el) => {
              steps.current[i] = el;
            }}
          >
            <span className="sr-only">{line}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
