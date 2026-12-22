import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/BrandContent";
import { PrintOrderForm } from "@/components/PrintOrderForm";
import { getPrintPricing } from "@/lib/print-orders";
import { defaultPricing } from "@/lib/print-shop";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "名片印刷", path: "/print",
  description: "上傳自己的名片圖檔，選材質和數量就能下單，轉帳付款後透過官方 LINE 通知我們。" });

export const dynamic = "force-dynamic";

export default async function PrintPage() {
  const pricing = await getPrintPricing().catch(() => defaultPricing);
  return <main className="container brand-page">
    <PageIntro title="名片印刷" subtitle="上傳自己設計好的名片圖檔，選好材質和數量就能下單。轉帳後填寫帳戶後五碼，再透過官方 LINE 通知我們。" />
    <p className="print-track-link">已經下過單？<Link href="/print/track">輸入電話查詢訂單進度 →</Link></p>
    <PrintOrderForm pricing={pricing} />
  </main>;
}
