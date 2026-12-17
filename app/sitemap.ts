import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

const baseUrl = "https://shenming-sticky-notes.vercel.app";
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const categories = await prisma.category.findMany({ select: { slug: true } }).catch(() => []);
  const paths = new Set([...categories.map(item => `/categories/${item.slug}`), "/categories/apparel", "/paper-art"]);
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
    ...Array.from(paths, path => ({
      url: baseUrl + path, changeFrequency: "monthly" as const, priority: 0.7
    })),
    {
      url: `${baseUrl}/contact`,
      changeFrequency: "monthly",
      priority: 0.8
    }
  ];
}
