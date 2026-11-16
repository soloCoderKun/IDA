import Link from "next/link";
import { t } from "@/lib/i18n";
import { currentUser } from "@/lib/auth";
import { NavLinks } from "./NavLinks";

export async function Header() {
  const user = await currentUser();
  return (
    <>
      {user?.isFictional && (
        <div className="banner-fiction" role="note">
          {t.common.fictional}「{user.nickname}」としてログイン中
        </div>
      )}
      <header className="site-header">
        <div className="wrap">
          <Link href={user ? "/intro" : "/"} className="wordmark" aria-label={`${t.brand.wordmark}（${t.brand.reading}）`}>
            {t.brand.wordmark}
            <small>{t.brand.reading}</small>
          </Link>
          {user && <NavLinks />}
        </div>
      </header>
    </>
  );
}
