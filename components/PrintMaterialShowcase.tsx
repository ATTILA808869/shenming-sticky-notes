"use client";

import { useEffect, useState } from "react";
import { materialHelp } from "@/components/PrintHelp";
import type { PrintMaterial } from "@/lib/print-shop";

/** 材質照片放在 public/images/materials/<材質代碼>.jpg，例如 BC02.jpg。沒有照片時先顯示預留圖位。 */
export const materialPhoto = (code: string) => `/images/materials/${code}.jpg`;

export function PrintMaterialShowcase({ material }: { material?: PrintMaterial }) {
  const [missing, setMissing] = useState(false);
  useEffect(() => setMissing(false), [material?.code]);
  if (!material) return null;
  return <figure className="print-showcase" aria-live="polite">
    {!missing && <span className="print-showcase-sim">材質示意圖</span>}
    {missing
      ? <div className="print-showcase-empty"><span>{material.name}</span><small>材質照片準備中</small></div>
      // eslint-disable-next-line @next/next/no-img-element -- static photo, swapped by file name
      : <img key={material.code} src={materialPhoto(material.code)} alt={`${material.name} 材質示意圖`} onError={() => setMissing(true)} />}
    <figcaption>
      <b>{material.name}</b>{material.note && <span className="print-showcase-tag">{material.note}</span>}
      <p>{materialHelp[material.code] ?? "點選其他材質可以比較看看。"}</p>
    </figcaption>
  </figure>;
}
