export const brand = {
  name: "神明便利貼",
  latinName: "Shenming Sticky Notes",
  strapline: "台灣原創神明 IP · 文創好物 · 紙藝設計",
  logo: "/images/brand-logo.png",
  instagram: "https://www.instagram.com/shenming_note/",
  designInstagram: "https://www.instagram.com/chen.chen.star/",
  line: "https://lin.ee/uUvBHxK",
  lineId: "@509nbhbb",
  lineHours: "週一至週五 10:00–18:00",
  email: "amy191933@gmail.com",
  shopee: "https://tw.shp.ee/fy2WKTyh",
  stickers: "https://store.line.me/stickershop/author/2905643/zh-Hant",
  apparelOrder: "https://lin.ee/Po1DyM0",
  copyright: "© 2025 神明便利貼 溱鋐設計 華茜商行 版權所有｜網站內容、圖片與文案未經授權請勿轉載、使用或仿製"
};

export const brandMedia = {
  heroFallback: "/images/line-sticker-zhongshen-chat.png",
  stickerCover: "/images/line-sticker-zhongshen-cover.png",
  paperArt: "/paper-art-assets/mini-treasure-chest.webp",
  shopee: "/images/shopee-store.webp",
  lineQr: "/images/official-line-qrcode.png",
  apparel: [
    { src: "/images/shenming-watching-tee-01.jpg", alt: "神明有在看文創 T-SHIRT 黑色款式一" },
    { src: "/images/shenming-watching-tee-02.jpg", alt: "神明有在看文創 T-SHIRT 黑色款式二" },
    { src: "/images/shenming-watching-tee-03.jpg", alt: "神明有在看文創 T-SHIRT 關公款" },
    { src: "/images/shenming-watching-tee-04.jpg", alt: "神明有在看文創 T-SHIRT 灰色款" }
  ]
};

export const brandNavigation = [
  { href: "/", label: "首頁", short: "首頁", icon: "home" },
  { href: "/categories", label: "文創商品", short: "商品", icon: "shop" },
  { href: "/paper-art", label: "紙藝試搭", short: "紙藝試搭", icon: "paper" },
  { href: "/print", label: "名片印刷", short: "名片", icon: "print" },
  { href: "/blog", label: "神明布告欄", short: "布告欄", icon: "news" },
  { href: "/about", label: "關於品牌", short: "品牌", icon: "about" },
  { href: "/contact", label: "聯絡合作", short: "聯絡", icon: "contact" },
  { href: brand.shopee, label: "蝦皮賣場", short: "蝦皮", icon: "external" }
] as const;

export const quickLinks = (spring?: { name: string; slug: string }) => [
  { href: "/categories/study-work", title: "水晶貼", icon: "crystal", image: null },
  { href: "/categories/fortune", title: "神明 Q 版卡", icon: "cards", image: null },
  ...(spring ? [{ href: `/categories/${spring.slug}`, title: spring.name, icon: "spring" as const, image: null }] : []),
  { href: "/categories/apparel", title: "文創服飾", icon: "apparel", image: null },
  { href: brand.stickers, title: "LINE 貼圖", icon: "stickers", image: null }
] as const satisfies readonly { href: string; title: string; icon: string; image: string | null }[];

export const collections = {
  apparel: { slug: "apparel", title: "文創服飾", description: "神明有在看文創 T-SHIRT", image: brandMedia.apparel[0].src }
};
