import Link from "next/link";
import { getT } from "@/lib/i18n/server";

export default async function NotFound() {
  const t = await getT();
  return (
    <section className="state">
      <h1>{t.errorPage.notFound}</h1>
      <div className="actions">
        <Link className="btn ghost block" href="/">{t.errorPage.home}</Link>
      </div>
    </section>
  );
}
