import Link from "next/link";
import { t } from "@/lib/i18n";

export default function NotFound() {
  return (
    <section className="state">
      <h1>{t.errorPage.notFound}</h1>
      <div className="actions">
        <Link className="btn ghost block" href="/">{t.errorPage.home}</Link>
      </div>
    </section>
  );
}
