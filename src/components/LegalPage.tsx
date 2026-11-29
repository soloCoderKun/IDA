import Link from "next/link";
import { aboutLocales, aboutMessages, type AboutLocale } from "@/lib/i18n/about";
import type { Block, LegalDoc } from "@/lib/i18n/legal";

function renderBlock(b: Block, i: number) {
  if (typeof b === "string") return <p key={i}>{b}</p>;
  if (Array.isArray(b))
    return (
      <ul key={i}>
        {b.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    );
  const external = b.href.startsWith("http");
  return (
    <p key={i}>
      <a href={b.href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {b.text}
      </a>
    </p>
  );
}

/** プライバシーポリシー・利用規約の共通レイアウト（ja / en / zh） */
export function LegalPage({ doc, lang, path }: { doc: LegalDoc; lang: AboutLocale; path: string }) {
  return (
    <article className="legal" lang={aboutMessages[lang].htmlLang}>
      <nav className="about-lang" aria-label="Language">
        {aboutLocales.map((l) => (
          <Link key={l} href={`${path}?lang=${l}`} aria-current={l === lang ? "true" : undefined} lang={aboutMessages[l].htmlLang}>
            {aboutMessages[l].langName}
          </Link>
        ))}
      </nav>
      <h1>{doc.title}</h1>
      <p className="muted">{doc.updatedLabel}</p>
      {doc.note && <p className="notice">{doc.note}</p>}
      <p>{doc.intro}</p>
      {doc.sections.map((s) => (
        <section key={s.h}>
          <h2>{s.h}</h2>
          {s.body.map(renderBlock)}
        </section>
      ))}
    </article>
  );
}
