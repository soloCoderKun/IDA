import Link from "next/link";
import type { AboutLocale } from "@/lib/i18n/about";
import { CONTACT_EMAIL, legalUi } from "@/lib/i18n/legal";

/** すべてのページの下に置く：プライバシーポリシー・利用規約・お問い合わせ */
export function Footer({ lang }: { lang: AboutLocale }) {
  const u = legalUi[lang];
  const q = lang === "ja" ? "" : `?lang=${lang}`;
  return (
    <footer className="site-footer">
      <div className="wrap">
        <nav aria-label="Legal">
          <Link href={`/privacy${q}`}>{u.privacy}</Link>
          <Link href={`/terms${q}`}>{u.terms}</Link>
          <a href={`mailto:${CONTACT_EMAIL}`}>{u.contact}</a>
        </nav>
        <p>{u.operator}</p>
      </div>
    </footer>
  );
}
