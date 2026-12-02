import { getPaperArtEntries } from "@/lib/paper-art";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await getPaperArtEntries(true), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "無法載入紙藝商品與圖卡" }, { status: 503 });
  }
}
