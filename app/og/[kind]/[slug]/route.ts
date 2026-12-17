import { brand, collections } from "@/lib/brand-config";
import { prisma } from "@/lib/prisma";
import { composeShareImage } from "@/lib/share-image";

const notFound = () => new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });

async function pictureFor(kind: string, slug: string) {
  if (kind === "post") {
    const post = await prisma.post.findUnique({ where: { slug }, select: { coverUrl: true, published: true } }).catch(() => null);
    return post?.published ? { src: post.coverUrl } : null;
  }
  if (kind === "category") {
    const category = await prisma.category.findUnique({ where: { slug }, select: { imageUrl: true } }).catch(() => null);
    const extra = slug === "apparel" ? collections.apparel : undefined;
    return category || extra ? { src: category?.imageUrl || extra?.image } : null;
  }
  return null;
}

export async function GET(_request: Request, { params }: { params: Promise<{ kind: string; slug: string }> }) {
  const { kind, slug } = await params;
  const found = await pictureFor(kind, decodeURIComponent(slug));
  if (!found) return notFound();
  try {
    const jpeg = await composeShareImage(found.src, brand.logo);
    return new Response(new Uint8Array(jpeg), { headers: {
      "Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff",
      // Page metadata adds ?v=<last update>, so a changed picture gets a new address.
      "Cache-Control": "public, max-age=3600, s-maxage=604800, stale-while-revalidate=86400"
    } });
  } catch {
    return notFound();
  }
}
