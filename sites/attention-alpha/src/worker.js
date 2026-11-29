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

const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="11" fill="#12110f"/><circle cx="14" cy="30" r="4.2" fill="#ece6da"/><circle cx="34" cy="18" r="4.2" fill="#ece6da"/><path d="M17.6 28 30.4 20" stroke="#a9b977" stroke-width="2.2" stroke-linecap="round"/><circle cx="24" cy="24" r="2.3" fill="#a9b977"/></svg>`;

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
