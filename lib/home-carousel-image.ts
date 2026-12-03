import sharp from "sharp";

export const maxCarouselUploadBytes = 3_000_000;
const maxImageBytes = 600_000;
const dataPrefix = "data:image/webp;base64,";
const formats = ["jpeg", "png", "webp"];
const openImage = (bytes: Buffer) => sharp(bytes, { limitInputPixels: 20_000_000, failOn: "warning" });

export function decodeCarouselImage(value: string) {
  const encoded = value.slice(dataPrefix.length);
  if (!value.startsWith(dataPrefix) || encoded.length > maxImageBytes * 4 / 3
    || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || encoded.length % 4 !== 0) return null;
  return Buffer.from(encoded, "base64");
}

export async function validateCarouselImage(value: string) {
  const bytes = decodeCarouselImage(value);
  if (!bytes) return false;
  try {
    const meta = await openImage(bytes).metadata();
    if (meta.format !== "webp" || (meta.pages ?? 1) !== 1 || !meta.width || !meta.height
      || Math.max(meta.width, meta.height) > 1280) return false;
    await openImage(bytes).stats();
    return true;
  } catch {
    return false;
  }
}

export async function prepareCarouselImage(bytes: Buffer) {
  const meta = await openImage(bytes).metadata();
  if (!meta.format || !formats.includes(meta.format) || (meta.pages ?? 1) !== 1) throw new Error("Invalid image");
  for (const [edge, quality] of [[1280, 86], [1024, 80], [800, 76]]) {
    const converted = await openImage(bytes).rotate()
      .resize(edge, edge, { fit: "inside", withoutEnlargement: true }).webp({ quality }).toBuffer();
    if (converted.length <= maxImageBytes) return dataPrefix + converted.toString("base64");
  }
  throw new Error("Image too large");
}
