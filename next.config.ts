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
      // The old shop cart and checkout were retired; buying happens on Shopee and LINE.
      ...["/cart", "/checkout", "/checkout/:path*"].map(source => ({ source, destination: "/", permanent: false }))
    ];
  },
  async rewrites() {
    // 溱鋐自動印刷展示版：整套系統在瀏覽器裡執行的單一靜態檔，不需要另外的伺服器。
    return [{ source: "/print-demo", destination: "/print-demo/index.html" }];
  },
  async headers() {
    // 展示版用的是虛構資料，不讓搜尋引擎收錄。
    return [{ source: "/print-demo/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "placehold.co" }
    ]
  }
};

export default nextConfig;
