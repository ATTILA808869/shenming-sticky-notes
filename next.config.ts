import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/paper-art": ["./paper-art-decorator-mobile.html"],
    "/api/paper-art/cards/\\[id\\]": ["./public/images/**/*", "./public/uploads/**/*"],
    "/og/\\[kind\\]/\\[slug\\]": ["./public/images/**/*", "./public/uploads/**/*"]
  },
  experimental: {
    // The admin's old-image restore sends one saved field per request; an old field can be a few MB.
    serverActions: { bodySizeLimit: "20mb" }
  },
  async redirects() {
    // Search Console may still hold the old hand-written sitemap; send it to the generated one.
    return [
      { source: "/sitemap-static.xml", destination: "/sitemap.xml", permanent: true },
      // The print demo became the real business-card order page.
      { source: "/print-demo", destination: "/print", permanent: false },
      { source: "/print-demo/:path*", destination: "/print", permanent: false },
      // The old shop cart and checkout were retired; buying happens on Shopee and LINE.
      ...["/cart", "/checkout", "/checkout/:path*"].map(source => ({ source, destination: "/", permanent: false }))
    ];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "placehold.co" }
    ]
  }
};

export default nextConfig;
