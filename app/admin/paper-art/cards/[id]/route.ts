import { paperArtCardImage } from "@/lib/paper-art-card-image";
import { siteAdminAuthorized } from "@/lib/site-admin";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await siteAdminAuthorized()) return new Response(null, { status: 401, headers: { "Cache-Control": "no-store" } });
  return paperArtCardImage((await params).id, false);
}
