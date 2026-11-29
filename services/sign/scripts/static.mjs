// 把 public/ 里的静态文件打进 Worker（不用 Workers Assets 上传），生成 src/static.gen.ts（不进仓库）。
// 原因：部署环境的代理会替换资产上传会话的令牌，资产上传一律 401；打包进 Worker 则和代码一起原子发布。
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const pub = join(root, "public");
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else if (/\.[a-z0-9]+$/i.test(name) && name !== "_headers") files.push(relative(pub, full).split("\\").join("/"));
  }
})(pub);
files.sort();
// 免费计划的体积上限（压缩后 3 MB）放不下全部 pdf.js 资源：标准字体放在 R2 的 static/ 下，由 Worker 转发。
// 上传：node scripts/static.mjs --upload <env>（见 README）。
export const IN_R2 = (f) => f.startsWith("vendor/pdfjs/standard_fonts/");
const bundled = files.filter((f) => !IN_R2(f));
// 文字类文件直接写成字符串（测试里页面脚本还要按普通模块导入，不能套 Data 规则）；二进制按 Data 规则导入。
const TEXT = /\.(html|css|js|mjs|svg|txt)$/;
const binary = bundled.filter((f) => !TEXT.test(f));
writeFileSync(
  join(root, "src/static.gen.ts"),
  "// @ts-nocheck\n// scripts/static.mjs 生成，不要手改，不进仓库。\n" +
    binary.map((f, i) => `import b${i} from "../public/${f}";`).join("\n") +
    `\n\nexport const STATIC: Record<string, ArrayBuffer | string> = {\n` +
    bundled
      .map((f) => `  "/${f}": ${TEXT.test(f) ? JSON.stringify(readFileSync(join(pub, f), "utf8")) : `b${binary.indexOf(f)}`},`)
      .join("\n") +
    `\n};\n`,
);
console.log(`static → ${bundled.length} bundled, ${files.length - bundled.length} in R2`);
const at = process.argv.indexOf("--upload");
if (at > 0) {
  const { execFileSync } = await import("node:child_process");
  const env = process.argv[at + 1];
  const bucket = { preview: "alpha-sign-preview-files", production: "alpha-sign-files" }[env];
  if (!bucket) throw new Error(`unknown env ${env}`);
  for (const f of files.filter(IN_R2)) {
    execFileSync("npx", ["wrangler", "r2", "object", "put", `${bucket}/static/${f}`, "--file", join(pub, f), "--content-type", "application/octet-stream", "--remote"], { stdio: "inherit" });
  }
}
