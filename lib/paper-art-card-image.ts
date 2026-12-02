import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { prisma } from "@/lib/prisma";
import { isCardImage, paperArtPrefix, parsePaperArtEntry } from "@/lib/paper-art";
import { createCardPreview, decodeCardImage } from "@/lib/paper-art-image";

const headers = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Cross-Origin-Resource-Policy": "same-origin"
};

export async function paperArtCardImage(id: string, publishedOnly: boolean) {
  if (!id.startsWith(paperArtPrefix) || id.length > 150) return new Response(null, { status: 404, headers });

  const row = await prisma.siteContent.findUnique({
    where: { key: id, ...(publishedOnly ? { subtitle: "published" } : {}) },
    select: { body: true, imageUrl: true }
  });
  if (!row?.imageUrl || parsePaperArtEntry(row.body)?.kind !== "card") return new Response(null, { status: 404, headers });
  const isLocalAsset = row.imageUrl.startsWith("/") && isCardImage(row.imageUrl);
  if (!publishedOnly && isLocalAsset) {
    return new Response(null, { status: 307, headers: { ...headers, Location: row.imageUrl } });
  }
  const image = decodeCardImage(row.imageUrl);
  if (publishedOnly) {
    try {
      const data = isLocalAsset ? await readFile(join(process.cwd(), "public", row.imageUrl.slice(1))) : image?.data;
      if (data) {
        return new Response(new Uint8Array(await createCardPreview(data)), {
          headers: { ...headers, "Content-Type": "image/webp" }
        });
      }
    } catch {
      // A missing or invalid preview must not fall back to sending the saved image.
    }
    return new Response(null, { status: 404, headers });
  }
  if (!image) return new Response(null, { status: 404, headers });
  return new Response(new Uint8Array(image.data), {
    headers: { ...headers, "Content-Type": "image/" + image.format }
  });
}
