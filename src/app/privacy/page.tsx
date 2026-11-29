import type { Metadata } from "next";
import { headers } from "next/headers";
import { pickAboutLocale, aboutLocales, aboutMessages } from "@/lib/i18n/about";
import { legalDocs } from "@/lib/i18n/legal";
import { LegalPage } from "@/components/LegalPage";
import { indexingOn } from "@/lib/site";

type Props = { searchParams: Promise<{ lang?: string }> };

async function locale(searchParams: Props["searchParams"]) {
  const { lang } = await searchParams;
  return pickAboutLocale(lang, (await headers()).get("accept-language"));
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const lang = await locale(searchParams);
  const doc = legalDocs.privacy[lang];
  return {
    title: { absolute: `${doc.title} — IDA` },
    alternates: {
      canonical: `/privacy?lang=${lang}`,
      languages: Object.fromEntries(aboutLocales.map((l) => [aboutMessages[l].htmlLang, `/privacy?lang=${l}`])),
    },
    robots: indexingOn() ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export default async function Page({ searchParams }: Props) {
  const lang = await locale(searchParams);
  return <LegalPage doc={legalDocs.privacy[lang]} lang={lang} path="/privacy" />;
}
