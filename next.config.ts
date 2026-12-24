import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  distDir: process.env.NAME_ERA_DIST_DIR ?? ".next",
  outputFileTracingIncludes: {
    "/*": ["./data/releases/manifest.json", "./data/releases/approved/**/*"],
  },
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
};

export default nextConfig;
