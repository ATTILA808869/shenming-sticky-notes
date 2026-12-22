import { NextResponse } from "next/server";
import { PrintOrderError, sameOrigin, storePrintFile } from "@/lib/print-orders";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "請從官網的名片下單頁上傳。" }, { status: 403 });
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "圖檔沒有完整送達，請再試一次。" }, { status: 400 });
  try {
    return NextResponse.json(await storePrintFile(file, String(form?.get("side") ?? "")));
  } catch (e) {
    if (e instanceof PrintOrderError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(e);
    return NextResponse.json({ error: "圖檔沒有存進網站，請稍後再試。" }, { status: 500 });
  }
}
