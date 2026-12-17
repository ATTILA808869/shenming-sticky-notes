import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BrandLink, BrandSectionTitle, EditorialCard, PageIntro } from "@/components/BrandContent";
import { ProductGallery } from "@/components/ProductGallery";
import { brand, brandMedia, collections } from "@/lib/brand-config";
import { splitList } from "@/lib/format";
import { pageMetadata, shareCard } from "@/lib/seo";
import { getCategoryBySlug } from "@/lib/storefront-data";

const parent = { label: "文創商品", href: "/categories" };
const categoryBySlug = cache(getCategoryBySlug);
type Props = { params: Promise<{ slug: string }> };
function collection(slug: string) {
  return slug === "apparel" ? collections[slug] : undefined;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = await categoryBySlug(slug);
  const extra = collection(slug);
  if (!category && !extra) return {};
  const name = category?.name ?? extra?.title ?? "";
  return pageMetadata({ title: name, path: `/categories/${slug}`, card: shareCard("category", slug, category?.updatedAt),
    description: category?.description || category?.content || extra?.description || `神明便利貼「${name}」系列文創商品。` });
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const category = await categoryBySlug(slug);
  const extra = collection(slug);
  if (!category && !extra) notFound();
  const title = category?.name ?? extra!.title;
  const description = category?.description ?? extra?.description;
  const images = category?.imageUrl ? [{ src: category.imageUrl, alt: title }]
    : extra === collections.apparel ? brandMedia.apparel
      : extra?.image ? [{ src: extra.image, alt: title }] : [];
  const purchase = category?.purchaseUrl || (extra === collections.apparel ? brand.apparelOrder : null);
  return <main className="container brand-page">
    <PageIntro title={title} subtitle="神明便利貼原創文創" parent={parent} />
    <section className="brand-detail">
      <ProductGallery images={images} title={title} />
      <div className="brand-detail-copy">
        {description && <h2>{description}</h2>}
        {category?.content && <p className="whitespace-pre-line">{category.content}</p>}
        {extra === collections.apparel && !category?.content && <p>不能做壞事要乖乖，因為「神明有在看」。</p>}
        <div className="flex flex-wrap gap-2">
          {purchase ? <BrandLink href={purchase}>{extra === collections.apparel ? "至 LINE 預購" : "前往購買"}</BrandLink>
            : <BrandLink href="/contact">聯絡詢問</BrandLink>}
          <BrandLink href="/categories" variant="secondary">返回文創商品</BrandLink>
        </div>
      </div>
    </section>
    {!!category?.products.length && <section className="brand-section">
      <BrandSectionTitle title="分類商品" />
      <div className="brand-grid brand-grid-three">{category.products.map(product => <EditorialCard key={product.id}
        href={`/products/${product.slug}`} title={product.name} summary={product.description}
        image={splitList(product.images)[0]} label="查看商品" />)}</div>
    </section>}
  </main>;
}
