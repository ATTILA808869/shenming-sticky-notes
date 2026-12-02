import { getPaperArtEntries } from "@/lib/paper-art";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const entries = await getPaperArtEntries(true);
    return Response.json(entries.map(entry => entry.kind === "card" && entry.image.startsWith("data:")
      ? { ...entry, image: "/api/paper-art/cards/" + encodeURIComponent(entry.id) }
      : entry), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "無法載入紙藝商品與圖卡" }, { status: 503 });
  }
}
