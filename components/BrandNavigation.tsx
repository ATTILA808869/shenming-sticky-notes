"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, House, Layers3, Menu, Newspaper, ShoppingBag, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { brand, brandNavigation } from "@/lib/brand-config";

const icons = { home: House, shop: ShoppingBag, paper: Layers3, news: Newspaper, external: ArrowUpRight };
type NavItem = typeof brandNavigation[number];

export function BrandNavigation({ shopUrl }: { shopUrl: string }) {
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const open = openOn === pathname;
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setOpenOn(null); toggle.current?.focus(); }
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);
  const current = (item: NavItem) => item.href === "/" ? pathname === "/" :
    pathname === item.href || pathname.startsWith(item.href + "/") || (item.href === "/categories" && (pathname === "/products" || pathname.startsWith("/products/")));
  const mobileIcons = ["home", "shop", "paper", "news", "external"] as const;
  function navLink(item: NavItem, compact = false) {
    const active = current(item);
    const Icon = compact && item.icon in icons ? icons[item.icon as keyof typeof icons] : null;
    const label = <>{Icon && <Icon size={19} aria-hidden="true" />}{compact ? item.short : item.label}</>;
    const props = { className: `brand-nav-link${item.icon === "external" && !compact ? " brand-shop-link" : ""}`, onClick: () => setOpenOn(null) };
    if (item.icon === "external") return <a key={item.href} {...props} href={shopUrl} target="_blank" rel="noopener noreferrer">
      {label}{!compact && <ArrowUpRight size={15} aria-hidden="true" />}
    </a>;
    if (item.icon === "paper") return <a key={item.href} {...props} href={item.href} aria-current={active ? "page" : undefined}>{label}</a>;
    return <Link key={item.href} {...props} href={item.href} aria-current={active ? "page" : undefined}>{label}</Link>;
  }
  return <>
    <a className="brand-skip" href="#site-content">跳至主要內容</a>
    <header className="brand-header">
      <p className="brand-strip">{brand.strapline}</p>
      <div className="container brand-header-inner">
        <Link href="/" className="brand-wordmark" onClick={() => setOpenOn(null)}>
          <Image src={brand.logo} alt="" width={46} height={46} priority />
          <span><strong>{brand.name}</strong><small>{brand.latinName}</small></span>
        </Link>
        <nav className="brand-desktop-nav" aria-label="主要導覽">{brandNavigation.map(item => navLink(item))}</nav>
        <button ref={toggle} type="button" className="brand-menu-button" aria-label={open ? "關閉選單" : "開啟選單"}
          aria-expanded={open} aria-controls="brand-mobile-menu" onClick={() => setOpenOn(open ? null : pathname)}>
          {open ? <X size={23} aria-hidden="true" /> : <Menu size={23} aria-hidden="true" />}
        </button>
      </div>
      <nav id="brand-mobile-menu" aria-label="手機選單" className="brand-mobile-menu" hidden={!open}>
        <div className="container">{brandNavigation.map(item => navLink(item))}</div>
      </nav>
    </header>
    {!pathname.startsWith("/admin") && <nav aria-label="底部導覽" className="brand-bottom-nav">{mobileIcons.map(icon => navLink(brandNavigation.find(item => item.icon === icon)!, true))}</nav>}
  </>;
}
