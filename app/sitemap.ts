import type { MetadataRoute } from "next";

const baseUrl = "https://shenming-sticky-notes.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: baseUrl,
      changeFrequency: "weekly",
      priority: 1
    },
    {
      url: `${baseUrl}/about`,
      changeFrequency: "monthly",
      priority: 0.8
    },
    {
      url: `${baseUrl}/blog`,
      changeFrequency: "weekly",
      priority: 0.7
    },
    {
      url: `${baseUrl}/categories`,
      changeFrequency: "weekly",
      priority: 0.8
    },
    ...["/categories/spring", "/categories/apparel", "/paper-art"].map(path => ({
      url: baseUrl + path, changeFrequency: "monthly" as const, priority: 0.7
    })),
    {
      url: `${baseUrl}/contact`,
      changeFrequency: "monthly",
      priority: 0.8
    }
  ];
}
