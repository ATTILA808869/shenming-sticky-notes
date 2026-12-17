import type { Metadata } from "next";
import { Handshake, MessageCircle, ShoppingBag } from "lucide-react";
import { BrandLink, PageIntro } from "@/components/BrandContent";
import { BrandVisual } from "@/components/BrandVisual";
import { brand, brandMedia } from "@/lib/brand-config";
import { getContactContent } from "@/lib/storefront-data";
import { pageMetadata } from "@/lib/seo";
import { getShopLink } from "@/lib/shop-link";

export const metadata: Metadata = pageMetadata({ title: "聯絡合作", path: "/contact",
  description: "神明便利貼批發經銷、宮廟聯名、客製設計與商品購買洽詢，透過官方 LINE、Email 或蝦皮賣場聯絡我們。" });

export default async function ContactPage() {
  const [contact, shopUrl] = await Promise.all([getContactContent(), getShopLink()]);
  return <main className="container brand-page">
    <PageIntro title={contact?.title || "聯絡與商務合作"} subtitle={contact?.subtitle} />
    <div className="brand-grid brand-grid-three brand-contact-grid">
      <article><Handshake size={23} aria-hidden="true" className="text-temple-red" />
        <h2 className="text-xl font-black">批發與聯名</h2><p>批發經銷、宮廟聯名與客製設計。</p>
        <BrandLink href={brand.line} variant="green">LINE 聯繫</BrandLink>
      </article>
      <article><ShoppingBag size={23} aria-hidden="true" className="text-temple-red" />
        <h2 className="text-xl font-black">商品購買</h2><p>神明便利貼官方賣場。</p>
        <BrandLink href={shopUrl}>蝦皮賣場</BrandLink>
      </article>
      <article><MessageCircle size={23} aria-hidden="true" className="text-temple-red" />
        <h2 className="text-xl font-black">品牌社群</h2><p>最新商品與品牌消息。</p>
        <BrandLink href={brand.instagram} variant="secondary">官方 Instagram</BrandLink>
      </article>
    </div>
    <section className="brand-section brand-detail">
      <div className="brand-detail-copy">
        <h2>客服資訊</h2>
        {contact?.body ? <p className="whitespace-pre-line">{contact.body}</p> : <p>官方 LINE：{brand.lineId}<br />{brand.lineHours}</p>}
        <BrandLink href={"mailto:" + brand.email} variant="text">{brand.email}</BrandLink>
        <div className="grid grid-cols-2 gap-2">
          <a href={brand.line} target="_blank" rel="noopener noreferrer" aria-label="加入官方 LINE">
            <BrandVisual src={brandMedia.lineQr} alt="神明便利貼官方 LINE QR Code" className="aspect-square max-w-40 rounded-lg bg-white" sizes="160px" />
          </a>
          <a href={shopUrl} target="_blank" rel="noopener noreferrer" aria-label="前往蝦皮賣場">
            <BrandVisual src={brandMedia.shopee} alt="神明便利貼蝦皮賣場" className="aspect-square max-w-40 rounded-lg" sizes="160px" />
          </a>
        </div>
      </div>
      {contact?.imageUrl && !contact.imageUrl.includes("placehold.co") && <BrandVisual src={contact.imageUrl} alt="品牌合作" className="brand-detail-art" />}
    </section>
  </main>;
}
