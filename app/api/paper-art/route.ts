import { getPaperArtEntries } from "@/lib/paper-art";
import { getMaterialCatalog } from "@/lib/paper-art-materials";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const [base,{categories,accessories}]=await Promise.all([getPaperArtEntries(true),getMaterialCatalog()]);
    const entries=[...base,...accessories];
    return Response.json(new URL(request.url).searchParams.get("catalog")==="1"?{entries,categories}:entries, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "無法載入紙藝商品與圖卡" }, { status: 503 });
  }
}
