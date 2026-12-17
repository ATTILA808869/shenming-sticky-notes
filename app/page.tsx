import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Layers3, MessageCircle, Shirt, Sparkles, SquareStack } from "lucide-react";
import { BrandLink, BrandSectionTitle, EditorialCard } from "@/components/BrandContent";
import { BrandVisual } from "@/components/BrandVisual";
import { HeroImageCarousel } from "@/components/HeroImageCarousel";
import { brand, brandMedia, quickLinks } from "@/lib/brand-config";
import { getCarouselEntries } from "@/lib/home-carousel-data";
import { siteUrl } from "@/lib/seo";
import { getCategories, getHomeContent, getPosts } from "@/lib/storefront-data";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { title: "神明便利貼｜Q 版神明文創便利貼與貼紙", description: "台灣味 Q 版神明文創品牌，讓信仰陪伴你的生活。",
    url: "/", siteName: "神明便利貼", locale: "zh_TW", type: "website",
    images: [{ url: "/images/brand-logo.png", width: 512, height: 512, alt: "神明便利貼品牌 Logo" }] }
};

const icons = { crystal: Sparkles, cards: SquareStack, spring: Badge, apparel: Shirt, stickers: MessageCircle };
const features = [
  { title: "我的紙藝設計室", description: "選擇胚體、搭配裝飾，先試搭再製作。", href: "/paper-art", action: "開始試搭", image: brandMedia.paperArt, imageAlt: "迷你寶箱紙藝配件", tone: "paper" },
  { title: "眾神群聊", description: "把 Q 版神明帶進聊天日常。", href: brand.stickers, action: "下載貼圖", image: brandMedia.stickerCover, tone: "stickers" },
  { title: "神明有在看", description: "把台灣信仰穿出自己的風格。", href: "/categories/apparel", action: "探索服飾", image: brandMedia.apparel[0].src, tone: "apparel" }
] as const;

export default async function HomePage() {
  const [home, slides, categories, posts] = await Promise.all([
    getHomeContent(), getCarouselEntries().catch(() => []), getCategories(), getPosts(2)
  ]);
  const spring = categories.find(item => item.id === "site-spring-002") ?? categories.find(item => item.slug === "spring");
  const featured = [
    categories.find(item => item.slug === "study-work"),
    categories.find(item => item.slug === "fortune"),
    spring
  ].filter(item => item !== undefined);
  const structuredData = {
    "@context": "https://schema.org", "@type": "Organization", name: brand.name,
    url: siteUrl, logo: siteUrl + brand.logo,
    description: "台灣味 Q 版神明文創品牌，提供便利貼、貼紙與文創設計。", sameAs: [brand.instagram]
  };
  return <main className="container brand-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
    <HeroImageCarousel slides={slides} title={home?.title || brand.name} subtitle={home?.subtitle || "讓信仰圍繞在你的生活。"}
      body={home?.body} fallback={home?.imageUrl && !home.imageUrl.includes("placehold.co") ? home.imageUrl : brandMedia.heroFallback} />
    <nav className="brand-shortcuts" aria-label="商品快捷入口">
      {quickLinks(spring).map(item => {
        const Icon = icons[item.icon];
        const art = item.image ? <BrandVisual src={item.image} alt="" /> : <Icon aria-hidden="true" strokeWidth={1.7} />;
        return item.href.startsWith("https://")
          ? <a className="brand-shortcut" key={item.href} href={item.href} target="_blank" rel="noopener noreferrer">{art}<span>{item.title}</span></a>
          : <Link className="brand-shortcut" key={item.href} href={item.href}>{art}<span>{item.title}</span></Link>;
      })}
    </nav>
    <section className="brand-section">
      <BrandSectionTitle title="探索神明便利貼" subtitle="把信仰、文創與紙藝融入生活。" />
      <div className="brand-feature-grid">{features.map(feature => <article className={`brand-feature brand-feature-${feature.tone}`} key={feature.tone}>
        <div><h3>{feature.title}</h3><p className="mt-1">{feature.description}</p></div>
        {feature.image ? <BrandVisual src={feature.image} alt={"imageAlt" in feature ? feature.imageAlt : feature.title} sizes="(min-width: 1000px) 350px, 45vw" />
          : <div className="brand-feature-icon"><Layers3 size={54} strokeWidth={1.45} aria-hidden="true" /></div>}
        <BrandLink href={feature.href} variant={feature.tone === "paper" ? "green" : "primary"}>{feature.action}</BrandLink>
      </article>)}</div>
    </section>
    <section className="brand-section">
      <BrandSectionTitle title="文創商品" subtitle="從紙藝配件到日常周邊。" href="/categories" />
      <div className="brand-grid brand-grid-three">{featured.map(item => <EditorialCard key={item.slug}
          href={`/categories/${item.slug}`} title={item.name} summary={item.description} image={item.imageUrl} label="查看商品" />)}</div>
    </section>
    <section className="brand-section">
      <BrandSectionTitle title="神明布告欄" subtitle="神明小知識與品牌消息。" href="/blog" />
      {posts.length ? <div className="brand-grid">{posts.map(post => <EditorialCard key={post.id}
        href={`/blog/${post.slug}`} title={post.title} summary={post.excerpt} image={post.coverUrl} label="閱讀文章" date={post.createdAt} />)}</div>
        : <p className="brand-empty">目前尚無文章布告。</p>}
    </section>
    <section className="brand-section brand-story">
      <BrandSectionTitle title="讓信仰圍繞在你的生活。" subtitle="從台灣民間信仰出發，讓祝福更貼近日常。" />
      <div className="flex flex-wrap gap-3">
        <BrandLink href="/about" variant="secondary">認識神明便利貼</BrandLink>
        <BrandLink href={brand.instagram} variant="text">官方 Instagram</BrandLink>
      </div>
    </section>
  </main>;
}
