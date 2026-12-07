import type { Metadata } from "next";
import { BrandLink, PageIntro } from "@/components/BrandContent";
import { BrandVisual } from "@/components/BrandVisual";
import { brand } from "@/lib/brand-config";
import { getAboutContent } from "@/lib/storefront-data";

export const metadata: Metadata = { title: "關於品牌", alternates: { canonical: "/about" } };

export default async function AboutPage() {
  const about = await getAboutContent();
  const title = about?.title || "關於神明便利貼";
  return <main className="container brand-page">
    <PageIntro title={title} subtitle={about?.subtitle} />
    <section className="brand-detail">
      <BrandVisual src={about?.imageUrl} fallback={brand.logo} alt={title} className="brand-detail-art" priority />
      <div className="brand-detail-copy">
        <h2>讓信仰圍繞在你的生活。</h2>
        {about?.body && <p className="whitespace-pre-line">{about.body}</p>}
        <div className="flex flex-wrap gap-2">
          <BrandLink href={brand.instagram}>神明便利貼 Instagram</BrandLink>
          <BrandLink href={brand.designInstagram} variant="secondary">溱鋐設計 Instagram</BrandLink>
        </div>
      </div>
    </section>
  </main>;
}
