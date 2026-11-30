import type { MetadataRoute } from "next";
import { getT } from "@/lib/i18n/server";

// ホーム画面に追加できるように（PWA）
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const t = await getT();
  return {
    name: t.meta.title,
    short_name: "IDA",
    description: t.meta.description,
    start_url: "/intro",
    display: "standalone",
    background_color: "#f6f3f1",
    theme_color: "#f6f3f1",
    lang: "ja",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
