import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  cacheComponents: true,
  images: {
    // Album covers of songs found on Deezer (NFR-2).
    remotePatterns: [
      new URL("https://cdn-images.dzcdn.net/images/**"),
      new URL("https://e-cdns-images.dzcdn.net/images/**"),
    ],
  },
  partialPrefetching: true,
  reactCompiler: true,
  typedRoutes: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
