import type { NextConfig } from "next";
import { PLAYER_ROUTE_ALIASES_V1 } from "./lib/routes/player-urls-v1.ts";

const isDevelopment = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Show clean French URLs while preserving the tested internal page tree.
  async redirects() {
    return PLAYER_ROUTE_ALIASES_V1.map(([legacy, canonical]) => ({
      source: legacy + "/:path*",
      destination: canonical + "/:path*",
      permanent: true,
    }));
  },
  async rewrites() {
    return PLAYER_ROUTE_ALIASES_V1.map(([legacy, canonical]) => ({
      source: canonical + "/:path*",
      destination: legacy + "/:path*",
    }));
  },
  ...(isDevelopment
    ? {
        experimental: {
          serverActions: {
            allowedOrigins: ["localhost:3000"],
          },
        },
      }
    : {}),
};

export default nextConfig;
