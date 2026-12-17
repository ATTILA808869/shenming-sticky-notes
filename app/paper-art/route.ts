import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { paperArtFooter, paperArtHeader } from "@/lib/paper-art-shell";
import { siteUrl } from "@/lib/seo";
import { getShopLink } from "@/lib/shop-link";

const description = "神明便利貼紙藝 3D 試搭：選擇金紙紙藝胚體、搭配神明卡與裝飾，在手機上先看成品再製作。";
const share = { title: "我的紙藝設計室｜神明便利貼", image: `${siteUrl}/paper-art-assets/mini-treasure-chest.webp` };
const paperArtMeta = `<link rel="canonical" href="${siteUrl}/paper-art"><meta name="description" content="${description}">
      <meta property="og:type" content="website"><meta property="og:site_name" content="神明便利貼"><meta property="og:locale" content="zh_TW">
      <meta property="og:url" content="${siteUrl}/paper-art"><meta property="og:title" content="${share.title}">
      <meta property="og:description" content="${description}"><meta property="og:image" content="${share.image}">
      <meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${share.title}">
      <meta name="twitter:description" content="${description}"><meta name="twitter:image" content="${share.image}">`;

export async function GET() {
  const [html, shopUrl] = await Promise.all([
    readFile(join(process.cwd(), "paper-art-decorator-mobile.html"), "utf8"), getShopLink()
  ]);
  const page = html
    .replace('</style><a href="/" id="home" hidden>返回神明便利貼</a><h1>紙藝 3D 裝飾試搭</h1>',
      `</style><link rel="stylesheet" href="/brand.css"><link rel="stylesheet" href="/paper-art-layout.css">
      ${paperArtMeta}</head><body class="paper-studio">${paperArtHeader(shopUrl)}
      <main class="brand-shell studio-main" id="paper-main" tabindex="-1"><nav class="studio-crumb" aria-label="頁面路徑"><a href="/" id="home">首頁</a><span aria-hidden="true">/</span><span aria-current="page">紙藝試搭</span></nav>
      <div class="studio-intro"><h1>我的紙藝設計室</h1><p>紙藝 3D 裝飾試搭</p></div><div class="paper-workbench">`)
    .replace("</html>", `</div></main>${paperArtFooter(shopUrl)}<script defer src="/site-traffic.js"></script></body></html>`);
  return new Response(page, { headers: {
    "Content-Type": "text/html; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'"
  } });
}
