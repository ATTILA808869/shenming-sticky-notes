import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/paper-art": ["./paper-art-decorator-mobile.html"],
    "/api/paper-art/cards/\\[id\\]": ["./public/images/**/*", "./public/uploads/**/*"],
    "/og/\\[kind\\]/\\[slug\\]": ["./public/images/**/*", "./public/uploads/**/*"]
  },
  async redirects() {
    // Search Console may still hold the old hand-written sitemap; send it to the generated one.
    return [{ source: "/sitemap-static.xml", destination: "/sitemap.xml", permanent: true }];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "placehold.co" }
    ]
  }
};

export default nextConfig;
