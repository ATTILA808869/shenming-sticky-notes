"use client";

import { useState } from "react";
import { BrandVisual } from "./BrandVisual";

export function ProductGallery({ images, title }: { images: { src: string; alt: string }[]; title: string }) {
  const [selected, setSelected] = useState(0);
  const active = images[selected];
  return <div className="grid gap-3 min-w-0">
    <BrandVisual src={active?.src} alt={active?.alt ?? title} className="brand-detail-art" priority />
    {images.length > 1 && <div className="grid grid-cols-4 gap-2" aria-label="商品圖集">
      {images.map((image, index) => <button key={image.src + index} type="button" aria-pressed={index === selected}
        aria-label={`查看第 ${index + 1} 張商品圖片`} onClick={() => setSelected(index)}
        className={`min-w-0 overflow-hidden rounded-lg border-2 ${index === selected ? "border-temple-red" : "border-transparent"}`}>
        <BrandVisual src={image.src} alt="" className="aspect-square" sizes="130px" />
      </button>)}
    </div>}
  </div>;
}
