import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/paper-art": ["./paper-art-decorator-mobile.html"],
    "/api/paper-art/cards/\\[id\\]": ["./public/images/**/*", "./public/uploads/**/*"],
    "/games/nezha": ["./lib/nezha/assets/*"],
    "/games/nezha/**": ["./lib/nezha/assets/*"]
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "placehold.co" }
    ]
  }
};

export default nextConfig;
