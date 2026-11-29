"use client";
import { useEffect, useState } from "react";
import type { AboutMessages } from "@/lib/i18n/about";
import { BracketQuote, IdaMark } from "../Logo";

type M = AboutMessages["how"];

/** 文字が一文字ずつ現れる（動きを減らす設定では、すぐに全文） */
function useTyped(text: string, run: boolean, speed = 38) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!run) {
      setN(0);
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(text.length);
      return;
    }
    setN(0);
    const id = setInterval(() => setN((v) => (v >= text.length ? (clearInterval(id), v) : v + 1)), speed);
    return () => clearInterval(id);
  }, [text, run, speed]);
  return text.slice(0, n);
}

function WriteStep({ m, on }: { m: M; on: boolean }) {
  const typed = useTyped(m.write.text, on);
  return (
    <div className="hd-pane">
      <p className="section-label">{m.write.label}</p>
      <div className="hd-textarea" aria-hidden="true">
        {typed}
        <span className="hd-caret" />
      </div>
      <p className="sr-only">{m.write.text}</p>
      <div className="btn small hd-fake" aria-hidden="true">
        {m.write.approve}
      </div>
    </div>
  );
}

function SearchStep({ m }: { m: M }) {
  return (
    <div className="hd-pane hd-center">
      <IdaMark size={64} breathe />
      <p className="hd-status">{m.search.status}</p>
      <div className="hd-preview">
        <p className="hd-preview-label">{m.search.private}</p>
        <p className="hd-ai hd-ai-a">{m.search.a}</p>
        <p className="hd-ai hd-ai-b">{m.search.b}</p>
      </div>
    </div>
  );
}

function CardStep({ m }: { m: M }) {
  const c = m.card;
  return (
    <div className="card hd-card">
      <p className="eyebrow">{c.eyebrow}</p>
      <div className="who">
        <h3>{c.name}</h3>
        <span>
          <span className="tag">{c.tagIntent}</span> <span className="tag">{c.tagFiction}</span>
        </span>
      </div>
      <BracketQuote>{c.quote}</BracketQuote>
      <div className="connection">
        <p className="section-label">{c.connLabel}</p>
        <p style={{ margin: 0 }}>{c.conn}</p>
      </div>
      <p className="section-label">{c.openerLabel}</p>
      <div className="opener">
        <p>{c.opener}</p>
      </div>
      <p className="ai-note">{c.aiNote}</p>
      <div className="btn block hd-fake" aria-hidden="true">
        {c.yes}
      </div>
    </div>
  );
}

function MutualStep({ m, on }: { m: M; on: boolean }) {
  const [them, setThem] = useState(false);
  useEffect(() => {
    setThem(false);
    if (!on) return;
    const id = setTimeout(() => setThem(true), 1400);
    return () => clearTimeout(id);
  }, [on]);
  const mu = m.mutual;
  return (
    <div className="hd-pane hd-center">
      <div className={`hd-mutual${them ? " is-both" : ""}`}>
        <div className="hd-person is-yes">
          <span className="hd-person-dot" />
          <strong>{mu.you}</strong>
          <small>{mu.chose}</small>
        </div>
        <svg viewBox="0 0 120 24" className="hd-link" aria-hidden="true">
          <line x1="6" y1="12" x2="114" y2="12" />
          <circle cx="60" cy="12" r="5" />
        </svg>
        <div className={`hd-person${them ? " is-yes" : ""}`}>
          <span className="hd-person-dot" />
          <strong>{mu.them}</strong>
          <small>{them ? mu.chose : mu.waiting}</small>
        </div>
      </div>
      <p className="hd-status" role="status">
        {them ? mu.open : mu.private}
      </p>
    </div>
  );
}

function RoomStep({ m, on }: { m: M; on: boolean }) {
  const typed = useTyped(m.room.draft, on, 30);
  const done = typed.length === m.room.draft.length;
  const [sent, setSent] = useState(false);
  useEffect(() => setSent(false), [on]);
  return (
    <div className="hd-pane hd-room">
      <p className="hd-room-title">{m.room.title}</p>
      <div className="hd-log">
        {sent && <p className="msg mine hd-sent">{m.room.draft}</p>}
      </div>
      {sent ? (
        <p className="hd-status" role="status">
          {m.room.sent}
        </p>
      ) : (
        <>
          <div className="hint-chip">
            <p className="ai-note" style={{ margin: 0 }}>
              {m.room.hint}
            </p>
          </div>
          <div className="composer-row">
            <div className="hd-textarea hd-compose" aria-hidden="true">
              {typed}
              <span className="hd-caret" />
            </div>
            <button type="button" className="btn small" disabled={!done} onClick={() => setSent(true)}>
              {m.room.send}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/** IDA のながれを、実際の UI 部品で動かして見せる */
export function HowDemo({ m }: { m: M }) {
  const [i, setI] = useState(0);
  const total = m.steps.length;
  const step = m.steps[i];
  return (
    <div className="hd">
      <ol className="hd-dots" aria-hidden="true">
        {m.steps.map((s, k) => (
          <li key={s.title} className={k === i ? "is-current" : k < i ? "is-done" : undefined} />
        ))}
      </ol>
      <div className="hd-copy" aria-live="polite">
        <p className="hd-count">
          {String(i + 1).padStart(2, "0")} <span>/ {String(total).padStart(2, "0")}</span>
        </p>
        <h3>{step.title}</h3>
        <p>{step.body}</p>
      </div>
      <div className="hd-nav">
        <button type="button" className="btn text" onClick={() => setI((v) => Math.max(0, v - 1))} disabled={i === 0}>
          {m.back}
        </button>
        {i < total - 1 ? (
          <button type="button" className="btn small" onClick={() => setI((v) => v + 1)}>
            {m.next}
          </button>
        ) : (
          <button type="button" className="btn small ghost" onClick={() => setI(0)}>
            {m.restart}
          </button>
        )}
      </div>
      <div className="hd-stage" key={i}>
        {i === 0 && <WriteStep m={m} on />}
        {i === 1 && <SearchStep m={m} />}
        {i === 2 && <CardStep m={m} />}
        {i === 3 && <MutualStep m={m} on />}
        {i === 4 && <RoomStep m={m} on />}
      </div>
    </div>
  );
}
