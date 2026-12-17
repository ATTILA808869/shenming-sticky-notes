import type { Metadata } from "next";

export const siteUrl = "https://shenming-sticky-notes.vercel.app";
export const siteName = "神明便利貼";
export const defaultDescription = "神明便利貼是台灣味 Q 版神明文創品牌，提供可愛保庇感的便利貼、貼紙與文創設計，讓信仰陪伴日常生活。";
const fallbackImage = "/images/brand-logo.png";

/** Search snippets read best at roughly 70–80 CJK characters; trim on a character, never mid-surrogate. */
export function summarize(text: string | null | undefined, max = 80) {
  const plain = (text ?? "").replace(/\s+/g, " ").trim();
  const chars = Array.from(plain);
  return chars.length > max ? chars.slice(0, max - 1).join("") + "…" : plain;
}

/** Only real addresses can be fetched by link previews; inline data: images are skipped. */
export function shareImage(...candidates: (string | null | undefined)[]) {
  return candidates.find(src => src && (src.startsWith("/") || src.startsWith("https://"))) ?? fallbackImage;
}

type PageMeta = { title: string; description?: string | null; path: string; image?: string | null; card?: string; type?: "website" | "article";
  publishedTime?: Date; modifiedTime?: Date };

/** The generated 1200×630 picture for a post or category; the version makes link previews refetch after an edit. */
export const shareCard = (kind: "post" | "category", slug: string, updated?: Date) =>
  `/og/${kind}/${encodeURIComponent(slug)}${updated ? `?v=${updated.getTime().toString(36)}` : ""}`;

export function pageMetadata({ title, description, path, image, card, type = "website", publishedTime, modifiedTime }: PageMeta): Metadata {
  const summary = summarize(description) || defaultDescription;
  const shareTitle = `${title}｜${siteName}`;
  const picture = card ?? shareImage(image);
  return {
    title, description: summary, alternates: { canonical: path },
    openGraph: { title: shareTitle, description: summary, url: path, siteName, locale: "zh_TW", type,
      images: [card ? { url: card, width: 1200, height: 630, alt: title } : { url: picture, alt: title }],
      ...(publishedTime && { publishedTime: publishedTime.toISOString() }),
      ...(modifiedTime && { modifiedTime: modifiedTime.toISOString() }) },
    twitter: { card: card || picture !== fallbackImage ? "summary_large_image" : "summary", title: shareTitle, description: summary, images: [picture] }
  };
}
