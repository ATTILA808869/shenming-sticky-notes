"use client";

import { useState } from "react";
import { maxPaperArtCardWidthCm, minPaperArtCardWidthCm } from "@/lib/paper-art-card";
import { cardImageBackground } from "./card-upload";

type Dimensions = { width: number; height: number };
const formatCm = (value: number) => Math.round(value * 100) / 100;

export function CardSizeField({ image, savedWidthCm }: { image?: string; savedWidthCm?: number }) {
  const [widthText, setWidthText] = useState(savedWidthCm?.toString() ?? "");
  const [loaded, setLoaded] = useState<{ image: string; pixels: Dimensions }>();
  const pixels = loaded && loaded.image === image ? loaded.pixels : undefined;
  const ratio = pixels ? pixels.height / pixels.width : 0;
  const automaticWidth = ratio ? Math.min(9, 14 / ratio) : 0;
  const width = widthText === "" ? automaticWidth : Number(widthText);
  const height = width * ratio;
  const valid = widthText === "" || (width >= minPaperArtCardWidthCm && width <= maxPaperArtCardWidthCm);
  // Keep the ruler fixed for ordinary sizes. Zoom out only to fit very tall cards.
  const pixelsPerCm = Math.min(6, 116 / Math.max(height, 1));

  return (
    <div className="grid min-w-0 items-start gap-3 sm:grid-cols-[minmax(0,12rem)_minmax(0,14rem)]">
      <label className="grid min-w-0 gap-2 text-sm font-semibold">
        試搭起始寬度（cm）
        <input type="number" name="widthCm" className="input w-full" inputMode="decimal"
          min={minPaperArtCardWidthCm} max={maxPaperArtCardWidthCm} step={0.1}
          placeholder="自動" value={widthText} onChange={event => setWidthText(event.currentTarget.value)} />
        <span className="text-xs font-normal text-neutral-600">{minPaperArtCardWidthCm}–{maxPaperArtCardWidthCm} cm</span>
      </label>
      <figure aria-label="圖卡尺寸預覽" className="grid min-w-0 gap-1.5">
        <figcaption className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm font-semibold">
          <span>尺寸預覽</span>
          {pixels && valid && <span className="font-normal tabular-nums text-neutral-700" aria-live="polite">
            {formatCm(width)} × {formatCm(height)} cm
          </span>}
        </figcaption>
        <div className="relative grid h-40 min-w-0 place-items-center overflow-hidden rounded-md border border-neutral-200 bg-neutral-50 px-2 pb-6 pt-2"
          style={{ backgroundImage: "linear-gradient(to right, #e5e5e5 1px, transparent 1px), linear-gradient(to bottom, #e5e5e5 1px, transparent 1px)",
            backgroundSize: `${pixelsPerCm}px ${pixelsPerCm}px`, backgroundPosition: "center" }}>
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={image} src={image} alt="圖卡原比例預覽" className={"object-contain " + cardImageBackground}
              style={{ width: valid ? width * pixelsPerCm : 0, height: valid ? height * pixelsPerCm : 0 }}
              onLoad={event => setLoaded({ image, pixels: { width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight } })} />
          ) : <span className="text-xs text-neutral-600">尚無圖片</span>}
          {pixels && valid && <span aria-hidden="true" className="absolute bottom-1 right-2 flex items-end gap-1 text-[11px] text-neutral-700">
            <span className="h-1.5 border-x border-b border-neutral-700" style={{ width: 5 * pixelsPerCm }} />5 cm
          </span>}
        </div>
      </figure>
    </div>
  );
}
