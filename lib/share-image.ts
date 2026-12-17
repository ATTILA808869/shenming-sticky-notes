import { readFile } from "node:fs/promises";
import { join, normalize } from "node:path";
import sharp from "sharp";
import { readSiteImage, siteImageId } from "@/lib/site-image";

export const shareWidth = 1200;
export const shareHeight = 630;
const brandGreen = { r: 25, g: 63, b: 61 };
const dataImage = /^data:image\/(?:png|jpeg|webp|gif);base64,([A-Za-z0-9+/]+={0,2})$/;
const publicRoot = join(process.cwd(), "public");

/** Loads a stored picture by the address the CMS saved: an inline upload, a /media file or a file in public/. */
async function loadSource(src: string | null | undefined): Promise<Buffer | null> {
  if (!src) return null;
  const inline = dataImage.exec(src);
  if (inline) return Buffer.from(inline[1], "base64");
  if (src.startsWith("/media/")) {
    const id = siteImageId(src.slice("/media/".length));
    const row = id ? await readSiteImage(id) : null;
    return row ? Buffer.from(row.bytes) : null;
  }
  if (src.startsWith("/") && !src.startsWith("//") && !src.startsWith("/api/")) {
    const file = normalize(join(publicRoot, decodeURIComponent(src.split(/[?#]/)[0])));
    return file.startsWith(publicRoot + "/") ? readFile(file) : null;
  }
  return null;
}

/** A 1200×630 card: the whole picture centred over a blurred, darkened copy of itself, so square art is never cropped. */
export async function composeShareImage(src: string | null | undefined, fallback: string) {
  const own = await loadSource(src).catch(() => null);
  const usable = own && (await sharp(own).metadata().catch(() => null))?.width ? own : null;
  if (!usable) {
    // No picture of its own: the logo, centred on the brand's green.
    const logo = await loadSource(fallback);
    if (!logo) throw new Error("no share image source");
    const art = await sharp(logo).resize(300, 300, { fit: "inside", kernel: "lanczos3" }).toBuffer();
    return sharp({ create: { width: shareWidth, height: shareHeight, channels: 3, background: brandGreen } })
      .composite([{ input: art, gravity: "center" }]).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
  }
  const open = () => sharp(usable, { limitInputPixels: 40_000_000 }).rotate().flatten({ background: brandGreen });
  const backdrop = await open().resize(shareWidth, shareHeight, { fit: "cover" }).blur(28).modulate({ brightness: 0.5 }).toBuffer();
  const art = await open().resize(shareWidth - 96, shareHeight - 72, { fit: "inside" }).toBuffer();
  return sharp(backdrop).composite([{ input: art, gravity: "center" }]).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
}
