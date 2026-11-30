import Link from "next/link";
import { redirect } from "next/navigation";
import { CONTACT_EMAIL } from "@/lib/i18n/legal";
import { getT } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n";
import { currentUser } from "@/lib/auth";
import { logoutAction, pauseAction, resumeAction, withdrawAction } from "./actions";

export default async function SettingsPage() {
  const t = await getT();
  const user = await currentUser();
  if (!user) redirect("/join");
  const s = t.settings;
  return (
    <>
      <h1>{s.title}</h1>
      <p className="lead">
        {fmt(s.me, { name: user.nickname, intents: user.intents.map((i) => t.common.intent[i]).join(t.common.listSep) })}
      </p>
      <hr className="rule" />
      <section>
        <h2>{s.discovery}</h2>
        <p className="lead">{user.discoveryEnabled ? s.discoveryOn : s.discoveryOff}</p>
        {user.discoveryEnabled ? (
          <form action={pauseAction} className="actions">
            <button className="btn ghost block" type="submit">{s.pause}</button>
            <p className="hint" style={{ margin: 0 }}>{s.pauseNote}</p>
          </form>
        ) : user.currentVersionId ? (
          <form action={resumeAction} className="actions">
            <button className="btn block" type="submit">{s.resume}</button>
          </form>
        ) : null}
      </section>
      {user.currentVersionId && (
        <>
          <hr className="rule" />
          <section>
            <h2>{s.withdraw}</h2>
            <p className="hint">{s.withdrawNote}</p>
            <form action={withdrawAction} className="actions">
              <button className="btn ghost block" type="submit">{s.withdrawConfirm}</button>
            </form>
          </section>
        </>
      )}
      <hr className="rule" />
      <section>
        <h2>{s.account}</h2>
        <form action={logoutAction} className="actions">
          <button className="btn text" type="submit">{s.logout}</button>
        </form>
      </section>
      <hr className="rule" />
      <section>
        <h2>{s.about}</h2>
        <ul className="settings-links">
          <li><Link href="/privacy">{t.consent.privacyLink}</Link></li>
          <li><Link href="/terms">{t.consent.termsLink}</Link></li>
          <li><a href={`mailto:${CONTACT_EMAIL}`}>{s.contact}</a></li>
        </ul>
      </section>
    </>
  );
}
