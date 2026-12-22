import type { Metadata } from "next";
import { PageIntro } from "@/components/BrandContent";
import { PrintOrderLookup } from "@/components/PrintOrderLookup";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "查詢名片訂單", path: "/print/track",
  description: "輸入下單時填的電話，查看名片訂單目前的進度。" });

export default function PrintTrackPage() {
  return <main className="container brand-page">
    <PageIntro title="查詢名片訂單" subtitle="輸入下單時填的收件人電話，就能看到訂單目前的進度。" parent={{ label: "名片印刷", href: "/print" }} />
    <PrintOrderLookup />
  </main>;
}
