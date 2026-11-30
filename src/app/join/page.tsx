import { redirect } from "next/navigation";
import { getT } from "@/lib/i18n/server";
import { currentUser } from "@/lib/auth";
import { demoModeOn, DEMO_INVITE } from "@/lib/seed";
import { joinAction } from "./actions";

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const t = await getT();
  if (await currentUser()) redirect("/intro");
  const { error } = await searchParams;
  const msg = error ? (t.join.errors as Record<string, string>)[error] : null;
  const g = t.join.genders;
  return (
    <>
      <p className="eyebrow">JOIN</p>
      <h1>{t.join.title}</h1>
      <p className="lead">{t.join.lead}</p>
      <hr className="rule" />
      {msg && (
        <p className="error" role="alert">
          {msg}
        </p>
      )}
      <form action={joinAction}>
        <div className="field">
          <label htmlFor="invite">{t.join.invite}</label>
          <input id="invite" name="invite" type="text" required autoComplete="off" placeholder={t.join.invitePlaceholder}
            defaultValue={demoModeOn() ? DEMO_INVITE : ""} />
        </div>
        <div className="field">
          <label htmlFor="nickname">{t.join.nickname}</label>
          <input id="nickname" name="nickname" type="text" required maxLength={20} />
          <span className="hint">{t.join.nicknameHint}</span>
        </div>
        <div className="field">
          <label htmlFor="age">{t.join.age}</label>
          <div className="inline">
            <input id="age" name="age" type="number" min={18} max={99} required inputMode="numeric" />
          </div>
          <label className="check">
            <input type="checkbox" name="adult" required />
            <span>{t.join.adult}</span>
          </label>
        </div>
        <fieldset>
          <legend>{t.join.intents}</legend>
          <div className="choices">
            {(["romance", "friend"] as const).map((v) => (
              <label className="choice" key={v}>
                <input type="checkbox" name="intents" value={v} />
                <span>{t.common.intent[v]}</span>
              </label>
            ))}
          </div>
          <p className="hint" style={{ marginTop: 8 }}>{t.join.intentsHint}</p>
        </fieldset>
        <fieldset>
          <legend>{t.join.gender}</legend>
          <div className="choices">
            {(["female", "male", "other"] as const).map((v) => (
              <label className="choice" key={v}>
                <input type="radio" name="gender" value={v} />
                <span>{g[v]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>{t.join.seeking}</legend>
          <div className="choices">
            {(["female", "male", "other"] as const).map((v) => (
              <label className="choice" key={v}>
                <input type="checkbox" name="seeking" value={v} />
                <span>{g[v]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="field">
          <span className="label">{t.join.ageRange}</span>
          <div className="inline">
            <input aria-label={t.join.ageMinLabel} name="ageMin" type="number" min={18} max={99} defaultValue={20} required />
            <span>{t.join.ageFrom}</span>
            <input aria-label={t.join.ageMaxLabel} name="ageMax" type="number" min={18} max={99} defaultValue={45} required />
            <span>{t.join.ageTo}</span>
          </div>
        </div>
        <div className="field">
          <label className="check">
            <input type="checkbox" name="terms" required />
            <span>{t.join.termsAgree}</span>
          </label>
          <span className="hint">
            {t.join.termsNote}{" "}
            <a href="/terms" target="_blank" rel="noopener">{t.consent.termsLink}</a>
            {" ・ "}
            <a href="/privacy" target="_blank" rel="noopener">{t.consent.privacyLink}</a>
          </span>
        </div>
        <div className="actions">
          <button className="btn block" type="submit">{t.join.submit}</button>
        </div>
      </form>
    </>
  );
}
