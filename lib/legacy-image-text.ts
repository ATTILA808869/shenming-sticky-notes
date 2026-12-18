/** Inline images saved before uploads became files: data:image/...;base64,... inside a text field. */
export const inlineImagePattern = /data:image\/(?:png|jpe?g|webp|gif);base64,[A-Za-z0-9+/]+={0,2}/g;

export const findInlineImages = (value: string | null | undefined) => value ? value.match(inlineImagePattern) ?? [] : [];

export const decodeInlineImage = (dataUrl: string) => Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");

/** Swaps each inline image for its new address and leaves every other character as it was. */
export function replaceInlineImages(value: string, addresses: ReadonlyMap<string, string>) {
  return value.replace(inlineImagePattern, match => addresses.get(match) ?? match);
}

export type LegacyBackupItem = { table: "category" | "post" | "siteContent" | "product"; id: string; field: string; value: string };
export type LegacyBackup = { kind: "shenming-legacy-images"; version: 1; createdAt: string; items: LegacyBackupItem[] };

const tables = new Set(["category", "post", "siteContent", "product"]);
const fields: Record<LegacyBackupItem["table"], string> = { category: "imageUrl", post: "coverUrl", siteContent: "imageUrl", product: "images" };

/** Accepts only a backup this site wrote, so a wrong file can never be used to overwrite other fields. */
export function parseLegacyBackup(text: string): LegacyBackup | null {
  let data: unknown;
  try { data = JSON.parse(text); } catch { return null; }
  if (!data || typeof data !== "object") return null;
  const backup = data as Partial<LegacyBackup>;
  if (backup.kind !== "shenming-legacy-images" || backup.version !== 1 || !Array.isArray(backup.items)) return null;
  const valid = backup.items.every(item => item && typeof item === "object" && tables.has(item.table)
    && typeof item.id === "string" && item.id.length > 0 && item.id.length <= 200
    && item.field === fields[item.table] && typeof item.value === "string");
  return valid ? backup as LegacyBackup : null;
}

export const legacyField = (table: LegacyBackupItem["table"]) => fields[table];
