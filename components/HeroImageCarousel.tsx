"use client";

import Link from "next/link";
import { Pause, Play, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import type { CarouselSlide } from "@/lib/home-carousel";
import { brandMedia } from "@/lib/brand-config";
import { BrandLink } from "./BrandContent";
import { BrandVisual } from "./BrandVisual";
import { WelcomeEntrance } from "./WelcomeEntrance";

export function HeroImageCarousel({ slides, title, subtitle, body, fallback }: {
  slides: CarouselSlide[];
  title: string;
  subtitle?: string | null;
  body?: string | null;
  fallback: string;
}) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const count = slides.length;
  const active = Math.max(0, Math.min(current, count - 1));
  const slide = slides[active];
  const href = slide?.href;
  const external = !!href && /^https?:\/\//i.test(href);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPaused(motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (count < 2 || paused || hovered || focused) return;
    const timer = window.setInterval(() => setCurrent(index => (index + 1) % count), 3500);
    return () => window.clearInterval(timer);
  }, [count, paused, hovered, focused]);

  const visual = <BrandVisual src={slide?.src} fallback={[fallback, brandMedia.heroFallback]} alt={slide?.alt ?? title} priority
    sizes="(min-width: 1260px) 600px, (min-width: 640px) 50vw, 100vw" />;
  return <section aria-label="首頁輪播" onPointerEnter={event => { if (event.pointerType === "mouse") setHovered(true); }}
    onPointerLeave={() => setHovered(false)} onFocusCapture={() => setFocused(true)}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
    <div className="brand-hero">
      <div className="brand-hero-copy">
        <div className="brand-hero-kicker"><Sparkles size={15} aria-hidden="true" />{slide?.alt || "台灣原創神明 IP"}</div>
        <h1>{title}</h1>
        {subtitle && <p className="brand-hero-subtitle">{subtitle}</p>}
        {body && <p className="brand-hero-summary">{body}</p>}
        <div className="brand-hero-actions">
          <BrandLink href={href ?? "/categories"}>{href ? "了解更多" : "探索文創商品"}</BrandLink>
          <BrandLink href="/paper-art" variant="secondary">紙藝試搭</BrandLink>
          <WelcomeEntrance />
        </div>
      </div>
      {href && !external && href !== "/paper-art" ? <Link className="brand-hero-media" href={href} aria-label={slide.alt}>{visual}</Link>
        : href ? <a className="brand-hero-media" href={href} aria-label={slide.alt}
          target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>{visual}</a>
        : <div className="brand-hero-media">{visual}</div>}
    </div>
    {count > 1 && <div className="brand-carousel-controls">
      <button type="button" aria-label={paused ? "播放輪播" : "暫停輪播"} onClick={() => setPaused(value => !value)}>
        {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
      </button>
      {slides.map((item, index) => <button type="button" key={item.id}
        aria-label={`切換到第 ${index + 1} 張：${item.alt}`} aria-current={active === index ? "true" : undefined}
        onClick={() => setCurrent(index)}><span className="brand-dot" aria-hidden="true" /></button>)}
    </div>}
  </section>;
}
