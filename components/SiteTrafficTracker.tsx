"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function SiteTrafficTracker() {
  const pathname = usePathname();
  useEffect(() => {
    (window as Window & { trackSiteTraffic?: () => void }).trackSiteTraffic?.();
  }, [pathname]);
  return !pathname.startsWith("/admin") && <Script src="/site-traffic.js" strategy="afterInteractive" />;
}
