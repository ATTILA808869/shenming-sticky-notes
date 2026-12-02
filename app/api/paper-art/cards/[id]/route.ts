import { paperArtCardImage } from "@/lib/paper-art-card-image";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return paperArtCardImage((await params).id, true);
}
