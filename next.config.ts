import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  // Allow custom webpack dev-watching exclusions in Next.js 16 / Turbopack
  turbopack: {},
  webpack: (config) => {
    if (config.watchOptions) {
      config.watchOptions.ignored = [
        ...((Array.isArray(config.watchOptions.ignored)
          ? config.watchOptions.ignored
          : [config.watchOptions.ignored].filter(Boolean)) as string[]),
        '**/public/uploads/**',
      ];
    }
    return config;
  },
};

export default nextConfig;

