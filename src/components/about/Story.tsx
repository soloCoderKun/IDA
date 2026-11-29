"use client";
import { useEffect, useState } from "react";
import { DOT, LEFT_BRACKET, MARK_VIEWBOX, RIGHT_BRACKET } from "../brand";

/** 一文を見せる時間：短い文は 1.75 秒、長い文ほど長く（最大 2.4 秒）。全角 1 字 = 1、半角 1 字 = 0.5 で数える */
export function durationFor(line: string) {
  let w = 0;
  for (const ch of line) w += ch.charCodeAt(0) > 0x2e7f ? 1 : 0.5;
  return Math.round(Math.min(2400, Math.max(1750, 1000 + w * 60)));
}

/**
 * ストーリー（自動再生）。1 画面の中で約 1.75〜2.4 秒ごとに一文が切り替わる。
 * 1 文目：左の括弧だけ／2 文目：右の括弧が現れる／3 文目：あいだに灰青の点（AI が気づく）／4 文目：二つが近づき、点がローズに灯る。
 * タップで次へ、下のドットで任意の文へ、ホバー・フォーカス中は一時停止。動きを減らす設定では全文を静的に表示（CSS）。
 */
export function Story({ label, lines }: { label: string; lines: string[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [tick, setTick] = useState(0); // 手で動かしたらタイマーを最初から

  // 開幕アニメーションの間は止めておき、終わったら 1 文目から
  const [waiting, setWaiting] = useState(true);
  useEffect(() => {
    if (document.documentElement.dataset.opening !== "on") return setWaiting(false);
    const done = () => {
      setWaiting(false);
      setActive(0);
    };
    window.addEventListener("ida-opening-done", done, { once: true });
    return () => window.removeEventListener("ida-opening-done", done);
  }, []);

  useEffect(() => {
    if (waiting || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setTimeout(() => setActive((v) => (v + 1) % lines.length), durationFor(lines[active]));
    return () => clearTimeout(id);
  }, [active, paused, waiting, tick, lines.length]);

  const go = (i: number) => {
    setActive((i + lines.length) % lines.length);
    setTick((t) => t + 1);
  };

  return (
    <section
      className="story"
      aria-label={label}
      data-step={active}
      data-paused={paused || waiting ? "true" : undefined}
      style={{ ["--story-dur" as string]: `${durationFor(lines[active])}ms` }}
      // ホバー（マウスのみ。タッチでは止めない）とキーボードのフォーカス中は一時停止
      onPointerEnter={(e) => e.pointerType === "mouse" && setPaused(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setPaused(false)}
      onFocus={(e) => e.target.matches(":focus-visible") && setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="story-stage" onClick={() => go(active + 1)}>
        <svg viewBox={MARK_VIEWBOX} className="story-mark" aria-hidden="true">
          <path className="story-l" d={LEFT_BRACKET} fill="var(--brand-ink)" />
          <path className="story-r" d={RIGHT_BRACKET} fill="var(--brand-ink)" />
          <circle className="story-dot" cx={DOT.cx} cy={DOT.cy} r={DOT.r} />
        </svg>
        <div className="story-lines">
          {lines.map((line, i) => (
            <p key={line} className={i === active ? "is-active" : undefined}>
              {line}
            </p>
          ))}
        </div>
      </div>
      <div className="story-progress">
        {lines.map((line, i) => (
          <button
            key={line}
            type="button"
            className={i === active ? "is-current" : i < active ? "is-on" : undefined}
            aria-label={`${i + 1} / ${lines.length}`}
            aria-current={i === active ? "step" : undefined}
            onClick={() => go(i)}
          >
            <span key={i === active ? `${active}-${tick}` : i} />
          </button>
        ))}
      </div>
    </section>
  );
}
