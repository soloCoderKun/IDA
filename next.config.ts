import type { NextConfig } from "next";

// IDA_TARGET=cloudflare のときは Cloudflare Workers（OpenNext + D1）向けにビルドする
const target = process.env.IDA_TARGET === "cloudflare" ? "cloudflare" : "node";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  env: { IDA_TARGET: target },
  serverExternalPackages: target === "node" ? ["@anthropic-ai/sdk"] : [],
  webpack(config, { webpack }) {
    if (target === "cloudflare") {
      // Workers には node:sqlite がないので、ローカル用ドライバをスタブに差し替える
      config.plugins.push(new webpack.NormalModuleReplacementPlugin(/db-node\.ts$/, (r: { request: string }) => {
        r.request = r.request.replace(/db-node\.ts$/, "db-node-stub.ts");
      }));
    }
    return config;
  },
};

export default nextConfig;

if (process.env.NODE_ENV === "development" && target === "cloudflare") {
  // `next dev` で Cloudflare のバインディング（D1）をローカルに用意する
  import("@opennextjs/cloudflare").then((m) => m.initOpenNextCloudflareForDev());
}
