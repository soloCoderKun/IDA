import { fileURLToPath } from "node:url";
import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));
// 页面脚本按网址引用；测试时指到源文件，pdf.js 换成替身。
const resolve = {
  alias: [
    { find: "/vendor/pdfjs/pdf.min.mjs", replacement: at("./test/dom/fake-pdfjs.mjs") },
    { find: /^\/(shared|sign|console)\//, replacement: at("./public/") + "$1/" },
  ],
};

export default defineConfig({
  publicDir: false,
  resolve,
  test: {
    coverage: {
      provider: "istanbul",
      include: ["src/**/*.ts", "public/sign/*.js", "public/console/*.js", "public/shared/*.js"],
      reporter: ["text"],
      // 低于这个数就让 CI 失败；只升不降。
      thresholds: { statements: 90, lines: 90, functions: 85, branches: 78 },
    },
    projects: [
      {
        publicDir: false,
        plugins: [
          cloudflareTest({
            wrangler: { configPath: "./wrangler.jsonc" },
            miniflare: {
              bindings: {
                ENVIRONMENT: "test",
                PUBLIC_ORIGIN: "https://sign.test",
                MAIL_MODE: "local",
                CONSOLE_ENABLED: "false",
                MASTER_KEY: "test-only-master-key-0123456789abcdef",
                ADMIN_TOKEN: "test-only-admin-token-0123456789abcdef",
              },
            },
          }),
        ],
        test: { name: "worker", include: ["test/*.test.ts"] },
      },
      {
        publicDir: false,
        resolve,
        test: { name: "pages", environment: "happy-dom", include: ["test/dom/*.test.ts"] },
      },
    ],
  },
});
