import { prisma } from "@/lib/prisma";
import { homeCarouselPrefix } from "@/lib/home-carousel";
import { paperArtPrefix } from "@/lib/paper-art";
import { decodeInlineImage, findInlineImages, replaceInlineImages, type LegacyBackup, type LegacyBackupItem } from "@/lib/legacy-image-text";
import { encodeSiteImage, readSiteImage, siteImageId, storeSiteImage } from "@/lib/site-image";

// Home carousel slides and paper-art cards keep their own image storage and are left alone.
const skippedContent = [paperArtPrefix, homeCarouselPrefix, "site-admin:", "settings:"];
const hasInline = { contains: "data:image/" };

/** Every field that still holds an inline image, with its current value. Read-only. */
export async function findLegacyImages(): Promise<LegacyBackupItem[]> {
  const [categories, posts, contents, products] = await Promise.all([
    prisma.category.findMany({ where: { imageUrl: hasInline }, select: { id: true, imageUrl: true } }),
    prisma.post.findMany({ where: { coverUrl: hasInline }, select: { id: true, coverUrl: true } }),
    prisma.siteContent.findMany({ where: { imageUrl: hasInline, NOT: skippedContent.map(prefix => ({ key: { startsWith: prefix } })) },
      select: { id: true, imageUrl: true } }),
    prisma.product.findMany({ where: { images: hasInline }, select: { id: true, images: true } })
  ]);
  const items: LegacyBackupItem[] = [
    ...categories.map(row => ({ table: "category" as const, id: row.id, field: "imageUrl", value: row.imageUrl ?? "" })),
    ...posts.map(row => ({ table: "post" as const, id: row.id, field: "coverUrl", value: row.coverUrl ?? "" })),
    ...contents.map(row => ({ table: "siteContent" as const, id: row.id, field: "imageUrl", value: row.imageUrl ?? "" })),
    ...products.map(row => ({ table: "product" as const, id: row.id, field: "images", value: row.images }))
  ];
  return items.filter(item => findInlineImages(item.value).length > 0);
}

export async function legacyImageSummary() {
  const items = await findLegacyImages();
  const images = items.flatMap(item => findInlineImages(item.value));
  return { fields: items.length, images: images.length, bytes: images.reduce((sum, src) => sum + Math.floor(src.length * 3 / 4), 0) };
}

export async function legacyBackup(): Promise<LegacyBackup> {
  return { kind: "shenming-legacy-images", version: 1, createdAt: new Date().toISOString(), items: await findLegacyImages() };
}

/** Writes value only if the field still holds expected, so a concurrent admin edit is never overwritten. */
async function swapField(item: LegacyBackupItem, expected: string, value: string) {
  const where = { id: item.id };
  switch (item.table) {
    case "category": return (await prisma.category.updateMany({ where: { ...where, imageUrl: expected }, data: { imageUrl: value } })).count;
    case "post": return (await prisma.post.updateMany({ where: { ...where, coverUrl: expected }, data: { coverUrl: value } })).count;
    case "siteContent": return (await prisma.siteContent.updateMany({ where: { ...where, imageUrl: expected }, data: { imageUrl: value } })).count;
    case "product": return (await prisma.product.updateMany({ where: { ...where, images: expected }, data: { images: value } })).count;
  }
}

export type MigrationResult = { moved: number; failed: number; remaining: number };

/**
 * Moves fields one at a time: every image of the field is stored and read back as a file first,
 * and only then is the field's text switched to the new addresses. A field that fails stays as it was.
 */
export async function migrateLegacyImages(budgetMs = 20_000): Promise<MigrationResult> {
  const started = Date.now();
  const items = await findLegacyImages();
  let moved = 0, failed = 0;
  for (const item of items) {
    if (Date.now() - started > budgetMs) break;
    try {
      const addresses = new Map<string, string>();
      for (const src of findInlineImages(item.value)) {
        if (addresses.has(src)) continue;
        const path = await storeSiteImage(await encodeSiteImage(decodeInlineImage(src)));
        const id = siteImageId(path.slice("/media/".length));
        if (!id || !await readSiteImage(id)) throw new Error("stored image could not be read back");
        addresses.set(src, path);
      }
      if (await swapField(item, item.value, replaceInlineImages(item.value, addresses)) === 1) moved++;
      else failed++;
    } catch {
      failed++;
    }
  }
  const remaining = (await findLegacyImages()).length;
  return { moved, failed, remaining };
}

/** Puts every field in the backup back to its original text. */
export async function restoreLegacyImages(backup: LegacyBackup) {
  let restored = 0;
  for (const item of backup.items) {
    const data = { [item.field]: item.value };
    const where = { id: item.id };
    const count = item.table === "category" ? (await prisma.category.updateMany({ where, data })).count
      : item.table === "post" ? (await prisma.post.updateMany({ where, data })).count
      : item.table === "siteContent" ? (await prisma.siteContent.updateMany({ where, data })).count
      : (await prisma.product.updateMany({ where, data })).count;
    restored += count;
  }
  return { restored, total: backup.items.length };
}
