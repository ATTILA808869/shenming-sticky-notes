import { ChevronDown, Link2, Plus } from "lucide-react";
import { maxCarouselSlides } from "@/lib/home-carousel";
import type { CarouselEntry } from "@/lib/home-carousel-data";
import { CarouselSlideForm } from "./CarouselSlideForm";
import { ConfirmDeleteButton } from "./ConfirmDeleteButton";
import { deleteCarouselSlide } from "./carousel-actions";

const statuses: Record<string, string> = {
  saved: "已儲存輪播圖片。", deleted: "已刪除輪播圖片。",
  missing: "找不到這張輪播圖片。", error: "無法變更輪播圖片，請再試一次。"
};

export function HomeCarouselAdmin({ entries, status }: { entries: CarouselEntry[] | null; status?: string }) {
  const nextOrder = Math.min(999, Math.max(0, ...(entries ?? []).map(entry => entry.order)) + 10);
  return (
    <section id="home-carousel" className="temple-card scroll-mt-36 p-4 sm:p-6" aria-labelledby="carousel-admin-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="carousel-admin-title" className="text-2xl font-black">首頁輪播</h2>
        {entries && <p className="text-sm text-neutral-600">顯示 {entries.filter(entry => entry.visible).length} / {entries.length} 張</p>}
      </div>
      {status && Object.hasOwn(statuses, status) && <p role="status" className="mt-2 text-sm">{statuses[status]}</p>}
      {entries ? <div className="mt-3 divide-y divide-orange-100">
        {entries.map(entry => (
          <div key={entry.id} className="grid grid-cols-[minmax(0,1fr)_2.25rem] items-start gap-3">
            <details className="group min-w-0">
              <summary className="grid cursor-pointer list-none grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-3 py-3 [&::-webkit-details-marker]:hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={entry.src} alt="" className="aspect-square w-full rounded border border-orange-100 object-cover" />
                <span className="min-w-0">
                  <strong className="block break-words text-sm">{entry.alt}</strong>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-neutral-600">
                    <span>順序 {entry.order}</span><span>{entry.visible ? "顯示中" : "已隱藏"}</span>
                    {entry.href && <span className="inline-flex items-center gap-1"><Link2 size={13} aria-hidden="true" />有連結</span>}
                  </span>
                </span>
                <ChevronDown size={18} aria-hidden="true" className="text-temple-red group-open:rotate-180" />
              </summary>
              <CarouselSlideForm key={JSON.stringify(entry)} entry={entry} nextOrder={nextOrder} />
            </details>
            <form className="pt-3.5">
              <input type="hidden" name="id" value={entry.id} />
              <ConfirmDeleteButton action={deleteCarouselSlide} name={entry.alt} iconOnly
                description={`確定刪除「${entry.alt}」？這張圖會從首頁和後台清單移除，無法復原。`} />
            </form>
          </div>
        ))}
        {entries.length < maxCarouselSlides && <details className="pt-3">
          <summary className="flex w-fit cursor-pointer list-none items-center gap-2 py-2 text-sm font-semibold text-temple-red [&::-webkit-details-marker]:hidden">
            <Plus size={18} aria-hidden="true" />新增輪播圖片
          </summary>
          <CarouselSlideForm key={entries.length} nextOrder={nextOrder} />
        </details>}
      </div> : <p role="alert" className="mt-3 text-sm text-red-700">暫時無法載入輪播圖片。</p>}
    </section>
  );
}
