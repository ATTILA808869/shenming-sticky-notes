import sharp from "sharp";

export const maxCardUploadBytes = 3 * 1024 * 1024;
// Leave space for base64 and form metadata under the Server Actions body limit.
const maxStoredBytes = 600_000;
const maxCardEdge = 1024;
const maxCardPreviewEdge = 256;
const allowedFormats = ["png", "jpeg", "webp"];
const cardData = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/;

export function decodeCardImage(value: string) {
  const match = cardData.exec(value);
  if (!match || match[2].length % 4 !== 0) return null;
  return { format: match[1], data: Buffer.from(match[2], "base64") };
}

function openImage(data: Buffer) {
  return sharp(data, { limitInputPixels: 16_000_000, failOn: "warning" });
}

export function createCardPreview(data: Buffer) {
  return openImage(data).rotate().toColourspace("srgb")
    .resize(maxCardPreviewEdge, maxCardPreviewEdge, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82, alphaQuality: 100 })
    .toBuffer();
}

export async function validateStoredCardImage(value: string) {
  if (value.length > 800_100) return false;
  const image = decodeCardImage(value);
  if (!image || image.data.length > maxStoredBytes) return false;
  try {
    const metadata = await openImage(image.data).metadata();
    if (metadata.format !== image.format || (metadata.pages ?? 1) > 1
      || !metadata.width || !metadata.height || Math.max(metadata.width, metadata.height) > maxCardEdge) return false;
    await openImage(image.data).stats();
    return true;
  } catch {
    return false;
  }
}

export async function prepareCardImage(data: Buffer) {
  if (data.length === 0 || data.length > maxCardUploadBytes) throw new Error("Invalid image size");

  const image = openImage(data);
  const metadata = await image.metadata();
  if (!metadata.format || !allowedFormats.includes(metadata.format) || (metadata.pages ?? 1) > 1) {
    throw new Error("Unsupported image format");
  }

  const { data: original, info: { width, height } } = await image.rotate()
    .toColourspace("srgb").ensureAlpha()
    .resize(maxCardEdge, maxCardEdge, { fit: "inside", withoutEnlargement: true })
    .raw().toBuffer({ resolveWithObject: true });
  const result = removeBorderBackground(original, width, height);
  const originalUrl = await encodeCard(original, width, height);
  return {
    original: originalUrl,
    processed: result.pixels ? await encodeCard(result.pixels, width, height) : originalUrl,
    status: result.status
  };
}

async function encodeCard(data: Buffer, width: number, height: number) {
  for (const size of [maxCardEdge, 800, 600, 400]) {
    const encoded = await sharp(data, { raw: { width, height, channels: 4 } })
      .resize(size, size, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84, alphaQuality: 100 }).toBuffer();
    if (encoded.length <= maxStoredBytes) return "data:image/webp;base64," + encoded.toString("base64");
  }
  throw new Error("Image could not be compressed");
}

function removeBorderBackground(data: Buffer, width: number, height: number) {
  const size = width * height;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 250) return { status: "transparent" } as const;
  }
  if (width < 3 || height < 3) return { status: "unchanged" } as const;

  const edge: number[] = [];
  for (let x = 0; x < width; x++) edge.push(x, size - width + x);
  for (let y = 1; y < height - 1; y++) edge.push(y * width, (y + 1) * width - 1);
  const groups = new Map<number, { count: number; r: number; g: number; b: number }>();
  for (const p of edge) {
    const [r, g, b] = [data[p * 4], data[p * 4 + 1], data[p * 4 + 2]];
    const bin = (r >> 4) * 256 + (g >> 4) * 16 + (b >> 4);
    const group = groups.get(bin) ?? { count: 0, r: 0, g: 0, b: 0 };
    group.count++; group.r += r; group.g += g; group.b += b;
    groups.set(bin, group);
  }
  const peak = Array.from(groups.values()).sort((a, b) => b.count - a.count)[0];
  const [r, g, b] = [peak.r / peak.count, peak.g / peak.count, peak.b / peak.count];
  const difference = (p: number) => {
    const i = p * 4;
    return Math.max(Math.abs(data[i] - r), Math.abs(data[i + 1] - g), Math.abs(data[i + 2] - b));
  };
  if (edge.filter(p => difference(p) <= 24).length < edge.length * 0.75) {
    return { status: "unchanged" } as const;
  }

  // Only clear edge-connected background: enclosed highlights belong to the card.
  const marked = new Uint8Array(size);
  const queue = new Uint32Array(size);
  let tail = 0;
  const visit = (p: number) => {
    if (marked[p] || difference(p) > 24) return;
    marked[p] = 1;
    queue[tail++] = p;
  };
  edge.forEach(visit);
  for (let head = 0; head < tail; head++) {
    const p = queue[head];
    if (p % width > 0) visit(p - 1);
    if (p % width < width - 1) visit(p + 1);
    if (p >= width) visit(p - width);
    if (p < size - width) visit(p + width);
  }
  if (tail < size * 0.015 || tail > size * 0.97) return { status: "unchanged" } as const;

  const pixels = Buffer.from(data);
  for (let i = 0; i < tail; i++) pixels[queue[i] * 4 + 3] = 0;
  return { status: "removed", pixels } as const;
}
