// フォントをこのサイトから配信するための準備（訪問者の IP を外部のフォントサービスに送らない）。
// @fontsource の woff2（CJK は unicode-range で約 120 分割済み。ブラウザは使う文字の分だけ読む）を
// public/fonts/<版>/ にコピーし、@font-face の CSS（ja.css / zh.css）を作る。
// 本番（Cloudflare）では public/fonts を Worker に同梱せず、KV に置いて Worker が配信する（cf-deploy-embedded.mjs）。
//
// 使い方: node scripts/fonts.mjs   （build / dev / cf:build の前に自動で走る）
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const fs = (pkg) => path.join(root, "node_modules", "@fontsource", pkg);

// 画面で使っている書体と太さ（globals.css の --serif-latin / --mincho / --sans と合わせる）
const SETS = {
  ja: [
    ["instrument-serif", "400"],
    ["noto-sans-jp", "400"],
    ["noto-sans-jp", "500"],
    ["shippori-mincho", "500"],
    ["shippori-mincho", "600"],
  ],
  // 中国語のページ（/about?lang=zh など）だけで追加で読む
  zh: [
    ["noto-serif-sc", "500"],
    ["noto-serif-sc", "600"],
  ],
};

const versions = Object.values(SETS)
  .flat()
  .map(([pkg]) => `${pkg}@${JSON.parse(readFileSync(path.join(fs(pkg), "package.json"), "utf8")).version}`);
const ver = createHash("sha256").update([...new Set(versions)].sort().join(",")).digest("hex").slice(0, 10);

const outRoot = path.join(root, "public", "fonts");
const out = path.join(outRoot, ver);
rmSync(outRoot, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

let files = 0;
for (const [name, set] of Object.entries(SETS)) {
  let css = "";
  for (const [pkg, weight] of set) {
    const src = readFileSync(path.join(fs(pkg), `${weight}.css`), "utf8");
    css += src.replace(/src: url\(\.\/files\/([^)]+\.woff2)\) format\('woff2'\)(, url\([^)]+\) format\('woff'\))?/g, (_m, file) => {
      const from = path.join(fs(pkg), "files", file);
      if (!existsSync(path.join(out, file))) {
        copyFileSync(from, path.join(out, file));
        files++;
      }
      return `src: url(/fonts/${ver}/${file}) format('woff2')`;
    });
  }
  // コメントを落として少し軽く
  writeFileSync(path.join(out, `${name}.css`), css.replace(/\/\*[^*]*\*\//g, "").replace(/\n\s*\n/g, "\n"));
}

writeFileSync(
  path.join(root, "src", "lib", "fonts.generated.ts"),
  `// scripts/fonts.mjs が生成する。手で編集しない。\nexport const FONT_CSS = { ja: "/fonts/${ver}/ja.css", zh: "/fonts/${ver}/zh.css" } as const;\n`,
);
console.log(`fonts: ${files} woff2 → public/fonts/${ver}/`);
