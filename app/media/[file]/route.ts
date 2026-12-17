import { readSiteImage, siteImageId } from "@/lib/site-image";

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const id = siteImageId((await params).file);
  const row = id ? await readSiteImage(id).catch(() => null) : null;
  if (!row) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  // Each upload gets a fresh id, so a stored image never changes and can be cached for good.
  return new Response(new Uint8Array(row.bytes), { headers: {
    "Content-Type": row.mime, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff"
  } });
}
