import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { siteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

type Entry = MetadataRoute.Sitemap[number];
const page = (path: string, changeFrequency: Entry["changeFrequency"], priority: number, lastModified?: Date): Entry =>
  ({ url: siteUrl + path, changeFrequency, priority, ...(lastModified && { lastModified }) });

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, posts, products] = await Promise.all([
    prisma.category.findMany({ select: { slug: true, updatedAt: true } }).catch(() => []),
    prisma.post.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } }).catch(() => []),
    prisma.product.findMany({ select: { slug: true, updatedAt: true } }).catch(() => [])
  ]);
  const categoryPages = new Map<string, Date | undefined>([["apparel", undefined]]);
  categories.forEach(item => categoryPages.set(item.slug, item.updatedAt));
  return [
    page("", "weekly", 1),
    page("/categories", "weekly", 0.9),
    ...Array.from(categoryPages, ([slug, updated]) => page(`/categories/${encodeURIComponent(slug)}`, "weekly", 0.8, updated)),
    ...products.map(item => page(`/products/${encodeURIComponent(item.slug)}`, "monthly", 0.7, item.updatedAt)),
    page("/paper-art", "monthly", 0.8),
    page("/blog", "weekly", 0.7),
    ...posts.map(item => page(`/blog/${encodeURIComponent(item.slug)}`, "monthly", 0.6, item.updatedAt)),
    page("/about", "monthly", 0.6),
    page("/contact", "monthly", 0.6)
  ];
}
