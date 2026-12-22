import { NextResponse, after } from "next/server";
import { notifyShop } from "@/lib/line-notify";
import { PrintOrderError, createPrintOrder, sameOrigin } from "@/lib/print-orders";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "請從官網的名片下單頁送出。" }, { status: 403 });
  const body = await request.json().catch(() => null);
  try {
    const { token, orderNo, notice } = await createPrintOrder(body);
    after(() => notifyShop(notice).catch(e => console.error(e)));
    return NextResponse.json({ token, orderNo }, { status: 201 });
  } catch (e) {
    if (e instanceof PrintOrderError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(e);
    return NextResponse.json({ error: "訂單沒有建立成功，請稍後再試。" }, { status: 500 });
  }
}
