import type { MetadataRoute } from "next";
import { indexingOn, siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  if (!indexingOn()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: ["/$", "/about", "/privacy", "/terms"],
      disallow: ["/api/", "/demo", "/join", "/intro", "/rooms", "/questions", "/profile", "/settings"],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
