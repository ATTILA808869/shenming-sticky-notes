import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { prisma } from "@/lib/prisma";

export const maxSiteImageUploadBytes = 4_000_000;
const maxStoredBytes = 900_000;
const formats = ["jpeg", "png", "webp", "gif"];
const idPattern = /^[A-Za-z0-9_-]{22}$/;
const openImage = (bytes: Buffer) => sharp(bytes, { limitInputPixels: 40_000_000, failOn: "warning" });

export const siteImagePath = (id: string) => `/media/${id}.webp`;
export const siteImageId = (file: string) => {
  const id = file.replace(/\.webp$/, "");
  return idPattern.test(id) ? id : null;
};

/** Re-encodes an upload as WebP (at most 1600px a side, under 900 KB) so pages never carry the original file. */
export async function encodeSiteImage(bytes: Buffer) {
  const meta = await openImage(bytes).metadata();
  if (!meta.format || !formats.includes(meta.format)) throw new Error("unsupported");
  for (const [edge, quality] of [[1600, 86], [1280, 80], [1024, 76], [800, 72]]) {
    const { data, info } = await openImage(bytes).rotate()
      .resize(edge, edge, { fit: "inside", withoutEnlargement: true }).webp({ quality }).toBuffer({ resolveWithObject: true });
    if (data.length <= maxStoredBytes) return { data, width: info.width, height: info.height };
  }
  throw new Error("too-large");
}

export async function storeSiteImage(image: Awaited<ReturnType<typeof encodeSiteImage>>) {
  const id = randomBytes(16).toString("base64url");
  await prisma.siteImage.create({ data: { id, mime: "image/webp", bytes: image.data, width: image.width, height: image.height } });
  return siteImagePath(id);
}

export async function readSiteImage(id: string) {
  return prisma.siteImage.findUnique({ where: { id }, select: { bytes: true, mime: true } });
}
