import type { Metadata } from "next";
import { BrandLink, PageIntro } from "@/components/BrandContent";
import { BrandVisual } from "@/components/BrandVisual";
import { brand } from "@/lib/brand-config";
import { pageMetadata } from "@/lib/seo";
import { getAboutContent } from "@/lib/storefront-data";

export async function generateMetadata(): Promise<Metadata> {
  const about = await getAboutContent();
  return pageMetadata({ title: "關於品牌", path: "/about", image: about?.imageUrl,
    description: about?.body || "認識神明便利貼：把台灣民間信仰的祝福，變成書桌上每天都用得到的 Q 版神明文創小物。" });
}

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
