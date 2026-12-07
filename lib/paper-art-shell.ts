import { brand, brandNavigation } from "./brand-config";

const icons = {
  home: '<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-6h6v6"/>',
  shop: '<path d="M5 8h14l1 13H4z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/>',
  paper: '<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  news: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h8M8 15h5"/>',
  external: '<path d="M6 18 18 6M8 6h10v10"/>'
};

function attribute(value: string) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function link(item: typeof brandNavigation[number], shopUrl: string, compact = false) {
  const svg = compact && item.icon in icons
    ? `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[item.icon as keyof typeof icons]}</svg>` : "";
  return `<a href="${item.icon === "external" ? attribute(shopUrl) : item.href}" class="brand-nav-link${item.icon === "external" && !compact ? " brand-shop-link" : ""}"${item.icon === "external"
    ? ' target="_blank" rel="noopener noreferrer"' : item.icon === "paper" ? ' aria-current="page"' : ""}>${svg}${compact ? item.short : item.label}</a>`;
}
export function paperArtHeader(shopUrl: string) {
  const nav = brandNavigation.map(item => link(item, shopUrl)).join("");
  return `<a class="brand-skip" href="#paper-main">跳至紙藝試搭</a><header class="brand-header">
  <p class="brand-strip">${brand.strapline}</p><div class="brand-shell brand-header-inner">
    <a href="/" class="brand-wordmark"><img src="${brand.logo}" alt="" width="46" height="46"><span><strong>${brand.name}</strong><small>${brand.latinName}</small></span></a>
    <nav class="brand-desktop-nav" aria-label="主要導覽">${nav}</nav>
    <details class="studio-menu"><summary class="brand-menu-button" aria-label="手機選單"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg></summary><nav class="brand-mobile-menu" aria-label="手機選單"><div class="brand-shell">${nav}</div></nav></details>
  </div>
</header><nav aria-label="底部導覽" class="brand-bottom-nav">${brandNavigation.filter(item => item.icon in icons).map(item => link(item, shopUrl, true)).join("")}</nav>`;
}

export const paperArtFooter = (shopUrl: string) => `<footer class="brand-footer"><div class="brand-shell brand-footer-grid">
  <div><a class="brand-wordmark" href="/"><strong>${brand.name}</strong></a><p>${brand.strapline}</p></div>
  <div><h2>快速導覽</h2><nav class="brand-footer-links" aria-label="頁尾導覽"><a href="/categories">文創商品</a><a href="/blog">神明布告欄</a><a href="/about">關於品牌</a><a href="/contact">聯絡合作</a></nav></div>
  <div><h2>社群與合作</h2><div class="brand-footer-links"><a href="${brand.instagram}" target="_blank" rel="noopener noreferrer">Instagram</a><a href="${brand.line}" target="_blank" rel="noopener noreferrer">官方 LINE</a><a href="${attribute(shopUrl)}" target="_blank" rel="noopener noreferrer">蝦皮賣場</a></div><p><a href="mailto:${brand.email}">${brand.email}</a></p></div>
</div><div class="brand-footer-copy"><div class="brand-shell">${brand.copyright}</div></div></footer>`;
