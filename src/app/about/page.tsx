import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { aboutLocales, aboutMessages, pickAboutLocale } from "@/lib/i18n/about";
import { demoModeOn } from "@/lib/seed";
import { OG_IMAGE, indexingOn, siteUrl } from "@/lib/site";
import { Opening } from "@/components/about/Opening";
import { Story } from "@/components/about/Story";
import { HowDemo } from "@/components/about/HowDemo";
import "./about.css";

type Props = { searchParams: Promise<{ lang?: string }> };

async function locale(searchParams: Props["searchParams"]) {
  const { lang } = await searchParams;
  return pickAboutLocale(lang, (await headers()).get("accept-language"));
}

const ogLocale = { ja: "ja_JP", en: "en_US", zh: "zh_CN" } as const;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const lang = await locale(searchParams);
  const m = aboutMessages[lang];
  const url = `/about?lang=${lang}`;
  return {
    title: { absolute: m.meta.title },
    description: m.meta.description,
    alternates: {
      canonical: url,
      languages: {
        ...Object.fromEntries(aboutLocales.map((l) => [aboutMessages[l].htmlLang, `/about?lang=${l}`])),
        "x-default": "/about",
      },
    },
    robots: indexingOn() ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      type: "website",
      siteName: "IDA",
      url,
      title: m.meta.title,
      description: m.meta.description,
      locale: ogLocale[lang],
      alternateLocale: aboutLocales.filter((l) => l !== lang).map((l) => ogLocale[l]),
      images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: "IDA（あいだ）" }],
    },
    twitter: { card: "summary_large_image", title: m.meta.title, description: m.meta.description, images: [OG_IMAGE] },
  };
}

/** 構造化データ（SoftwareApplication、運営は Attention Alpha、18 歳以上） */
function jsonLd(lang: (typeof aboutLocales)[number]) {
  const m = aboutMessages[lang];
  const base = siteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "IDA（あいだ）",
    alternateName: "IDA",
    url: `${base}/about?lang=${lang}`,
    description: m.meta.description,
    inLanguage: ["ja", "en", "zh-Hans"],
    applicationCategory: "SocialNetworkingApplication",
    operatingSystem: "Web",
    image: OG_IMAGE,
    offers: { "@type": "Offer", price: "0", priceCurrency: "JPY" },
    audience: { "@type": "PeopleAudience", suggestedMinAge: 18 },
    contentRating: "18+",
    publisher: { "@type": "Organization", name: "Attention Alpha", url: "https://attention-alpha.com" },
  };
}

export default async function AboutPage({ searchParams }: Props) {
  const lang = await locale(searchParams);
  const m = aboutMessages[lang];
  return (
    <div className="about" lang={m.htmlLang}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(lang)).replace(/</g, "\\u003c") }} />
      <Opening skip={m.opening.skip} tagline={m.opening.tagline} />

      <nav className="about-lang" aria-label="Language">
        {aboutLocales.map((l) => (
          <Link key={l} href={`/about?lang=${l}`} aria-current={l === lang ? "true" : undefined} hrefLang={aboutMessages[l].htmlLang} lang={aboutMessages[l].htmlLang}>
            {aboutMessages[l].langName}
          </Link>
        ))}
      </nav>

      <Story label={m.story.label} lines={m.story.lines} />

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
