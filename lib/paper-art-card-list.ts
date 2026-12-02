import type { PaperArtCardCategory } from "./paper-art-card";

export const cardPageSizes = [10, 20, 40] as const;
export type CardPageSize = typeof cardPageSizes[number];
export type CardCategoryFilter = "" | "uncategorized" | PaperArtCardCategory;

const normalize = (value: string) => value.normalize("NFKC").toLowerCase().trim();

export function getPaperArtCardPage<T extends { name: string; category?: PaperArtCardCategory }>(
  cards: T[], { category, query, page, size }: { category: CardCategoryFilter; query: string; page: number; size: CardPageSize }
) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  const matching = cards.filter(card => {
    if (category && category !== (card.category ?? "uncategorized")) return false;
    if (!terms.length) return true;
    const name = normalize(card.name);
    return terms.every(term => name.includes(term));
  });
  const pages = Math.max(1, Math.ceil(matching.length / size));
  const current = Math.max(1, Math.min(page, pages));
  const offset = (current - 1) * size;
  return { cards: matching.slice(offset, offset + size), total: matching.length, current, pages, offset };
}
