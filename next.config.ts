import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '9mb',
    },
  },
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;