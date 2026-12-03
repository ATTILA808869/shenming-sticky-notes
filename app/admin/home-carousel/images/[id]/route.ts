import { carouselImageResponse } from "@/lib/home-carousel-data";
import { siteAdminAuthorized } from "@/lib/site-admin";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await siteAdminAuthorized()) return new Response(null, { status: 401, headers: { "Cache-Control": "no-store" } });
  return carouselImageResponse((await params).id, true);
}
