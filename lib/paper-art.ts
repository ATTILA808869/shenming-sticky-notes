import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { maxPaperArtCardWidthCm, minPaperArtCardWidthCm, paperArtCardCategories } from "@/lib/paper-art-card";

export const paperArtPrefix = "paper-art:";
export const paperArtModels = ["三層金紙蛋糕", "一桶金"] as const;
export const paperArtDefaultIds = ["paper-art:default-cake", "paper-art:default-gold"] as const;
export const paperArtCardCategory = z.union([z.enum(paperArtCardCategories), z.string().regex(/^custom-[0-9a-f]{32}$/)]);

export const paperArtEntry = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("product"),
    model: z.union([z.literal(0), z.literal(1)])
  }),
  z.object({
    kind: z.literal("card"),
    category: paperArtCardCategory.optional(),
    widthCm: z.number().min(minPaperArtCardWidthCm).max(maxPaperArtCardWidthCm).multipleOf(0.1).optional()
  })
]);

export function isCardImage(value: string) {
  return /^data:image\/(?:png|webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)
    || (/^\/(?:images|uploads)\/[\w/.-]+\.(?:png|webp|jpe?g)$/i.test(value)
      && !value.split("/").some(part => part === ".." || part === "."));
}

export function parsePaperArtEntry(body: string) {
  try {
    const parsed = paperArtEntry.safeParse(JSON.parse(body));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function getPaperArtEntries(publishedOnly: boolean) {
  const rows = await prisma.siteContent.findMany({
    where: {
      key: { startsWith: paperArtPrefix }, NOT: { key: { startsWith: "paper-art:meta:" } }
    },
    select: { key: true, title: true, subtitle: true, body: true },
    orderBy: [{ title: "asc" }, { key: "asc" }]
  });

  const entries = rows.flatMap(row => {
    const entry = parsePaperArtEntry(row.body);
    if (!entry) return [];
    return [{
      ...entry,
      id: row.key,
      name: row.title,
      published: row.subtitle === "published",
      image: entry.kind === "card"
        ? (publishedOnly ? "/api/paper-art/cards/" : "/admin/paper-art/cards/") + encodeURIComponent(row.key)
        : ""
    }];
  });
  for (const model of [0, 1] as const) {
    const id = paperArtDefaultIds[model];
    if (!entries.some(entry => entry.id === id || (entry.kind === "product" && entry.model === model))) {
      entries.push({ kind: "product", model, id, name: paperArtModels[model], published: true, image: "" });
    }
  }
  return publishedOnly ? entries.filter(entry => entry.published) : entries;
}
