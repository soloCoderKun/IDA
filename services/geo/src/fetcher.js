// Safe fetching: manual redirects (each hop re-checked), size cap, timeout,
// subrequest budget. Never follows redirects to a host the guard refuses.
import { checkUrl } from "./ssrf.js";

export const UA = "AttentionAlphaGEO/0.1 (+https://geo.attention-alpha.com)";
export const GPTBOT_UA = "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.2; +https://openai.com/gptbot";
export const BROWSER_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const LIMITS = { maxRedirects: 5, maxBytes: 2 * 1024 * 1024, timeoutMs: 8000, maxSubrequests: 40 };

export class Budget {
  constructor(max = LIMITS.maxSubrequests) { this.left = max; }
  take() {
    if (this.left <= 0) throw new FetchError("budget");
    this.left--;
  }
}

export class FetchError extends Error {
  constructor(code, detail) { super(code); this.code = code; this.detail = detail; }
}

async function readCapped(res, maxBytes) {
  if (!res.body) return { bytes: new Uint8Array(0), truncated: false };
  const reader = res.body.getReader();
  const chunks = [];
  let size = 0, truncated = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (size + value.byteLength > maxBytes) {
      chunks.push(value.subarray(0, maxBytes - size));
      size = maxBytes;
      truncated = true;
      try { await reader.cancel(); } catch {}
      break;
    }
    chunks.push(value);
    size += value.byteLength;
  }
  const bytes = new Uint8Array(size);
  let off = 0;
  for (const c of chunks) { bytes.set(c, off); off += c.byteLength; }
  return { bytes, truncated };
}

function decode(bytes, contentType) {
  let charset = /charset=["']?([\w-]+)/i.exec(contentType || "")?.[1];
  if (!charset) {
    const head = new TextDecoder("latin1").decode(bytes.subarray(0, 2048));
    charset = /<meta[^>]+charset=["']?([\w-]+)/i.exec(head)?.[1];
  }
  try { return new TextDecoder(charset || "utf-8").decode(bytes); }
  catch { return new TextDecoder("utf-8").decode(bytes); }
}

/**
 * Fetch a URL safely.
 * opts: ua, budget, allowLocal, sameHost (string: refuse redirects leaving this host), maxBytes, fetchImpl
 * Returns { status, url (final), headers, text, truncated, redirects, chain } — throws FetchError on refusal/network failure.
 */
export async function safeFetch(input, opts = {}) {
  const { ua = UA, budget = new Budget(), allowLocal = false, sameHost = null, maxBytes = LIMITS.maxBytes, fetchImpl = fetch, accept = "text/html,application/xhtml+xml,*/*;q=0.8", readBody = true } = opts;
  let current = input;
  const chain = [];
  for (let hop = 0; hop <= LIMITS.maxRedirects; hop++) {
    const check = checkUrl(current, { allowLocal });
    if (!check.ok) throw new FetchError("blocked", check.reason);
    const url = check.url;
    if (sameHost && url.hostname !== sameHost && url.hostname !== "www." + sameHost && "www." + url.hostname !== sameHost) {
      throw new FetchError("offhost", url.hostname);
    }
    budget.take();
    let res;
    try {
      res = await fetchImpl(url.href, {
        method: "GET",
        redirect: "manual",
        headers: { "user-agent": ua, accept, "accept-language": "en,ja;q=0.8,zh;q=0.7" },
        signal: AbortSignal.timeout(LIMITS.timeoutMs),
      });
    } catch (e) {
      throw new FetchError(e?.name === "TimeoutError" || e?.name === "AbortError" ? "timeout" : "network", String(e?.message || e));
    }
    chain.push({ url: url.href, status: res.status });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      try { await res.body?.cancel(); } catch {}
      if (hop === LIMITS.maxRedirects) throw new FetchError("redirects");
      current = new URL(res.headers.get("location"), url).href;
      continue;
    }
    let text = "", truncated = false;
    if (readBody) {
      try {
        const r = await readCapped(res, maxBytes);
        truncated = r.truncated;
        text = decode(r.bytes, res.headers.get("content-type"));
      } catch (e) {
        throw new FetchError(e?.name === "TimeoutError" ? "timeout" : "network", String(e?.message || e));
      }
    } else {
      try { await res.body?.cancel(); } catch {}
    }
    return { status: res.status, url: url.href, headers: res.headers, text, truncated, redirects: hop, chain };
  }
  throw new FetchError("redirects");
}

/** Like safeFetch but never throws: returns { error } instead. */
export async function tryFetch(input, opts) {
  try { return await safeFetch(input, opts); }
  catch (e) { return { error: e?.code || "network", detail: e?.detail }; }
}
