import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import { currentUser } from "@/lib/auth";
import { demoModeOn } from "@/lib/seed";
import { IdaLockup } from "@/components/Logo";
import type { Metadata } from "next";
import { indexingOn } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  return {
    alternates: { canonical: "/" },
    robots: indexingOn() ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export default async function Home() {
  const t = await getT();
  const user = await currentUser();
  return (
    <>
      <section className="hero">
        <IdaLockup size={124} />
        <h1>{t.home.title}</h1>
        <p className="lead">{t.home.lead}</p>
        <div className="actions">
          <Link className="btn block" href={user ? "/intro" : "/join"}>
            {user ? t.home.continue : t.home.start}
          </Link>
          {demoModeOn() && !user && (
            <Link className="btn ghost block" href="/demo">
              {t.home.tryDemo}
            </Link>
          )}
          <Link className="btn text" href="/about">
            {t.home.about}
          </Link>
          <p className="muted" style={{ margin: "4px 0 0" }}>{t.home.note}</p>
        </div>
      </section>

      <hr className="rule" />
      <p className="manifesto">
        {t.home.body.map((p) => (
          <span key={p} style={{ display: "block", marginBottom: "0.8em" }}>
            {p}
          </span>
        ))}
      </p>

      <section className="sheet" style={{ marginTop: 36 }}>
        <p className="eyebrow">HOW IT WORKS</p>
        <h2>{t.home.how.title}</h2>
        <ol className="steps">
          {t.home.how.steps.map(([title, body]) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{body}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
