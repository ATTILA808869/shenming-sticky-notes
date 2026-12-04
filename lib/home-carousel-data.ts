import { prisma } from "@/lib/prisma";
import { carouselId, defaultCarouselSlides, homeCarouselPrefix, isCarouselDestination, parseCarouselSettings, type CarouselSlide } from "./home-carousel";
import { decodeCarouselImage } from "./home-carousel-image";

export type CarouselEntry = CarouselSlide & { order: number; visible: boolean };

export async function getCarouselEntries(admin = false): Promise<CarouselEntry[]> {
  const entries = new Map(defaultCarouselSlides.map((slide, index) => [
    slide.id, { ...slide, order: (index + 1) * 10, visible: true }
  ]));
  const rows = await prisma.siteContent.findMany({
    where: { key: { startsWith: homeCarouselPrefix } },
    select: { key: true, title: true, subtitle: true, body: true, updatedAt: true }
  });
  for (const row of rows) {
    const id = row.key.slice(homeCarouselPrefix.length);
    const settings = parseCarouselSettings(row.body);
    const original = entries.get(id);
    if (!carouselId.test(id) || !settings) continue;
    if (settings.removed) {
      entries.delete(id);
      continue;
    }
    if (!settings.uploaded && !original) continue;
    const src = settings.uploaded
      ? `${admin ? "/admin" : "/api"}/home-carousel/images/${id}?v=${row.updatedAt.getTime()}`
      : original!.src;
    const href = row.subtitle && isCarouselDestination(row.subtitle) ? row.subtitle : undefined;
    entries.set(id, { id, src, alt: row.title, href, order: settings.order, visible: settings.visible });
  }
  return Array.from(entries.values())
    .filter(slide => admin || slide.visible)
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}

export async function carouselImageResponse(id: string, admin = false) {
  const headers = { "Cache-Control": admin ? "private, no-store" : "no-cache", "X-Content-Type-Options": "nosniff" };
  if (!carouselId.test(id)) return new Response(null, { status: 404, headers });
  const row = await prisma.siteContent.findUnique({
    where: { key: homeCarouselPrefix + id }, select: { body: true, imageUrl: true }
  });
  const settings = row && parseCarouselSettings(row.body);
  if (!settings?.uploaded || settings.removed || (!admin && !settings.visible) || !row?.imageUrl) {
    return new Response(null, { status: 404, headers });
  }
  const bytes = decodeCarouselImage(row.imageUrl);
  if (!bytes) return new Response(null, { status: 404, headers });
  return new Response(new Uint8Array(bytes), { headers: { ...headers, "Content-Type": "image/webp" } });
}
