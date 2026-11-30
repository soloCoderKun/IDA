"use client";
import { useState } from "react";
import { useT } from "@/components/I18nProvider";
import { fmt } from "@/lib/i18n/core";
import { parseDraftPaste } from "@/lib/paste";
import { saveDraftAction } from "./actions";

export function EditForm(props: { topics: string[]; interests: string; about: string }) {
  const t = useT();
  const [topics, setTopics] = useState(props.topics);
  const [paste, setPaste] = useState("");
  const [copied, setCopied] = useState(false);
  const [applied, setApplied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(t.edit.byoai.prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // クリップボードが使えない環境では、下の依頼文を手で選択してもらう
    }
  };

  const apply = () => {
    const parts = parseDraftPaste(paste);
    if (!parts.length) return;
    setTopics([parts[0] ?? "", parts[1] ?? "", parts[2] ?? ""]);
    setApplied(true);
    document.getElementById("topic-0")?.focus();
  };

  return (
    <form action={saveDraftAction}>
      <details className="byoai">
        <summary>{t.edit.byoai.entry}</summary>
        <div className="byoai-body">
          <ol>
            {t.edit.byoai.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <button type="button" className="btn ghost" onClick={copy}>
            {copied ? t.edit.byoai.copied : t.edit.byoai.copy}
          </button>
          <div className="prompt-box" aria-label={t.edit.promptBoxLabel}>{t.edit.byoai.prompt}</div>
          <div className="field" style={{ marginTop: 16 }}>
            <label htmlFor="paste">{t.edit.byoai.pasteLabel}</label>
            <textarea id="paste" value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={t.edit.byoai.pastePlaceholder} rows={5} />
          </div>
          <button type="button" className="btn ghost" onClick={apply} disabled={!paste.trim()}>
            {t.edit.byoai.apply}
          </button>
          <p className="hint" style={{ marginTop: 12 }}>{t.edit.byoai.note}</p>
        </div>
      </details>

      {applied && (
        <p className="notice" role="status">
          {t.edit.byoai.pasteLabel}
        </p>
      )}

      {t.edit.prompts.map((p, i) => (
        <div className="field" key={p.label}>
          <label htmlFor={`topic-${i}`}>
            {fmt(t.edit.topicLabel, { n: i + 1, label: p.label })}
          </label>
          <textarea
            id={`topic-${i}`}
            name="topic"
            rows={3}
            maxLength={200}
            placeholder={p.placeholder}
            value={topics[i]}
            onChange={(e) => setTopics((prev) => prev.map((v, j) => (j === i ? e.target.value : v)))}
          />
        </div>
      ))}

      <hr className="rule" />
      <div className="field">
        <label htmlFor="interests">
          {fmt(t.common.optional, { label: t.edit.interests })}
        </label>
        <input id="interests" name="interests" type="text" maxLength={200} defaultValue={props.interests} placeholder={t.edit.interestsPlaceholder} />
      </div>
      <div className="field">
        <label htmlFor="about">
          {fmt(t.common.optional, { label: t.edit.about })}
        </label>
        <input id="about" name="about" type="text" maxLength={200} defaultValue={props.about} placeholder={t.edit.aboutPlaceholder} />
      </div>
      <div className="actions">
        <button className="btn block" type="submit">{t.edit.toReview}</button>
      </div>
    </form>
  );
}
