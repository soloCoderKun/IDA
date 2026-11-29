import type { MetadataRoute } from "next";
import { aboutLocales, aboutMessages } from "@/lib/i18n/about";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const languages = Object.fromEntries(aboutLocales.map((l) => [aboutMessages[l].htmlLang, `${base}/about?lang=${l}`]));
  return [
    ...aboutLocales.map((l) => ({
      url: `${base}/about?lang=${l}`,
      changeFrequency: "monthly" as const,
      priority: l === "ja" ? 1 : 0.9,
      alternates: { languages: { ...languages, "x-default": `${base}/about` } },
    })),
    { url: `${base}/`, changeFrequency: "monthly" as const, priority: 0.6 },
    ...(["privacy", "terms"] as const).flatMap((p) =>
      aboutLocales.map((l) => ({ url: `${base}/${p}?lang=${l}`, changeFrequency: "yearly" as const, priority: 0.3 })),
    ),
  ];
}
