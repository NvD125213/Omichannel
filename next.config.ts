import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",

  // Cho phép truy cập Next.js dev resources (HMR/webpack) qua domain nginx
  allowedDevOrigins: [
    "devomnichannelcgv.telesip.vn",
    "localhost:3000",
    "127.0.0.1:3000",
  ],

  experimental: {
    turbopackFileSystemCacheForDev: false,
  },

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
      {
        protocol: "https",
        hostname: "github.com",
      },
    ],
  },
};

export default nextConfig;
