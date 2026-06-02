import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  turbopack: {},
  webpack: (config) => {
    if (config.watchOptions) {
      config.watchOptions = {
        ...config.watchOptions,
        ignored: ['**/public/uploads/**'],
      };
    }
    return config;
  },
};

export default nextConfig;
