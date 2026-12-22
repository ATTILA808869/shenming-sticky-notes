import { NextResponse } from "next/server";
import { PrintOrderError, findOrdersByPhone, sameOrigin } from "@/lib/print-orders";
import { formatTwd, isPrintStatus, printStatuses, shippingLabels, type ShippingMethod } from "@/lib/print-shop";

/** Best-effort brake on guessing phone numbers: a few lookups a minute per address. */
const hits = new Map<string, number[]>();
function tooMany(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter(t => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 10;
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "請從官網的查詢頁送出。" }, { status: 403 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (tooMany(ip)) return NextResponse.json({ error: "查詢太頻繁，請一分鐘後再試。" }, { status: 429 });
  const body = await request.json().catch(() => null) as { phone?: unknown } | null;
  try {
    const rows = await findOrdersByPhone(body?.phone);
    return NextResponse.json({ orders: rows.map(o => ({
      orderNo: o.orderNo,
      token: o.token,
      status: o.status,
      statusLabel: isPrintStatus(o.status) ? printStatuses[o.status] : o.status,
      spec: `${o.materialName}・${o.sides === 2 ? "雙面" : "單面"}・${o.quantity} 張`,
      shipping: shippingLabels[o.shippingMethod as ShippingMethod] ?? o.shippingMethod,
      total: formatTwd(o.total),
      reported: Boolean(o.last5),
      createdAt: o.createdAt.toISOString()
    })) });
  } catch (e) {
    if (e instanceof PrintOrderError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(e);
    return NextResponse.json({ error: "查詢失敗，請稍後再試。" }, { status: 500 });
  }
}
