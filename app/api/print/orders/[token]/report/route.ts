import { NextResponse, after } from "next/server";
import { notifyShop } from "@/lib/line-notify";
import { PrintOrderError, reportPayment, sameOrigin } from "@/lib/print-orders";

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "請從官網的付款頁送出。" }, { status: 403 });
  const body = await request.json().catch(() => null) as { last5?: unknown } | null;
  try {
    const notice = await reportPayment((await params).token, body?.last5);
    after(() => notifyShop(notice).catch(e => console.error(e)));
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof PrintOrderError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(e);
    return NextResponse.json({ error: "沒有存到後五碼，請稍後再試。" }, { status: 500 });
  }
}
