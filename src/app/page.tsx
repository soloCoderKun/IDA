import Link from "next/link";
import { t } from "@/lib/i18n";
import { currentUser } from "@/lib/auth";
import { demoModeOn } from "@/lib/seed";

export default async function Home() {
  const user = await currentUser();
  return (
    <>
      <section className="hero">
        <p className="brandline">
          IDA <span>— {t.brand.reading}</span>
        </p>
        <h1>{t.home.title}</h1>
        <p className="lead">{t.home.lead}</p>
        <div className="actions">
          <Link className="btn block" href={user ? "/intro" : "/join"}>
            {user ? t.home.continue : t.home.start}
          </Link>
          <p className="muted" style={{ textAlign: "center", margin: 0 }}>
            {t.home.note}
            {demoModeOn() && (
              <>
                {"　"}
                <Link href="/demo">デモ用の架空メンバーで試す</Link>
              </>
            )}
          </p>
        </div>
      </section>
      <hr className="rule" />
      {t.home.body.map((p) => (
        <p key={p}>{p}</p>
      ))}
      <section style={{ marginTop: 40 }}>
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
