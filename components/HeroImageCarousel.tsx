"use client";

import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import type { CarouselSlide } from "@/lib/home-carousel";

export function HeroImageCarousel({ slides }: { slides: CarouselSlide[] }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const count = slides.length;
  const active = Math.min(current, count - 1);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true);
  }, []);

  useEffect(() => {
    if (count < 2 || paused || hovered || focused) return;
    const timer = window.setInterval(() => {
      setCurrent((index) => (index + 1) % count);
    }, 3500);

    return () => window.clearInterval(timer);
  }, [count, paused, hovered, focused]);

  if (!count) return null;

  return (
    <section aria-label="首頁輪播" className="relative mx-auto aspect-square w-full max-w-[560px] overflow-hidden rounded-lg border border-orange-100 bg-white shadow-soft lg:max-w-none"
      onPointerEnter={event => { if (event.pointerType === "mouse") setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      {slides.map((slide, index) => {
        const shown = index === active;
        if (!shown && index !== (active + 1) % count && index !== (active + count - 1) % count) return null;
        const image = slide.src.startsWith("/api/home-carousel/") ? (
          // Uploaded images are already resized and served as WebP.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={slide.src} alt={slide.alt} fetchPriority={index === 0 ? "high" : undefined}
            className="absolute inset-0 h-full w-full object-cover" />
        ) : <Image src={slide.src} alt={slide.alt} fill priority={index === 0}
          sizes="(min-width: 1024px) 45vw, 90vw" className="object-cover" />;
        const style = `absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${shown ? "z-10 opacity-100" : "pointer-events-none opacity-0"}`;
        const external = slide.href && !slide.href.startsWith("/");
        return slide.href ? (
          <a key={slide.id} href={slide.href} aria-hidden={!shown} tabIndex={shown ? 0 : -1}
            target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}
            className={`${style} focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-temple-red`}>
            {image}
          </a>
        ) : <div key={slide.id} aria-hidden={!shown} className={style}>{image}</div>;
      })}
      {count > 1 && <div className="absolute bottom-4 left-1/2 z-20 flex w-max max-w-[calc(100%-1rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-0.5 rounded-full bg-white/90 px-2 py-1 shadow-sm backdrop-blur sm:gap-1">
        <button type="button" title={paused ? "播放輪播" : "暫停輪播"} aria-label={paused ? "播放輪播" : "暫停輪播"}
          onClick={() => setPaused(value => !value)} className="grid h-8 w-8 place-items-center rounded-full text-temple-ink hover:bg-orange-100">
          {paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
        </button>
        {slides.map((slide, index) => (
          <button
            key={slide.id}
            type="button"
            aria-label={`切換到第 ${index + 1} 張：${slide.alt}`}
            aria-current={index === active ? "true" : undefined}
            onClick={() => setCurrent(index)}
            className="grid h-8 w-4 place-items-center rounded-full hover:bg-orange-100 sm:w-6"
          ><span className={`h-2.5 w-2.5 rounded-full ${index === active ? "bg-temple-red" : "bg-orange-200"}`} /></button>
        ))}
      </div>}
    </section>
  );
}
