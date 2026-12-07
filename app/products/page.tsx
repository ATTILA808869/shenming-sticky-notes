import type { Metadata } from "next";
import { ProductCard } from "@/components/ProductCard";
import { BrandLink, PageIntro } from "@/components/BrandContent";
import { getProducts } from "@/lib/storefront-data";

export const metadata: Metadata = { title: "全部商品", alternates: { canonical: "/products" } };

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
