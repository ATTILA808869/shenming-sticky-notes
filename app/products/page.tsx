import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { ProductCard } from "@/components/ProductCard";
import { BrandLink, PageIntro } from "@/components/BrandContent";
import { getProducts } from "@/lib/storefront-data";

export const metadata: Metadata = pageMetadata({ title: "全部商品", path: "/products",
  description: "瀏覽神明便利貼全部文創商品，Q 版神明便利貼、貼紙與周邊一次看。" });

export default async function ProductsPage() {
  const products = await getProducts();
  return (
    <main className="container brand-page">
      <PageIntro title="全部商品" parent={{ label: "文創商品", href: "/categories" }} />
      {!products.length && <p className="brand-empty">目前尚無個別商品，可先瀏覽文創分類。</p>}
      <div className="brand-grid lg:grid-cols-4">
        {products.map((product) => <ProductCard key={product.id} product={product} />)}
      </div>
      <div className="mt-4"><BrandLink href="/categories" variant="text">返回文創商品</BrandLink></div>
    </main>
  );
}
