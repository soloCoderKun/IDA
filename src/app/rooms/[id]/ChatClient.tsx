"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale, useT } from "@/components/I18nProvider";
import { fmt, intlLocale } from "@/lib/i18n/core";
import type { Message, Reflection } from "@/lib/rooms";

const newClientId = () => `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
const REFLECTIONS: Reflection[] = ["again", "slow", "done"];

interface Props {
  roomId: string;
  otherNickname: string;
  otherIsFictional: boolean;
  opener: string;
  origin: "intro" | "question";
  initial: Message[];
  initialClosed: boolean;
  initialReflection: Reflection | null;
  initialCanReflect: boolean;
}

export function ChatClient(props: Props) {
  const t = useT();
  const locale = useLocale();
  const time = (ms: number) => new Date(ms).toLocaleTimeString(intlLocale[locale], { hour: "2-digit", minute: "2-digit" });
  const [messages, setMessages] = useState<Message[]>(props.initial);
  const [closed, setClosed] = useState(props.initialClosed);
  const [canReflect, setCanReflect] = useState(props.initialCanReflect);
  const [reflection, setReflection] = useState<Reflection | null>(props.initialReflection);
  const [ending, setEnding] = useState(false);
  const [report, setReport] = useState("");
  const [farewell, setFarewell] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clientId = useRef(newClientId());
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLLIElement>(null);
  const lastId = messages.length ? messages[messages.length - 1].id : 0;
  const iHaveSent = messages.some((m) => m.mine);
  const r = t.room;

  const poll = useCallback(async () => {
    const res = await fetch(`/api/rooms/${props.roomId}/messages?after=${lastId}`, { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as { messages: Message[]; closed: boolean; canReflect: boolean };
    if (data.messages.length) setMessages((prev) => [...prev, ...data.messages.filter((m) => !prev.some((p) => p.id === m.id))]);
    setClosed(data.closed);
    setCanReflect(data.canReflect);
  }, [props.roomId, lastId]);

  // 新着の確認は間隔を変える（Workers 無料枠のリクエスト数を守るため）：
  // やりとりの直後や入力中は 3 秒、ふだんは 8 秒、5 分以上動きがなければ 20 秒。タブが見えていないあいだは止める。
  // 将来は Durable Objects の WebSocket（Hibernation）に置き換える想定（docs/tech-notes-2026-11.md）。
  const lastActivity = useRef(Date.now());
  useEffect(() => {
    lastActivity.current = Date.now();
  }, [messages.length]);
  useEffect(() => {
    if (draft) lastActivity.current = Date.now();
  }, [draft]);
  useEffect(() => {
    if (closed) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const next = () => {
      const idle = Date.now() - lastActivity.current;
      const ms = idle < 60_000 ? 3_000 : idle < 300_000 ? 8_000 : 20_000;
      timer = setTimeout(tick, ms);
    };
    const tick = async () => {
      if (document.hidden) return; // 見えるようになったら visibilitychange で再開
      try {
        await poll();
      } finally {
        next();
      }
    };
    const onVisible = () => {
      if (document.hidden) return;
      clearTimeout(timer);
      void tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    next();
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [poll, closed]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  const post = (path: string, body: unknown) =>
    fetch(`/api/rooms/${props.roomId}/${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });

  const send = async () => {
    const body = draft.trim();
    if (!body || sending) return;
    if (body.length > 1000) return setError(r.tooLong);
    setSending(true);
    setError(null);
    try {
      const res = await post("messages", { body, clientMsgId: clientId.current });
      if (res.status === 409) {
        setClosed(true);
        return;
      }
      if (!res.ok) throw new Error();
      const { message } = (await res.json()) as { message: Message };
      setMessages((prev) => (prev.some((p) => p.id === message.id) ? prev : [...prev, message]));
      setDraft("");
      clientId.current = newClientId(); // 送信が確定してから次の ID に（失敗時の再送は同じ ID で重複しない）
    } catch {
      setError(t.common.error);
    } finally {
      setSending(false);
    }
  };

  const choose = async (value: Reflection) => {
    setReflection(value);
    await post("reflect", { value }).catch(() => undefined);
  };

  const endConversation = async () => {
    // 理由は伝えず、本人が選んだときだけ定型の別れのひとことを送ってから閉じる
    if (farewell) {
      const res = await post("messages", { body: r.end.farewellText, clientMsgId: newClientId() });
      if (res.ok) {
        const { message } = (await res.json()) as { message: Message };
        setMessages((prev) => [...prev, message]);
      }
    }
    const res = await post("close", { report: report.trim() || null });
    if (res.ok) {
      setClosed(true);
      setEnding(false);
    } else setError(t.common.error);
  };

  return (
    <section className="chat" aria-label={fmt(t.rooms.with, { name: props.otherNickname })}>
      <div className="chat-head">
        <h1 style={{ fontSize: 22 }}>
          {fmt(t.rooms.with, { name: props.otherNickname })}
        </h1>
        {props.otherIsFictional && <span className="tag">{t.common.fictional}</span>}
      </div>
      <ol className="chat-log" aria-live="polite">
        {messages.length === 0 && <li className="muted">{r.firstNote}</li>}
        {messages.map((m) => (
          <li key={m.id} className={`msg${m.mine ? " mine" : ""}`}>
            <span className="sr-only">{m.mine ? r.you : props.otherNickname}: </span>
            {m.body}
            <time dateTime={new Date(m.createdAt).toISOString()}>{time(m.createdAt)}</time>
          </li>
        ))}
        <li ref={endRef} aria-hidden="true" />
      </ol>

      {canReflect && (
        <section className="reflect" aria-labelledby="reflect-title">
          <p id="reflect-title" className="section-label">{r.reflect.title}</p>
          <div className="choices" role="radiogroup">
            {REFLECTIONS.map((v) => (
              <label className="choice" key={v}>
                <input type="radio" name="reflection" value={v} checked={reflection === v} onChange={() => choose(v)} />
                <span>{r.reflect.options[v]}</span>
              </label>
            ))}
          </div>
          <p className="hint" style={{ marginTop: 8 }}>
            {reflection ? r.reflect.thanks : r.reflect.note}
            {reflection === "done" && !closed ? ` ${r.reflect.doneHint}` : ""}
          </p>
        </section>
      )}

      {closed ? (
        <p className="notice" role="status">{r.closed}</p>
      ) : (
        <div className="composer">
          {!iHaveSent && props.opener && (
            <div className="hint-chip">
              <span className="ai-note">{props.origin === "question" ? r.hintLabelQuestion : r.hintLabel}</span>
              <p>{props.opener}</p>
              <button
                type="button"
                className="btn ghost small"
                onClick={() => {
                  setDraft(props.opener);
                  requestAnimationFrame(() => inputRef.current?.focus());
                }}
              >
                {r.useHint}
              </button>
              <span className="hint" style={{ display: "block", marginTop: 6 }}>{r.hintNote}</span>
            </div>
          )}
          {error && <p className="error" role="alert">{error}</p>}
          <div className="composer-row">
            <label htmlFor="composer" className="sr-only">{r.placeholder}</label>
            <textarea
              id="composer"
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={r.placeholder}
              rows={2}
              maxLength={1000}
            />
            <button className="btn" type="button" onClick={send} disabled={sending || !draft.trim()}>
              {sending ? r.sending : r.send}
            </button>
          </div>
          {!ending ? (
            <button type="button" className="btn text" onClick={() => setEnding(true)}>
              {r.end.open}
            </button>
          ) : (
            <div className="end-panel" role="dialog" aria-labelledby="end-title">
              <h2 id="end-title" style={{ fontSize: 17 }}>{r.end.title}</h2>
              <p className="hint">{r.end.body}</p>
              <label className="check" style={{ margin: "8px 0 12px" }}>
                <input type="checkbox" checked={farewell} onChange={(e) => setFarewell(e.target.checked)} />
                <span>
                  {r.end.farewell}
                  <span className="hint" style={{ display: "block" }}>{fmt(t.common.quote, { text: r.end.farewellText })}</span>
                </span>
              </label>
              <label htmlFor="report" className="hint">{r.end.report}</label>
              <textarea id="report" rows={2} maxLength={500} value={report} onChange={(e) => setReport(e.target.value)} placeholder={r.end.reportPlaceholder} />
              <div className="inline" style={{ marginTop: 10 }}>
                <button type="button" className="btn ghost" onClick={endConversation}>{r.end.confirm}</button>
                <button type="button" className="btn text" onClick={() => setEnding(false)}>{r.end.cancel}</button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
