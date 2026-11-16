"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { t } from "@/lib/i18n";
import type { Message } from "@/lib/rooms";

const fmt = (ms: number) => new Date(ms).toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });
const newClientId = () => `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function ChatClient(props: { roomId: string; otherNickname: string; otherIsFictional: boolean; opener: string; initial: Message[] }) {
  const [messages, setMessages] = useState<Message[]>(props.initial);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clientId = useRef(newClientId());
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLLIElement>(null);
  const lastId = messages.length ? messages[messages.length - 1].id : 0;
  const iHaveSent = messages.some((m) => m.mine);

  const poll = useCallback(async () => {
    const res = await fetch(`/api/rooms/${props.roomId}/messages?after=${lastId}`, { cache: "no-store" });
    if (!res.ok) return;
    const { messages: fresh } = (await res.json()) as { messages: Message[] };
    if (fresh.length) setMessages((prev) => [...prev, ...fresh.filter((m) => !prev.some((p) => p.id === m.id))]);
  }, [props.roomId, lastId]);

  useEffect(() => {
    const id = setInterval(poll, 2500);
    return () => clearInterval(id);
  }, [poll]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  const send = async () => {
    const body = draft.trim();
    if (!body || sending) return;
    if (body.length > 1000) return setError(t.room.tooLong);
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`/api/rooms/${props.roomId}/messages`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ body, clientMsgId: clientId.current }),
      });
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

  return (
    <section className="chat" aria-label={`${props.otherNickname}${t.rooms.with}`}>
      <div className="chat-head">
        <h1 style={{ fontSize: 22 }}>
          {props.otherNickname}
          {t.rooms.with}
        </h1>
        {props.otherIsFictional && <span className="tag">{t.common.fictional}</span>}
      </div>
      <ol className="chat-log" aria-live="polite">
        {messages.length === 0 && <li className="muted">{t.room.firstNote}</li>}
        {messages.map((m) => (
          <li key={m.id} className={`msg${m.mine ? " mine" : ""}`}>
            <span className="sr-only">{m.mine ? t.room.you : props.otherNickname}: </span>
            {m.body}
            <time dateTime={new Date(m.createdAt).toISOString()}>{fmt(m.createdAt)}</time>
          </li>
        ))}
        <li ref={endRef} aria-hidden="true" />
      </ol>
      <div className="composer">
        {!iHaveSent && props.opener && (
          <div className="hint-chip">
            <span className="ai-note">{t.room.hintLabel}</span>
            <p>{props.opener}</p>
            <button
              type="button"
              className="btn ghost"
              style={{ minHeight: 40, padding: "6px 16px", fontSize: 14 }}
              onClick={() => {
                setDraft(props.opener);
                requestAnimationFrame(() => inputRef.current?.focus());
              }}
            >
              {t.room.useHint}
            </button>
            <span className="hint" style={{ display: "block", marginTop: 6 }}>{t.room.hintNote}</span>
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="composer-row">
          <label htmlFor="composer" className="sr-only">{t.room.placeholder}</label>
          <textarea
            id="composer"
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t.room.placeholder}
            rows={2}
            maxLength={1000}
          />
          <button className="btn" type="button" onClick={send} disabled={sending || !draft.trim()}>
            {sending ? t.room.sending : t.room.send}
          </button>
        </div>
      </div>
    </section>
  );
}
