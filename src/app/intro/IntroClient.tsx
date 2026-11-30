"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useT } from "@/components/I18nProvider";
import { fmt } from "@/lib/i18n/core";
import type { IntroCard, IntroState } from "@/lib/matches";
import { BracketQuote, IdaMark } from "@/components/Logo";

interface Payload {
  state: IntroState;
  opened: { roomId: string; otherNickname: string }[];
}

const POLL_MS: Partial<Record<IntroState["kind"], number>> = {
  searching: 2000,
  waiting: 8000,
  empty: 20000,
  unavailable: 15000,
};

export function IntroClient({ initial, staleDays }: { initial: Payload; staleDays: number | null }) {
  const t = useT();
  const router = useRouter();
  const [data, setData] = useState<Payload>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [localNotice, setLocalNotice] = useState<"skipped" | null>(null);
  const s = t.intro.states;

  const refresh = useCallback(async () => {
    const res = await fetch("/api/intro", { cache: "no-store" });
    if (res.status === 401) return router.push("/join");
    if (res.ok) setData(await res.json());
  }, [router]);

  useEffect(() => {
    const ms = POLL_MS[data.state.kind];
    if (!ms) return;
    // タブが見えていないあいだは確認しない（見えるようになったらすぐ確認）
    const run = () => {
      if (!document.hidden) void refresh();
    };
    const id = setTimeout(run, ms);
    const onVisible = () => {
      if (!document.hidden) {
        clearTimeout(id);
        void refresh();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [data, refresh]);

  const decide = async (card: IntroCard, decision: "yes" | "skip") => {
    setBusy(true);
    setError(false);
    try {
      const res = await fetch("/api/intro/decide", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ matchId: card.matchId, decision }),
      });
      const out = await res.json();
      if (!res.ok) throw new Error(out.error);
      if (out.kind === "opened") return router.push(`/rooms/${out.roomId}`);
      if (out.kind === "skipped") setLocalNotice("skipped");
      await refresh();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const { state, opened } = data;
  const notice = localNotice ?? ("notice" in state ? state.notice : undefined);

  return (
    <>
      {opened.map((o) => (
        <div className="notice" role="status" key={o.roomId}>
          <strong>{t.intro.states.opened.title}</strong>
          {fmt(t.intro.states.opened.withName, { name: o.otherNickname })}
          {t.intro.states.opened.body}{" "}
          <Link href={`/rooms/${o.roomId}`}>{t.intro.states.opened.action} →</Link>
        </div>
      ))}
      {notice && (state.kind === "searching" || state.kind === "empty") && (
        <div className="notice" role="status">
          <strong>{t.intro.states[notice].title}</strong>
          {t.intro.states[notice].body}
        </div>
      )}
      {staleDays !== null && state.kind !== "needsProfile" && (
        <div className="notice" role="note">
          <strong>{fmt(s.stale.title, { days: staleDays })}</strong>
          {s.stale.body} <Link href="/profile/edit">{s.stale.action} →</Link>
        </div>
      )}
      {error && <p className="error" role="alert">{t.common.error}</p>}
      <IntroBody state={state} busy={busy} onDecide={decide} />
    </>
  );
}

function IntroBody({ state, busy, onDecide }: { state: IntroState; busy: boolean; onDecide: (c: IntroCard, d: "yes" | "skip") => void }) {
  const t = useT();
  const s = t.intro.states;
  switch (state.kind) {
    case "needsProfile":
      return (
        <Empty title={s.needsProfile.title} body={s.needsProfile.body}>
          <Link className="btn block" href="/profile/edit">{s.needsProfile.action}</Link>
        </Empty>
      );
    case "paused":
      return (
        <Empty title={s.paused.title} body={s.paused.body}>
          <Link className="btn ghost block" href="/settings">{s.paused.action}</Link>
        </Empty>
      );
    case "searching":
      return <Empty title={s.searching.title} body={s.searching.body} live />;
    case "empty":
      return <Empty title={s.empty.title} body={s.empty.body} />;
    case "unavailable":
      return <Empty title={s.unavailable.title} body={s.unavailable.body} />;
    case "card":
      return <Card card={state.card} busy={busy} onDecide={onDecide} />;
    case "waiting":
      return (
        <>
          <Empty title={s.waiting.title} body={s.waiting.body} live>
            <button className="btn text" disabled={busy} onClick={() => onDecide(state.card, "skip")}>
              {s.waiting.cancel}
            </button>
          </Empty>
          <hr className="rule" />
          <Card card={state.card} busy={busy} onDecide={onDecide} readOnly />
        </>
      );
  }
}

function Empty({ title, body, live, children }: { title: string; body: string; live?: boolean; children?: React.ReactNode }) {
  return (
    <section className="state" aria-live="polite">
      <IdaMark size={live ? 72 : 56} breathe={live} className="state-mark" />
      <h1>{title}</h1>
      <p>{body}</p>
      {children && <div className="actions">{children}</div>}
    </section>
  );
}

function Card({ card, busy, onDecide, readOnly }: { card: IntroCard; busy: boolean; onDecide: (c: IntroCard, d: "yes" | "skip") => void; readOnly?: boolean }) {
  const t = useT();
  return (
    <article className="card" aria-labelledby="card-name">
      {!readOnly && <p className="eyebrow">{t.intro.eyebrow}</p>}
      <div className="who">
        <h2 id="card-name">
          {fmt(t.intro.theirWords, { name: card.otherNickname })}
        </h2>
        <span style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <span className="tag">{t.common.intentAs[card.intent]}</span>
          {card.otherIsFictional && <span className="tag">{t.common.fictional}</span>}
        </span>
      </div>
      <BracketQuote>{card.excerpt}</BracketQuote>
      <div className="connection">
        <p className="section-label">{t.intro.connection}</p>
        <p style={{ margin: 0 }}>{card.connection}</p>
      </div>
      <p className="section-label">{t.intro.opener}</p>
      <div className="opener">
        <p>{card.opener}</p>
      </div>
      <p className="ai-note">{t.common.aiSuggested}</p>
      {!readOnly && (
        <>
          <div className="actions">
            <button className="btn block" disabled={busy} onClick={() => onDecide(card, "yes")}>
              {t.intro.want}
            </button>
            <button className="btn text" disabled={busy} onClick={() => onDecide(card, "skip")}>
              {t.intro.skip}
            </button>
          </div>
          <p className="muted" style={{ marginTop: 8 }}>{t.intro.privacy}</p>
        </>
      )}
    </article>
  );
}
