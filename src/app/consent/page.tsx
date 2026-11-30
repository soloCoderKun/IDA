import Link from "next/link";
import { redirect } from "next/navigation";
import { getT } from "@/lib/i18n/server";
import { currentUser } from "@/lib/auth";
import { needsConsent } from "@/lib/account";
import { acceptAction, declineAction } from "./actions";

/** 既存ユーザーに一度だけ出す同意画面（規約の版が上がったときも） */
export default async function ConsentPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const t = await getT();
  const user = await currentUser();
  if (!user) redirect("/join");
  if (!needsConsent(user)) redirect("/intro");
  const { error } = await searchParams;
  const c = t.consent;
  return (
    <>
      <h1>{c.title}</h1>
      <p className="lead">{c.lead}</p>
      <hr className="rule" />
      {error && (
        <p className="error" role="alert">
          {t.join.errors.terms}
        </p>
      )}
      <ul className="items" style={{ fontFamily: "var(--sans)", fontSize: 15 }}>
        {c.points.map((p) => (
          <li key={p} style={{ fontFamily: "var(--sans)", fontSize: 15 }}>
            {p}
          </li>
        ))}
      </ul>
      <p>
        <Link href="/terms" target="_blank">{c.termsLink}</Link>
        {" ・ "}
        <Link href="/privacy" target="_blank">{c.privacyLink}</Link>
      </p>
      <form action={acceptAction}>
        <label className="check">
          <input type="checkbox" name="terms" required />
          <span>{c.agree}</span>
        </label>
        <div className="actions">
          <button className="btn block" type="submit">{c.submit}</button>
        </div>
      </form>
      <form action={declineAction} className="actions" style={{ marginTop: 8 }}>
        <button className="btn text" type="submit">{c.logout}</button>
      </form>
    </>
  );
}
