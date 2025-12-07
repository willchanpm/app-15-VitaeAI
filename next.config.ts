import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Webpack config for PDF.js worker support
  webpack(config) {
    config.module.rules.push({
      test: /\.worker\.js$/,
      type: "asset/resource",
    });
    return config;
  },
  // Add empty turbopack config to allow webpack config in Next.js 16
  // This tells Next.js we're intentionally using webpack
  turbopack: {},
};

export default nextConfig;
