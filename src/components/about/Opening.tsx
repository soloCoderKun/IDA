"use client";
import { useEffect, useState } from "react";
import { DOT, LEFT_BRACKET, MARK_VIEWBOX, RIGHT_BRACKET } from "../brand";

const KEY = "ida-opening-seen";

/** 開幕：離れた二つの括弧が近づき、あいだに点が灯る（約 2.6 秒）。スキップ可、2 回目以降と「動きを減らす」設定では出さない */
export function Opening({ skip, tagline }: { skip: string; tagline: string }) {
  const [show, setShow] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let seen = false;
    try {
      seen = localStorage.getItem(KEY) === "1";
      localStorage.setItem(KEY, "1");
    } catch {}
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (seen || reduce) return;
    document.documentElement.dataset.opening = "on";
    setShow(true);
    const t1 = setTimeout(() => setLeaving(true), 2600);
    const t2 = setTimeout(finish, 3200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      delete document.documentElement.dataset.opening; // 途中で離れたときに、次のページが待ち続けないように
    };
  }, []);

  // 開幕が終わったことをストーリーに知らせる（そこから自動再生を始める）
  function finish() {
    setShow(false);
    if (document.documentElement.dataset.opening === "on") {
      delete document.documentElement.dataset.opening;
      window.dispatchEvent(new Event("ida-opening-done"));
    }
  }

  if (!show) return null;
  const close = () => {
    setLeaving(true);
    setTimeout(finish, 450);
  };
  return (
    <div className={`opening${leaving ? " is-leaving" : ""}`} role="presentation" onClick={close}>
      <svg viewBox={MARK_VIEWBOX} className="opening-mark" aria-hidden="true">
        <path className="opening-l" d={LEFT_BRACKET} fill="var(--brand-ink)" />
        <path className="opening-r" d={RIGHT_BRACKET} fill="var(--brand-ink)" />
        <circle className="opening-dot" cx={DOT.cx} cy={DOT.cy} r={DOT.r} fill="var(--rose)" />
      </svg>
      <p className="opening-word">IDA</p>
      <p className="opening-tagline">{tagline}</p>
      <button type="button" className="opening-skip" onClick={close}>
        {skip}
      </button>
    </div>
  );
}
