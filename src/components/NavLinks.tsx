"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { t } from "@/lib/i18n";

const links = [
  ["/intro", t.nav.intro],
  ["/questions", t.nav.questions],
  ["/rooms", t.nav.rooms],
  ["/profile/edit", t.nav.profile],
  ["/settings", t.nav.settings],
] as const;

export function NavLinks() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="メイン">
      {links.map(([href, label]) => (
        <Link key={href} href={href} aria-current={path.startsWith(href.split("/").slice(0, 2).join("/")) ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
