import { prisma } from "@/lib/prisma";
import { paperArtPrefix, parsePaperArtEntry } from "@/lib/paper-art";
import { decodeCardImage } from "@/lib/paper-art-image";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id.startsWith(paperArtPrefix) || id.length > 150) return new Response(null, { status: 404 });

  const row = await prisma.siteContent.findUnique({
    where: { key: id, subtitle: "published" },
    select: { body: true, imageUrl: true }
  });
  const image = row?.imageUrl && parsePaperArtEntry(row.body)?.kind === "card" ? decodeCardImage(row.imageUrl) : null;
  if (!image) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(image.data), { headers: {
    "Content-Type": "image/" + image.format,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store"
  } });
}
