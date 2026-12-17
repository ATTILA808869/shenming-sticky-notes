import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { notFound } from "next/navigation";
import { Star } from "lucide-react";
import { cache } from "react";
import { BrandLink, BrandSectionTitle, PageIntro } from "@/components/BrandContent";
import { ProductCard } from "@/components/ProductCard";
import { ProductGallery } from "@/components/ProductGallery";
import { currency, splitList } from "@/lib/format";
import { getProductBySlug, getRelatedProducts } from "@/lib/storefront-data";

const productBySlug = cache(getProductBySlug);
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await productBySlug(slug);
  if (!product) return {};
  return pageMetadata({ title: product.name, path: `/products/${slug}`, image: splitList(product.images)[0],
    description: product.description || `神明便利貼「${product.name}」，${product.category.name}系列文創商品。` });
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await productBySlug(slug);
  if (!product) notFound();
  const images = splitList(product.images).map((src, i) => ({ src, alt: product.name + " · " + (i + 1) }));
  const tags = splitList(product.tags);
  const specs = splitList(product.specs);
  const related = await getRelatedProducts(product.categoryId, product.id);
  return <main className="container brand-page">
    <PageIntro title={product.name} parent={{ label: product.category.name, href: `/categories/${product.category.slug}` }} />
    <section className="brand-detail">
      <ProductGallery images={images} title={product.name} />
      <section className="brand-detail-copy">
        {!!tags.length && <ul className="flex flex-wrap gap-2">{tags.map(tag => <li key={tag} className="rounded-md border border-orange-200 px-2 py-1 text-sm">{tag}</li>)}</ul>}
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="inline-flex items-center gap-1"><Star size={16} aria-hidden="true" />{product.rating.toFixed(1)}</span>
          <span>已售 {product.soldCount.toLocaleString("zh-TW")}</span>
        </div>
        <div className="text-3xl font-black text-temple-red">{currency(product.salePrice ?? product.price)}
          {product.salePrice !== null && <s className="ml-3 text-sm text-neutral-600">{currency(product.price)}</s>}
        </div>
        <p className="whitespace-pre-line">{product.description}</p>
        {!!specs.length && <dl><dt className="font-bold">商品規格</dt><dd>{specs.join("、")}</dd></dl>}
        <div className="flex flex-wrap gap-2">
          <BrandLink href={product.category.purchaseUrl || "/contact"}>{product.category.purchaseUrl ? "前往購買" : "聯絡我們了解更多"}</BrandLink>
          <BrandLink href="/categories" variant="secondary">返回商品類別</BrandLink>
        </div>
      </section>
    </section>
    {!!related.length && <section className="brand-section">
      <BrandSectionTitle title="同分類推薦" />
      <div className="brand-grid lg:grid-cols-4">{related.map(item => <ProductCard key={item.id} product={item} />)}</div>
    </section>}
  </main>;
}
