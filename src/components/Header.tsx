import Link from "next/link";
import { fmt, getMessages, type Locale } from "@/lib/i18n";
import type { User } from "@/lib/users";
import { IdaMark } from "./Logo";
import { NavLinks } from "./NavLinks";
import { LangMenu } from "./LangMenu";

export function Header({ user, locale, path }: { user: User | null; locale: Locale; path: string }) {
  const t = getMessages(locale);
  return (
    <>
      {user?.isFictional && (
        <div className="banner-fiction" role="note">
          {fmt(t.common.fictionalBanner, { name: user.nickname })}
        </div>
      )}
      <header className="site-header">
        <div className="wrap">
          <Link href={user ? "/intro" : "/"} className="brand" aria-label="IDA（あいだ）">
            <IdaMark size={30} />
            <span className="brand-word">IDA</span>
            <span className="brand-kana">あいだ</span>
          </Link>
          <div className="header-right">
            {user && <NavLinks />}
            <LangMenu locale={locale} path={path || "/"} />
          </div>
        </div>
      </header>
    </>
  );
}
