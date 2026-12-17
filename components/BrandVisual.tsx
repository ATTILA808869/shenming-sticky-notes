"use client";

import Image from "next/image";
import { ImageOff } from "lucide-react";
import { useState } from "react";

export function BrandVisual({ src, alt, fallback, priority = false, sizes = "(min-width: 1024px) 40vw, 90vw", className = "" }: {
  src?: string | null;
  alt: string;
  fallback?: string | string[];
  priority?: boolean;
  sizes?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const backups = Array.isArray(fallback) ? fallback : [fallback];
  const source = [src, ...backups].find(value => value && !failed.includes(value) &&
    (/^\/(?!\/)|^data:image\/(?:png|jpeg|webp|gif|avif);base64,|^https?:\/\//i.test(value)) && !/^https?:\/\/placehold\.co\//i.test(value));
  const onError = () => { if (source) setFailed(previous => [...previous, source]); };
  const imageAlt = source === src ? alt : "神明便利貼";
  return <div className={`brand-visual ${className}`}>
    {!source ? <ImageOff aria-hidden="true" size={28} strokeWidth={1.5} /> : source.startsWith("/api/") || source.startsWith("/media/") || !source.startsWith("/") ? (
      // Uploaded CMS images are already encoded; external images keep their existing source.
      // eslint-disable-next-line @next/next/no-img-element
      <img key={source} src={source} alt={imageAlt} onError={onError} className="absolute inset-0 h-full w-full object-contain"
        loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} />
    ) : <Image key={source} src={source} alt={imageAlt} fill sizes={sizes} priority={priority}
      onError={onError} className="object-contain" />}
  </div>;
}
