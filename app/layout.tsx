import type { Metadata } from "next";
import Link from "next/link";
import { BrandNavigation } from "@/components/BrandNavigation";
import { SiteTrafficTracker } from "@/components/SiteTrafficTracker";
import { brand, brandNavigation } from "@/lib/brand-config";
import { getShopLink } from "@/lib/shop-link";
import { welcomeFirstPaint } from "@/lib/welcome-entry";
import "../public/brand.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://shenming-sticky-notes.vercel.app"),
  title: {
    default: "神明便利貼｜Q 版神明文創便利貼與貼紙",
    template: "%s｜神明便利貼"
  },
  description: "神明便利貼是台灣味 Q 版神明文創品牌，提供可愛保庇感的便利貼、貼紙與文創設計，讓信仰陪伴日常生活。",
  keywords: ["神明便利貼", "Q版神明", "神明貼紙", "文創便利貼", "台灣文創", "民間信仰文創"],
  alternates: {
    canonical: "/"
  },
  openGraph: {
    title: "神明便利貼｜Q 版神明文創便利貼與貼紙",
    description: "台灣味 Q 版神明文創品牌，讓信仰陪伴你的生活。",
    url: "https://shenming-sticky-notes.vercel.app",
    siteName: "神明便利貼",
    locale: "zh_TW",
    type: "website",
    images: [
      {
        url: "/images/brand-logo.png",
        width: 512,
        height: 512,
        alt: "神明便利貼品牌 Logo"
      }
    ]
  },
  twitter: {
    card: "summary",
    title: "神明便利貼｜Q 版神明文創便利貼與貼紙",
    description: "台灣味 Q 版神明文創品牌，讓信仰陪伴你的生活。",
    images: ["/images/brand-logo.png"]
  },
  icons: {
    icon: "/icon.png",
    shortcut: "/icon.png",
    apple: "/icon.png"
  }
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const shopUrl = await getShopLink();
  return (
    <html lang="zh-Hant" suppressHydrationWarning>
      <head>
        <style>{`html[data-welcome-first],html[data-welcome-first] body{background:#193f3d}html[data-welcome-first] body{visibility:hidden}html[data-welcome-first] dialog[data-welcome-gate]{display:block;visibility:visible}`}</style>
        <script dangerouslySetInnerHTML={{ __html: welcomeFirstPaint }} />
      </head>
      <body className="min-h-screen antialiased">
        <BrandNavigation shopUrl={shopUrl} />
        <div id="site-content" tabIndex={-1}>{children}</div>
        <footer className="brand-footer">
          <div className="container brand-footer-grid">
            <div>
              <Link className="brand-wordmark" href="/"><strong>{brand.name}</strong></Link>
              <p>把台灣民間信仰的祝福，變成書桌上每天都用得到的小小文創。</p>
            </div>
            <div>
              <h2>快速導覽</h2>
              <nav className="brand-footer-links" aria-label="頁尾導覽">
                {brandNavigation.filter(item => item.href !== "/" && item.icon !== "external").map(item =>
                  item.icon === "paper" ? <a href={item.href} key={item.href}>{item.label}</a> :
                    <Link href={item.href} key={item.href}>{item.label}</Link>)}
              </nav>
            </div>
            <div>
              <h2>社群與合作</h2>
              <div className="brand-footer-links">
                <a href={brand.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>
                <a href={brand.line} target="_blank" rel="noopener noreferrer">官方 LINE {brand.lineId}</a>
                <a href={shopUrl} target="_blank" rel="noopener noreferrer">蝦皮賣場</a>
              </div>
              <p>客服時間：{brand.lineHours}</p>
              <p><a href={"mailto:" + brand.email}>{brand.email}</a></p>
            </div>
          </div>
          <div className="brand-footer-copy"><div className="container">{brand.copyright}</div></div>
        </footer>
        <SiteTrafficTracker />
      </body>
    </html>
  );
}
