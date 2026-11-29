import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { aboutLocales, aboutMessages, pickAboutLocale } from "@/lib/i18n/about";
import { demoModeOn } from "@/lib/seed";
import { Opening } from "@/components/about/Opening";
import { Story } from "@/components/about/Story";
import { HowDemo } from "@/components/about/HowDemo";
import "./about.css";

type Props = { searchParams: Promise<{ lang?: string }> };

async function locale(searchParams: Props["searchParams"]) {
  const { lang } = await searchParams;
  return pickAboutLocale(lang, (await headers()).get("accept-language"));
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const m = aboutMessages[await locale(searchParams)];
  return { title: m.meta.title, description: m.meta.description };
}

export default async function AboutPage({ searchParams }: Props) {
  const lang = await locale(searchParams);
  const m = aboutMessages[lang];
  return (
    <div className="about" lang={m.htmlLang}>
      <Opening skip={m.opening.skip} tagline={m.opening.tagline} />

      <nav className="about-lang" aria-label="Language">
        {aboutLocales.map((l) => (
          <Link key={l} href={`/about?lang=${l}`} aria-current={l === lang ? "true" : undefined} hrefLang={aboutMessages[l].htmlLang} lang={aboutMessages[l].htmlLang}>
            {aboutMessages[l].langName}
          </Link>
        ))}
      </nav>

      <Story label={m.story.label} lines={m.story.lines} scrollHint={m.story.scrollHint} />

      <section className="about-section" aria-labelledby="how-title">
        <p className="eyebrow">{m.how.label}</p>
        <h2 id="how-title">{m.how.title}</h2>
        <p className="lead">{m.how.lead}</p>
        <HowDemo m={m.how} />
      </section>

      <section className="about-section" aria-labelledby="principles-title">
        <p className="eyebrow">{m.principles.label}</p>
        <h2 id="principles-title" className="about-big">
          {m.principles.title}
        </h2>
        <ol className="principles">
          {m.principles.items.map((p, i) => (
            <li key={p.title}>
              <span className="principles-n" aria-hidden="true">
                {["i.", "ii.", "iii.", "iv."][i]}
              </span>
              <h3>{p.title}</h3>
              <p>{p.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="about-cta" aria-labelledby="cta-title">
        <h2 id="cta-title">{m.cta.title}</h2>
        <p className="lead">{m.cta.body}</p>
        <div className="actions">
          {demoModeOn() && (
            <Link className="btn block" href="/demo">
              {m.cta.demo}
            </Link>
          )}
          <Link className={demoModeOn() ? "btn ghost block" : "btn block"} href="/join">
            {m.cta.join}
          </Link>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            {m.cta.note}
          </p>
        </div>
      </section>
    </div>
  );
}
