import { prisma } from "@/lib/prisma";
import { isCardImage, paperArtPrefix, parsePaperArtEntry } from "@/lib/paper-art";
import { decodeCardImage } from "@/lib/paper-art-image";

const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

export async function paperArtCardImage(id: string, publishedOnly: boolean) {
  if (!id.startsWith(paperArtPrefix) || id.length > 150) return new Response(null, { status: 404, headers });

  const row = await prisma.siteContent.findUnique({
    where: { key: id, ...(publishedOnly ? { subtitle: "published" } : {}) },
    select: { body: true, imageUrl: true }
  });
  if (!row?.imageUrl || parsePaperArtEntry(row.body)?.kind !== "card") return new Response(null, { status: 404, headers });
  if (row.imageUrl.startsWith("/") && isCardImage(row.imageUrl)) {
    return new Response(null, { status: 307, headers: { ...headers, Location: row.imageUrl } });
  }
  const image = decodeCardImage(row.imageUrl);
  if (!image) return new Response(null, { status: 404, headers });
  return new Response(new Uint8Array(image.data), {
    headers: { ...headers, "Content-Type": "image/" + image.format }
  });
}
