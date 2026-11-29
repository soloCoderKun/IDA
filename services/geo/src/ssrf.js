// SSRF guard: decide whether a URL is safe for the Worker to fetch.
// Workers cannot reach private networks anyway, but we refuse obvious
// internal targets up front so the service can never be used as a probe.

const BLOCKED_HOST_SUFFIXES = [".localhost", ".local", ".internal", ".intranet", ".lan", ".home", ".corp", ".arpa", ".test", ".invalid", ".example"];
// Our own service: never fetch ourselves (avoids loops and quota abuse).
const SELF_HOSTS = ["geo.attention-alpha.com", "preview-geo.attention-alpha.com"];

/** Parse a dotted IPv4 literal (also accepts the odd forms URL parsers normalise). Returns 4 octets or null. */
export function parseIPv4(host) {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!m) return null;
  const o = m.slice(1).map(Number);
  return o.every((n) => n >= 0 && n <= 255) ? o : null;
}

export function isPrivateIPv4([a, b, c]) {
  return (
    a === 0 || a === 10 || a === 127 ||
    (a === 100 && b >= 64 && b <= 127) || // CGNAT
    (a === 169 && b === 254) || // link-local / cloud metadata
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0 && (c === 0 || c === 2)) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113) ||
    a >= 224 // multicast, reserved, broadcast
  );
}

/** Expand an IPv6 literal (without brackets) to 8 hextets, or null. */
export function parseIPv6(host) {
  let h = host.toLowerCase();
  if (!h.includes(":")) return null;
  const v4 = /(\d+\.\d+\.\d+\.\d+)$/.exec(h);
  if (v4) {
    const o = parseIPv4(v4[1]);
    if (!o) return null;
    h = h.slice(0, -v4[1].length) + ((o[0] << 8) | o[1]).toString(16) + ":" + ((o[2] << 8) | o[3]).toString(16);
  }
  const parts = h.split("::");
  if (parts.length > 2) return null;
  const head = parts[0] ? parts[0].split(":") : [];
  const tail = parts.length === 2 && parts[1] ? parts[1].split(":") : [];
  const fill = parts.length === 2 ? 8 - head.length - tail.length : 0;
  if (fill < 0) return null;
  const all = [...head, ...Array(fill).fill("0"), ...tail];
  if (all.length !== 8 || !all.every((x) => /^[0-9a-f]{1,4}$/.test(x))) return null;
  return all.map((x) => parseInt(x, 16));
}

export function isPrivateIPv6(w) {
  if (w.every((x) => x === 0)) return true; // ::
  if (w.slice(0, 7).every((x) => x === 0) && w[7] === 1) return true; // ::1
  if (w.slice(0, 5).every((x) => x === 0) && (w[5] === 0xffff || w[5] === 0)) {
    // IPv4-mapped / compatible
    return isPrivateIPv4([w[6] >> 8, w[6] & 255, w[7] >> 8, w[7] & 255]);
  }
  if (w[0] === 0x64 && w[1] === 0xff9b) return isPrivateIPv4([w[6] >> 8, w[6] & 255, w[7] >> 8, w[7] & 255]); // NAT64
  if ((w[0] & 0xfe00) === 0xfc00) return true; // unique local fc00::/7
  if ((w[0] & 0xffc0) === 0xfe80) return true; // link-local
  if ((w[0] & 0xff00) === 0xff00) return true; // multicast
  if (w[0] === 0x2001 && w[1] === 0x0db8) return true; // documentation
  return false;
}

/**
 * Check a URL. Returns { ok: true, url } with a normalised URL object, or { ok: false, reason }.
 * reason is one of: invalid, scheme, port, credentials, host, private.
 */
export function checkUrl(input, { allowLocal = false } = {}) {
  let url;
  try {
    url = input instanceof URL ? new URL(input.href) : new URL(String(input));
  } catch {
    return { ok: false, reason: "invalid" };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return { ok: false, reason: "scheme" };
  if (url.username || url.password) return { ok: false, reason: "credentials" };
  url.hash = "";
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  // Test-only escape hatch: loopback fixtures (any port). Never enabled in deployed config.
  if (allowLocal && (host === "127.0.0.1" || host === "localhost")) return { ok: true, url };
  if (url.port) return { ok: false, reason: "port" }; // URL drops default ports, so any port here is non-standard
  if (!host || host.length > 253) return { ok: false, reason: "host" };
  if (host.startsWith("[")) {
    const w = parseIPv6(host.slice(1, -1));
    if (!w || isPrivateIPv6(w)) return { ok: false, reason: "private" };
    return { ok: true, url };
  }
  const v4 = parseIPv4(host);
  if (v4) return isPrivateIPv4(v4) ? { ok: false, reason: "private" } : { ok: true, url };
  if (/^[\d.]+$/.test(host) || /^0x/i.test(host)) return { ok: false, reason: "private" }; // odd numeric forms
  if (host === "localhost" || !host.includes(".")) return { ok: false, reason: "host" };
  if (BLOCKED_HOST_SUFFIXES.some((s) => host.endsWith(s))) return { ok: false, reason: "host" };
  if (SELF_HOSTS.includes(host)) return { ok: false, reason: "host" };
  if (!/^[a-z0-9.-]+$/.test(host) || host.split(".").some((l) => !l || l.length > 63)) return { ok: false, reason: "host" };
  return { ok: true, url };
}

/** Turn what a person typed ("example.com", " https://Example.com/a ") into a URL string. */
export function normalizeInput(raw) {
  let s = String(raw || "").trim();
  if (!s) return "";
  if (s.length > 2048) s = s.slice(0, 2048);
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = "https://" + s.replace(/^\/+/, "");
  return s;
}
