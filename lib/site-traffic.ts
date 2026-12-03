const taipeiCalendar = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit" });
const publicPaths = new Set(["/", "/about", "/contact", "/blog", "/categories", "/products", "/paper-art", "/games/nezha"]);
const dayMs = 86_400_000;

export const trafficRanges = { today: 1, "7": 7, "30": 30 } as const;
export type TrafficRange = keyof typeof trafficRanges;

export function trafficRange(value: unknown): TrafficRange {
  return value === "today" || value === "30" ? value : "7";
}

export function taipeiDay(now = new Date()) {
  return taipeiCalendar.format(now);
}

export function shiftTrafficDay(day: string, offset: number) {
  return new Date(Date.parse(day + "T00:00:00Z") + offset * dayMs).toISOString().slice(0, 10);
}

export function publicTrafficPath(path: string) {
  let decoded: string;
  try { decoded = decodeURIComponent(path); } catch { return null; }
  const normalized = decoded.replace(/\/$/, "") || "/";
  if (publicPaths.has(normalized)) return normalized;
  return normalized.length <= 150 && /^\/(blog|categories|products)\/[\p{L}\p{N}-]+$/u.test(normalized) ? normalized : null;
}

export function trafficSource(source: string | null, ownHost: string) {
  if (source === "direct") return source;
  const host = source?.toLowerCase().replace(/^www\./, "");
  if (!host || host.length > 150 || host === ownHost.toLowerCase().replace(/^www\./, "")
    || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)) return null;
  for (const domain of ["instagram.com", "facebook.com"]) if (host.endsWith("." + domain)) return domain;
  return host;
}
