"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "./I18nProvider";

const section = (href: string) => href.split("/").slice(0, 2).join("/");

export function NavLinks() {
  const t = useT();
  const links = [
    ["/intro", t.nav.intro],
    ["/questions", t.nav.questions],
    ["/rooms", t.nav.rooms],
    ["/profile/edit", t.nav.profile],
    ["/settings", t.nav.settings],
  ] as const;
  const path = usePathname();
  const current = (href: string) => (path.startsWith(section(href)) ? "page" : undefined);
  // 会話の中では、入力欄を隠さないよう下のタブを出さない
  const inRoom = /^\/rooms\/[^/]+/.test(path);
  return (
    <>
      <nav className="nav-top" aria-label={t.nav.main}>
        {links.map(([href, label]) => (
          <Link key={href} href={href} aria-current={current(href)}>
            {label}
          </Link>
        ))}
      </nav>
      {!inRoom && (
        <nav className="tabbar" aria-label={t.nav.mainBottom}>
          {links.map(([href, label]) => (
            <Link key={href} href={href} aria-current={current(href)}>
              {label}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
