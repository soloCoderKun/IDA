import Link from "next/link";
import { t } from "@/lib/i18n";
import type { User } from "@/lib/users";
import { IdaMark } from "./Logo";
import { NavLinks } from "./NavLinks";

export function Header({ user }: { user: User | null }) {
  return (
    <>
      {user?.isFictional && (
        <div className="banner-fiction" role="note">
          {t.common.fictional}「{user.nickname}」としてログイン中
        </div>
      )}
      <header className="site-header">
        <div className="wrap">
          <Link href={user ? "/intro" : "/"} className="brand" aria-label={`${t.brand.wordmark}（${t.brand.reading}）`}>
            <IdaMark size={30} />
            <span className="brand-word">IDA</span>
            <span className="brand-kana">あいだ</span>
          </Link>
          {user && <NavLinks />}
        </div>
      </header>
    </>
  );
}
