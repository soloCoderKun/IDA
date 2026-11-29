// robots.txt parsing per RFC 9309 (group matching, longest-match, allow wins ties, * and $ wildcards).

/** The AI crawlers we report on. kind: "search" = fetches pages to answer/cite now; "training" = collects data for models. */
export const AI_BOTS = [
  { token: "GPTBot", owner: "OpenAI", kind: "training" },
  { token: "OAI-SearchBot", owner: "OpenAI", kind: "search" },
  { token: "ChatGPT-User", owner: "OpenAI", kind: "search" },
  { token: "ClaudeBot", owner: "Anthropic", kind: "training" },
  { token: "Claude-SearchBot", owner: "Anthropic", kind: "search" },
  { token: "PerplexityBot", owner: "Perplexity", kind: "search" },
  { token: "Google-Extended", owner: "Google", kind: "training" },
  { token: "Applebot-Extended", owner: "Apple", kind: "training" },
  { token: "CCBot", owner: "Common Crawl", kind: "training" },
  { token: "Bytespider", owner: "ByteDance", kind: "training" },
  { token: "meta-externalagent", owner: "Meta", kind: "training" },
];

export function parseRobots(text) {
  const groups = []; // { agents: [], rules: [{allow, path}] }
  const sitemaps = [];
  let cur = null, lastWasAgent = false;
  for (const raw of String(text || "").split(/\r\n|\r|\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    if (!line) continue;
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    const key = m[1].toLowerCase(), val = m[2].trim();
    if (key === "user-agent") {
      if (!cur || !lastWasAgent) { cur = { agents: [], rules: [] }; groups.push(cur); }
      cur.agents.push(val.toLowerCase());
      lastWasAgent = true;
    } else if (key === "allow" || key === "disallow") {
      lastWasAgent = false;
      if (!cur) continue;
      if (key === "disallow" && val === "") continue; // empty disallow = allow all
      cur.rules.push({ allow: key === "allow", path: val });
    } else if (key === "sitemap") {
      if (val) sitemaps.push(val);
    } else {
      lastWasAgent = false;
    }
  }
  return { groups, sitemaps };
}

function ruleMatches(pattern, path) {
  // Escape regex, then restore wildcards.
  let re = pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
  if (re.endsWith("\\$")) re = re.slice(0, -2) + "$";
  try { return new RegExp("^" + re).test(path); } catch { return false; }
}

/** Rules that apply to a bot token: its own groups if any, otherwise the * group(s). */
export function rulesFor(parsed, token) {
  const t = token.toLowerCase();
  const own = parsed.groups.filter((g) => g.agents.some((a) => a.split("/")[0].trim() === t));
  const use = own.length ? own : parsed.groups.filter((g) => g.agents.includes("*"));
  return { rules: use.flatMap((g) => g.rules), specific: own.length > 0 };
}

/** Is `path` allowed for `token`? Returns { allowed, specific } (specific = robots.txt names the bot explicitly). */
export function isAllowed(parsed, token, path = "/") {
  const { rules, specific } = rulesFor(parsed, token);
  let best = null;
  for (const r of rules) {
    if (!ruleMatches(r.path, path)) continue;
    const len = r.path.length;
    if (!best || len > best.len || (len === best.len && r.allow && !best.allow)) best = { len, allow: r.allow };
  }
  return { allowed: best ? best.allow : true, specific };
}
