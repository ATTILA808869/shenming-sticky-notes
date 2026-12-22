"use client";

import { useEffect, useState } from "react";
import { card, type BleedMode } from "@/lib/print-shop";

type Fit = "checking" | "ok" | "edge" | "unknown";

/**
 * Looks at the strip between the cut line and the blue box. Text and sharp shapes there show up
 * as many strong light-dark changes; a plain or softly shaded background does not.
 * It only ever says "looks fine" when that strip is calm, so a busy photo gets a "please check".
 */
async function checkEdges(src: string, mm: { W: number; H: number; b: number; tw: number; th: number; s: number }): Promise<Fit> {
  const img = new Image();
  img.src = src;
  await img.decode();
  const w = 600, h = Math.round(600 * img.naturalHeight / img.naturalWidth);
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return "unknown";
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const L = (x: number, y: number) => { const i = (y * w + x) * 4; return 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]; };
  const px = w / mm.W, py = h / mm.H;
  // keep 2 px off each line so the line itself or a soft edge right on it does not count
  const x0 = Math.ceil(mm.b * px) + 2, x1 = Math.floor((mm.b + mm.tw) * px) - 3;
  const y0 = Math.ceil(mm.b * py) + 2, y1 = Math.floor((mm.b + mm.th) * py) - 3;
  const ix0 = Math.floor((mm.b + mm.s) * px) - 2, ix1 = Math.ceil((mm.b + mm.tw - mm.s) * px) + 2;
  const iy0 = Math.floor((mm.b + mm.s) * py) - 2, iy1 = Math.ceil((mm.b + mm.th - mm.s) * py) + 2;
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
 * Draws the cut line, the part that gets trimmed off and the box text must stay inside,
 * in millimetres, so it lines up whatever the image's pixel size.
 */
export function PrintCardGuide({ src, alt, width, height, bleed, check = false, className = "" }: { src: string; alt: string; width: number; height: number; bleed: BleedMode; check?: boolean; className?: string }) {
  const portrait = height > width;
  const b = bleed === "INCLUDED" ? card.bleed : 0;
  const [tw, th] = portrait ? [card.trimH, card.trimW] : [card.trimW, card.trimH];
  const W = tw + 2 * b, H = th + 2 * b, s = card.safe;
  const [fit, setFit] = useState<Fit>("checking");
  useEffect(() => {
    if (!check) return;
    let live = true;
    setFit("checking");
    checkEdges(src, { W, H, b, tw, th, s }).then(f => live && setFit(f), () => live && setFit("unknown"));
    return () => { live = false; };
  }, [check, src, W, H, b, tw, th, s]);
  return <>
    <figure className={"print-guide " + className}>
      {/* eslint-disable-next-line @next/next/no-img-element -- preview of the customer's own file */}
      <img src={src} alt={alt} style={{ aspectRatio: `${W} / ${H}` }} />
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
        {b > 0 && <path d={`M0 0H${W}V${H}H0Z M${b} ${b}V${H - b}H${W - b}V${b}Z`} fill="rgba(80,80,80,.35)" fillRule="evenodd" />}
        <rect x={b} y={b} width={tw} height={th} fill="none" stroke="#e0262d" strokeWidth={2} strokeDasharray="7 4" vectorEffect="non-scaling-stroke" />
        <rect x={b + s} y={b + s} width={tw - 2 * s} height={th - 2 * s} fill="none" stroke="#1f6fff" strokeWidth={2} strokeDasharray="6 4" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="print-guide-tag" style={{ left: `${(b + s) / W * 100}%`, top: `${(b + s) / H * 100}%` }}>文字放藍框內</span>
    </figure>
    {check && fit !== "checking" && fit !== "unknown" && (fit === "ok"
      ? <p className="print-fit print-fit-ok">✓ 文字和圖案看起來都在藍框裡面，OK！</p>
      : <p className="print-fit print-fit-edge">⚠ 藍框外面好像有文字或圖案，可能會被裁到。請看清楚：重要的內容都要在藍框裡面。如果只是背景花紋，就沒關係。</p>)}
  </>;
}

export function PrintGuideLegend() {
  return <p className="print-legend">
    <span><i className="lg-safe" /><b>藍框＝文字和重要圖案請放在這裡面</b></span>
    <span><i className="lg-cut" />紅線＝裁切位置，外面會被切掉</span>
  </p>;
}
