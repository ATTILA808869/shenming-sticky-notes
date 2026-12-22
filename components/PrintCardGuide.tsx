"use client";

import { useEffect, useState } from "react";
import { card, cardCrop, type BleedMode } from "@/lib/print-shop";

type Fit = "checking" | "ok" | "edge" | "unknown";

/**
 * Looks at the strip between the cut line and the blue box. Text and sharp shapes there show up
 * as many strong light-dark changes; a plain or softly shaded background does not.
 * It only ever says "looks fine" when that strip is calm, so a busy photo gets a "please check".
 */
interface Box { x: number; y: number; w: number; h: number }

/** Where the cut line and the blue box fall on the image, in the image's own pixels. */
export function cardGeometry(width: number, height: number, bleed: BleedMode, crop: boolean) {
  const portrait = height > width;
  const b = crop || bleed === "INCLUDED" ? card.bleed : 0;
  const [tw, th] = portrait ? [card.trimH, card.trimW] : [card.trimW, card.trimH];
  const frame: Box = crop ? (({ left, top, width: w, height: h }) => ({ x: left, y: top, w, h }))(cardCrop(width, height)) : { x: 0, y: 0, w: width, h: height };
  const kx = frame.w / (tw + 2 * b), ky = frame.h / (th + 2 * b), s = card.safe;
  const trim: Box = { x: frame.x + b * kx, y: frame.y + b * ky, w: tw * kx, h: th * ky };
  const safe: Box = { x: trim.x + s * kx, y: trim.y + s * ky, w: trim.w - 2 * s * kx, h: trim.h - 2 * s * ky };
  return { trim, safe };
}

/**
 * Looks at the strip between the cut line and the blue box. Text and sharp shapes there show up
 * as many strong light-dark changes; a plain or softly shaded background does not.
 * It only ever says "looks fine" when that strip is calm, so a busy photo gets a "please check".
 */
async function checkEdges(src: string, width: number, trim: Box, safe: Box): Promise<Fit> {
  const img = new Image();
  img.src = src;
  await img.decode();
  const w = 600, h = Math.round(600 * img.naturalHeight / img.naturalWidth), k = w / width;
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return "unknown";
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const L = (x: number, y: number) => { const i = (y * w + x) * 4; return 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]; };
  // keep 2 px off each line so the line itself or a soft edge right on it does not count
  const x0 = Math.ceil(trim.x * k) + 2, x1 = Math.min(w - 1, Math.floor((trim.x + trim.w) * k) - 3);
  const y0 = Math.ceil(trim.y * k) + 2, y1 = Math.min(h - 1, Math.floor((trim.y + trim.h) * k) - 3);
  const ix0 = Math.floor(safe.x * k) - 2, ix1 = Math.ceil((safe.x + safe.w) * k) + 2;
  const iy0 = Math.floor(safe.y * k) - 2, iy1 = Math.ceil((safe.y + safe.h) * k) + 2;
  let total = 0, strong = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    if (x > ix0 && x < ix1 && y > iy0 && y < iy1) continue;
    total++;
    const c = L(x, y);
    if (Math.abs(c - L(x + 1, y)) + Math.abs(c - L(x, y + 1)) > 70) strong++;
  }
  if (!total) return "unknown";
  return strong / total > 0.003 ? "edge" : "ok";
}

/**
 * Draws the cut line, everything that gets trimmed off (greyed) and the box text must stay inside.
 * With crop, the image is not card-shaped and the frame is the centred part that will be printed.
 */
export function PrintCardGuide({ src, alt, width, height, bleed, crop = false, check = false, className = "" }: { src: string; alt: string; width: number; height: number; bleed: BleedMode; crop?: boolean; check?: boolean; className?: string }) {
  const { trim, safe } = cardGeometry(width, height, bleed, crop);
  const [fit, setFit] = useState<Fit>("checking");
  const key = [src, width, trim.x, trim.y, trim.w, trim.h].join();
  useEffect(() => {
    if (!check) return;
    let live = true;
    setFit("checking");
    checkEdges(src, width, trim, safe).then(f => live && setFit(f), () => live && setFit("unknown"));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key covers the boxes
  }, [check, key]);
  const r = (b: Box) => ({ x: b.x, y: b.y, width: b.w, height: b.h });
  return <>
    <figure className={"print-guide " + className}>
      {/* eslint-disable-next-line @next/next/no-img-element -- preview of the customer's own file */}
      <img src={src} alt={alt} style={{ aspectRatio: `${width} / ${height}` }} />
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
        <path d={`M0 0H${width}V${height}H0Z M${trim.x} ${trim.y}V${trim.y + trim.h}H${trim.x + trim.w}V${trim.y}Z`} fill={crop ? "rgba(60,60,60,.55)" : "rgba(80,80,80,.35)"} fillRule="evenodd" />
        <rect {...r(trim)} fill="none" stroke="#e0262d" strokeWidth={2} strokeDasharray="7 4" vectorEffect="non-scaling-stroke" />
        <rect {...r(safe)} fill="none" stroke="#1f6fff" strokeWidth={2} strokeDasharray="6 4" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="print-guide-tag" style={{ left: `${safe.x / width * 100}%`, top: `${safe.y / height * 100}%` }}>文字放藍框內</span>
      {crop && <span className="print-guide-cut" style={trim.x / width > trim.y / height
        ? { left: 0, top: 0, width: `${trim.x / width * 100}%`, height: "100%" }
        : { left: 0, top: 0, width: "100%", height: `${trim.y / height * 100}%` }}>切掉</span>}
    </figure>
    {check && fit !== "checking" && fit !== "unknown" && (fit === "ok"
      ? <p className="print-fit print-fit-ok">✓ 文字和圖案看起來都在藍框裡面，OK！</p>
      : <p className="print-fit print-fit-edge">⚠ 藍框外面好像有文字或圖案，可能會被裁到。請看清楚：重要的內容都要在藍框裡面。如果只是背景花紋，就沒關係。</p>)}
  </>;
}

export function PrintGuideLegend() {
  return <p className="print-legend">
    <span><i className="lg-safe" /><b>藍框＝文字和重要圖案請放在這裡面</b></span>
    <span><i className="lg-cut" />紅線＝裁切位置，外面（灰色）會被切掉</span>
  </p>;
}
