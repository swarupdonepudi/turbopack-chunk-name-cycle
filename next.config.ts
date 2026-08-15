import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    turbopackChunking: {
      minChunkSize: 500000,
      maxChunkCountPerGroup: 2,
      maxMergeChunkSize: 5000000,
    },
  },
};

export default nextConfig;
