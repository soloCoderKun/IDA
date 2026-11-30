import Link from "next/link";
import { redirect } from "next/navigation";
import { getT } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n";
import { currentUser } from "@/lib/auth";
import { getInbox, getMyQuestion, topUpDeliveries, QUESTION_MAX_LEN, ANSWER_MAX_LEN } from "@/lib/questions";
import { answerAction, closeAction, postAction, talkAction } from "./actions";
import { BracketQuote } from "@/components/Logo";

export default async function QuestionsPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const t = await getT();
  const user = await currentUser();
  if (!user) redirect("/join");
  const q = t.questions;
  const { error } = await searchParams;
  const msg = error ? (q.errors as Record<string, string>)[error] : null;
  await topUpDeliveries(user.id);
  const mine = await getMyQuestion(user.id);
  const inbox = await getInbox(user.id);
  const canAsk = !!user.currentVersionId && user.discoveryEnabled;

  return (
    <>
      <p className="eyebrow">QUESTION EXCHANGE</p>
      <h1>{q.title}</h1>
      <p className="lead">{q.lead}</p>
      <hr className="rule" />
      {msg && <p className="error" role="alert">{msg}</p>}

      <section aria-labelledby="mine">
        <h2 id="mine">{q.mine}</h2>
        {mine ? (
          <>
            <div style={{ marginTop: 16, marginBottom: 12 }}>
              <BracketQuote>{mine.text}</BracketQuote>
            </div>
            <p className="muted">
              {fmt(q.delivered, { n: mine.deliveredCount })}
              {mine.pendingCount > 0 && ` ${fmt(q.pending, { n: mine.pendingCount })}`}
            </p>
            <h3 style={{ marginTop: 24 }}>{q.answers}</h3>
            {mine.answers.length === 0 ? (
              <p className="muted">{q.waitingAnswers}</p>
            ) : (
              <ul className="items" data-testid="answers">
                {mine.answers.map((a) => (
                  <li key={a.userId} style={{ fontFamily: "var(--sans)", fontSize: 16 }}>
                    <small>
                      {a.nickname}
                      {a.isFictional && `${t.common.listSep}${t.common.fictional}`}
                      {a.isDemoAuto && `${t.common.listSep}${q.demoAuto}`}
                    </small>
                    <span style={{ fontFamily: "var(--mincho)", fontSize: 17, display: "block", margin: "4px 0 12px" }}>{a.answer}</span>
                    {a.roomId ? (
                      <Link className="btn ghost small" href={`/rooms/${a.roomId}`}>{q.openRoom}</Link>
                    ) : a.openToTalk ? (
                      <form action={talkAction}>
                        <input type="hidden" name="questionId" value={mine.id} />
                        <input type="hidden" name="answererId" value={a.userId} />
                        <button className="btn small" type="submit" data-talk={a.nickname}>{q.talk}</button>
                        <p className="hint" style={{ marginTop: 6 }}>{q.talkNote}</p>
                      </form>
                    ) : (
                      <p className="hint">{q.noTalk}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <form action={closeAction} style={{ marginTop: 16 }}>
              <button className="btn text" type="submit">{q.close}</button>
              <span className="hint" style={{ display: "block" }}>{q.closeNote}</span>
            </form>
          </>
        ) : canAsk ? (
          <form action={postAction} style={{ marginTop: 16 }}>
            <div className="field">
              <label htmlFor="q-text">{q.askLabel}</label>
              <input id="q-text" name="text" type="text" maxLength={QUESTION_MAX_LEN * 2} required placeholder={q.askPlaceholder} />
              <span className="hint">{q.askNote}</span>
            </div>
            <button className="btn block" type="submit">{q.ask}</button>
          </form>
        ) : (
          <p className="muted">{q.errors.noProfile}</p>
        )}
      </section>

      <hr className="rule" />
      <section aria-labelledby="inbox">
        <h2 id="inbox">{q.inbox}</h2>
        {inbox.length === 0 ? (
          <p className="muted" style={{ marginTop: 12 }}>{q.inboxEmpty}</p>
        ) : (
          inbox.map((i) => (
            <article key={i.questionId} className="card" style={{ marginTop: 24 }} data-question={i.askerNickname}>
              <div className="who">
                <h3>
                  {fmt(q.from, { name: i.askerNickname })}
                </h3>
                {i.askerIsFictional && <span className="tag">{t.common.fictional}</span>}
              </div>
              <div style={{ marginBottom: 20 }}>
                <BracketQuote>{i.text}</BracketQuote>
              </div>
              {i.status === "pending" ? (
                <form action={answerAction}>
                  <input type="hidden" name="questionId" value={i.questionId} />
                  <div className="field">
                    <label htmlFor={`a-${i.questionId}`}>{q.answerLabel}</label>
                    <textarea id={`a-${i.questionId}`} name="answer" rows={4} maxLength={ANSWER_MAX_LEN * 2} placeholder={q.answerPlaceholder} />
                  </div>
                  <label className="check" style={{ marginBottom: 6 }}>
                    <input type="checkbox" name="openToTalk" defaultChecked />
                    <span>{q.openToTalk}</span>
                  </label>
                  <p className="hint">{q.openToTalkNote}</p>
                  <div className="actions">
                    <button className="btn block" type="submit" name="intent" value="answer">{q.send}</button>
                    <button className="btn text" type="submit" name="intent" value="pass" formNoValidate>{q.pass}</button>
                  </div>
                </form>
              ) : (
                <p className="muted">
                  {i.status === "answered" ? fmt(q.answeredWith, { answer: i.answer ?? "" }) : q.passed}
                </p>
              )}
            </article>
          ))
        )}
      </section>
    </>
  );
}
