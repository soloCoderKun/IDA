import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // node:sqlite is a Node built-in; keep server bundles from touching it.
  serverExternalPackages: ["@anthropic-ai/sdk"],
  poweredByHeader: false,
};

export default nextConfig;
