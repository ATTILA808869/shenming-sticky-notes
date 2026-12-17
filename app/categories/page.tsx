import type { Metadata } from "next";
import { BrandLink, EditorialCard, PageIntro } from "@/components/BrandContent";
import { collections } from "@/lib/brand-config";
import { pageMetadata } from "@/lib/seo";
import { getCategories } from "@/lib/storefront-data";

export const metadata: Metadata = pageMetadata({ title: "文創商品", path: "/categories",
  description: "神明便利貼原創文創商品：水晶貼、神明 Q 版卡、文創服飾與紙藝配件，把保庇帶進日常。" });
const preferredOrder = ["study-work", "fortune", "apparel", "spring"];

export default async function CategoriesPage() {
  const categories = await getCategories();
  const items = new Map<string, { slug: string; title: string; description: string | null; image: string | null }>(
    Object.values(collections).map(page => [page.slug, page])
  );
  categories.forEach(item => items.set(item.slug, { slug: item.slug, title: item.name, description: item.description, image: item.imageUrl }));
  const ordered = [...preferredOrder, ...Array.from(items.keys()).filter(slug => !preferredOrder.includes(slug))]
    .flatMap(slug => items.get(slug) ?? []);
  return <main className="container brand-page">
    <PageIntro title="文創商品" subtitle="神明便利貼的原創紙藝配件與文創周邊。" />
    <div className="brand-grid">{ordered.map(item => <EditorialCard key={item.slug} href={`/categories/${item.slug}`}
      title={item.title} summary={item.description} image={item.image} label="查看商品" />)}</div>
    <div className="mt-5"><BrandLink href="/products" variant="text">瀏覽全部商品</BrandLink></div>
  </main>;
}
