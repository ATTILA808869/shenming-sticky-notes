import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageIntro } from "@/components/BrandContent";
import { PrintPayment } from "@/components/PrintPayment";
import { getOrderByToken } from "@/lib/print-orders";
import { formatTwd, printStatuses, isPrintStatus, shippingLabels, type ShippingMethod } from "@/lib/print-shop";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "名片訂單付款", robots: { index: false, follow: false } };

export default async function PrintOrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(token)) notFound();
  const order = await getOrderByToken(token);
  if (!order) notFound();
  const shipping = shippingLabels[order.shippingMethod as ShippingMethod] ?? order.shippingMethod;
  return <main className="container brand-page">
    <PageIntro title="訂單已建立" subtitle="請依下方資訊轉帳，轉帳後填寫帳戶後五碼按「通知店家」就完成了。之後也可以在「查詢訂單」輸入電話查看進度。" parent={{ label: "名片印刷", href: "/print" }} />
    <section className="print-step">
      <h2>訂單內容</h2>
      <dl className="print-dl">
        <dt>訂單編號</dt><dd className="font-bold">{order.orderNo}</dd>
        <dt>狀態</dt><dd>{isPrintStatus(order.status) ? printStatuses[order.status] : order.status}</dd>
        <dt>規格</dt><dd>{order.materialName}・{order.sides === 2 ? "雙面" : "單面"}・{order.quantity} 張</dd>
        <dt>印刷費</dt><dd>{formatTwd(order.price)}</dd>
        <dt>{shipping}</dt><dd>{formatTwd(order.shippingFee)}</dd>
        <dt>應付金額</dt><dd className="print-total">{formatTwd(order.total)}</dd>
      </dl>
    </section>
    {order.status === "CANCELLED"
      ? <p className="print-error">這筆訂單已取消。有問題請聯絡官方 LINE。</p>
      : <PrintPayment token={token} orderNo={order.orderNo} total={order.total} savedLast5={order.last5 ?? ""} />}
    <p className="print-track-link"><Link href="/print/track">查詢訂單進度 →</Link></p>
  </main>;
}
