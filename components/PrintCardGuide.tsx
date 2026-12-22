import { card, type BleedMode } from "@/lib/print-shop";

/**
 * Draws the cut line, the bleed that gets trimmed off and the safe area over a card image,
 * in millimetres, so it lines up whatever the image's pixel size.
 */
export function PrintCardGuide({ src, alt, width, height, bleed, className = "" }: { src: string; alt: string; width: number; height: number; bleed: BleedMode; className?: string }) {
  const portrait = height > width;
  const b = bleed === "INCLUDED" ? card.bleed : 0;
  const [tw, th] = portrait ? [card.trimH, card.trimW] : [card.trimW, card.trimH];
  const W = tw + 2 * b, H = th + 2 * b, s = card.safe;
  return <figure className={"print-guide " + className}>
    {/* eslint-disable-next-line @next/next/no-img-element -- preview of the customer's own file */}
    <img src={src} alt={alt} style={{ aspectRatio: `${W} / ${H}` }} />
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      {b > 0 && <path d={`M0 0H${W}V${H}H0Z M${b} ${b}V${H - b}H${W - b}V${b}Z`} fill="rgba(80,80,80,.35)" fillRule="evenodd" />}
      <rect x={b} y={b} width={tw} height={th} fill="none" stroke="#c0262d" strokeWidth={2} strokeDasharray="7 4" vectorEffect="non-scaling-stroke" />
      <rect x={b + s} y={b + s} width={tw - 2 * s} height={th - 2 * s} fill="none" stroke="#1f5fbf" strokeWidth={1.5} strokeDasharray="6 4" vectorEffect="non-scaling-stroke" />
    </svg>
  </figure>;
}

export function PrintGuideLegend() {
  return <p className="print-legend">
    <span><i className="lg-cut" />裁切線</span>
    <span><i className="lg-bleed" />灰色＝出血，會被裁掉</span>
    <span><i className="lg-safe" />安全範圍（文字請放在框內）</span>
  </p>;
}
