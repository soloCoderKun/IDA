// Cloudflare へのデプロイ（静的ファイルを Worker に同梱する方式）。
//
// 通常の `opennextjs-cloudflare deploy` は静的ファイルを Workers Static Assets として別途アップロードする。
// そのアップロードは短期 JWT を Authorization ヘッダーで送るため、ヘッダーを書き換えるプロキシ越し
// （例：Claude Code のクラウド環境）では 401 になる。この方式では静的ファイル（約 1MB）を Worker の
// スクリプトに同梱し、Worker 自身が配信する。API トークンだけで完結し、無料枠の上限（圧縮後 3MB）に収まる。
//
// 使い方: npm run cf:build && node scripts/cf-deploy-embedded.mjs [--env preview] [--dry-run]
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const assetsDir = path.join(root, ".open-next", "assets");
const types = { ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".json": "application/json", ".txt": "text/plain; charset=utf-8", ".ico": "image/x-icon", ".png": "image/png", ".woff2": "font/woff2" };
const binary = new Set([".ico", ".png", ".woff2"]);

const files = {};
const fontFiles = []; // /fonts/ 以下は同梱せず KV へ（サイズ上限のため）
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else {
      const rel = "/" + path.relative(assetsDir, full).split(path.sep).join("/");
      if (rel.startsWith("/fonts/")) {
        fontFiles.push({ rel, full });
        continue;
      }
      const ext = path.extname(name);
      const buf = readFileSync(full);
      files[rel] = { t: types[ext] ?? "application/octet-stream", b: binary.has(ext) ? 1 : 0, d: binary.has(ext) ? buf.toString("base64") : buf.toString("utf8") };
    }
  }
})(assetsDir);

writeFileSync(path.join(root, ".open-next", "embedded-assets.mjs"), `export const ASSETS = ${JSON.stringify(files)};\n`);
writeFileSync(
  path.join(root, ".open-next", "embedded-worker.mjs"),
  `import openNext from "./worker.js";
export * from "./worker.js";
import { ASSETS } from "./embedded-assets.mjs";

const decode = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

const FONT_TYPES = { ".woff2": "font/woff2", ".css": "text/css; charset=utf-8" };

/** /fonts/<版>/... を KV から配信する（版ごとにパスが変わるので、ずっとキャッシュしてよい） */
async function serveFont(request, env, ctx, url) {
  const cache = caches.default;
  const hit = await cache.match(request);
  if (hit) return hit;
  const body = env.FONTS ? await env.FONTS.get(url.pathname.slice(1), { type: "arrayBuffer" }) : null;
  if (!body) return new Response("Not found", { status: 404 });
  const ext = url.pathname.slice(url.pathname.lastIndexOf("."));
  const res = new Response(request.method === "HEAD" ? null : body, {
    headers: {
      "content-type": FONT_TYPES[ext] ?? "application/octet-stream",
      "cache-control": "public, max-age=31536000, immutable",
      "access-control-allow-origin": "*",
    },
  });
  if (request.method === "GET") ctx.waitUntil(cache.put(request, res.clone()));
  return res;
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === "GET" || request.method === "HEAD") {
      const url = new URL(request.url);
      if (url.pathname.startsWith("/fonts/")) return serveFont(request, env, ctx, url);
      let key = url.pathname;
      try {
        key = decodeURIComponent(key); // 例: /rooms/[id]/ のチャンクは %5Bid%5D で要求される
      } catch {}
      const a = ASSETS[key] ?? ASSETS[url.pathname];
      if (a) {
        const immutable = url.pathname.startsWith("/_next/static/");
        return new Response(request.method === "HEAD" ? null : a.b ? decode(a.d) : a.d, {
          headers: {
            "content-type": a.t,
            "cache-control": immutable ? "public, max-age=31536000, immutable" : "public, max-age=3600",
          },
        });
      }
    }
    return openNext.fetch(request, env, ctx);
  },
};
`,
);

// wrangler.jsonc から assets を外し、エントリを差し替えた設定を作る
const src = readFileSync(path.join(root, "wrangler.jsonc"), "utf8").replace(/^\s*\/\/.*$/gm, "");
const cfg = JSON.parse(src);
delete cfg.assets;
cfg.main = "embedded-worker.mjs";
for (const d of [...(cfg.d1_databases ?? []), ...Object.values(cfg.env ?? {}).flatMap((e) => e.d1_databases ?? [])]) d.migrations_dir = "../migrations";
delete cfg.$schema;
const cfgPath = path.join(root, ".open-next", "wrangler.embedded.json");
writeFileSync(cfgPath, JSON.stringify(cfg, null, 2));
console.log(`embedded ${Object.keys(files).length} static files`);

// フォントを KV に上げる（まだ無いキーだけ。KV の無料枠は書き込み 1 日 1,000 回まで）
const dryRun = process.argv.includes("--dry-run");
const fontsNs = (cfg.kv_namespaces ?? []).find((k) => k.binding === "FONTS")?.id;
if (fontFiles.length && fontsNs && !dryRun) {
  const wr = (...a) => execFileSync("npx", ["wrangler", ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], maxBuffer: 64 * 1024 * 1024 });
  const prefix = fontFiles[0].rel.split("/").slice(1, 3).join("/") + "/"; // fonts/<版>/
  const existing = new Set(JSON.parse(wr("kv", "key", "list", "--namespace-id", fontsNs, "--prefix", prefix, "--remote")).map((k) => k.name));
  const missing = fontFiles.filter((f) => !existing.has(f.rel.slice(1)));
  for (let i = 0; i < missing.length; i += 200) {
    const chunk = missing.slice(i, i + 200).map((f) => ({ key: f.rel.slice(1), value: readFileSync(f.full).toString("base64"), base64: true }));
    const bulk = path.join(root, ".open-next", "fonts-bulk.json");
    writeFileSync(bulk, JSON.stringify(chunk));
    wr("kv", "bulk", "put", bulk, "--namespace-id", fontsNs, "--remote");
  }
  console.log(`fonts: ${missing.length} uploaded to KV, ${existing.size} already there`);
}

const args = ["wrangler", "deploy", "--config", cfgPath];
const envIdx = process.argv.indexOf("--env");
if (envIdx > 0) args.push("--env", process.argv[envIdx + 1]);
if (dryRun) args.push("--dry-run", "--outdir", path.join(root, ".open-next", "dry-run"));
execFileSync("npx", args, { stdio: "inherit" });
