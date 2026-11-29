import home from "./home.html";
import ida from "./ida.html";
import { AA_MARK } from "./mark.js";
import { LEFT_BRACKET, RIGHT_BRACKET, MARK_VIEWBOX, LEFT_VIEWBOX, RIGHT_VIEWBOX, DOT } from "../../../src/components/brand.ts";

// IDA のロゴは IDA アプリと同じパス（src/components/brand.ts）を使う
const IDA_MARK = `<svg class="ida-mark" viewBox="${MARK_VIEWBOX}" aria-hidden="true"><path d="${LEFT_BRACKET}${RIGHT_BRACKET}" fill="var(--ida-ink)"/><circle cx="${DOT.cx}" cy="${DOT.cy}" r="${DOT.r}" fill="var(--ida-dot)"/></svg>`;
const IDA_LEFT = `<svg class="bq-l" viewBox="${LEFT_VIEWBOX}" preserveAspectRatio="none" aria-hidden="true"><path d="${LEFT_BRACKET}" fill="var(--ida-ink)"/></svg>`;
const IDA_RIGHT = `<svg class="bq-r" viewBox="${RIGHT_VIEWBOX}" preserveAspectRatio="none" aria-hidden="true"><path d="${RIGHT_BRACKET}" fill="var(--ida-ink)"/></svg>`;

const fill = (html) =>
  html.replaceAll("{{AA_MARK}}", AA_MARK).replaceAll("{{IDA_MARK}}", IDA_MARK).replaceAll("{{IDA_LEFT}}", IDA_LEFT).replaceAll("{{IDA_RIGHT}}", IDA_RIGHT);

const PAGES = { "/": fill(home), "/ida": fill(ida) };

const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke-linecap="round"><rect width="48" height="48" rx="11" fill="#141213"/><path d="M24 24C30 13 43 13 43 24S30 35 24 24 5 13 5 24 18 35 24 24Z" stroke="#93a4ad" stroke-width="2.6"/><path d="M24 24C29 31 40 32 40 24S29 17 24 24 8 31 8 24 19 17 24 24Z" stroke="#d4998a" stroke-width="2.6"/></svg>`;

const headers = (type, cache = "public, max-age=300") => ({
  "content-type": type,
  "cache-control": cache,
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
});

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.hostname === "www.attention-alpha.com") {
      url.hostname = "attention-alpha.com";
      return Response.redirect(url.toString(), 301);
    }
    const path = url.pathname.replace(/\/+$/, "") || "/";
    if (path === "/favicon.svg") return new Response(FAVICON, { headers: headers("image/svg+xml", "public, max-age=86400") });
    if (path === "/app" || path === "/ida/app") return Response.redirect("https://ida.attention-alpha.com/", 302);
    const page = PAGES[path];
    if (page) return new Response(page, { headers: headers("text/html; charset=utf-8") });
    return new Response(PAGES["/"].replace("<!--404-->", '<p class="lost">This page drifted out of attention. ↩ <a href="/">Home</a></p>'), {
      status: 404,
      headers: headers("text/html; charset=utf-8"),
    });
  },
};
