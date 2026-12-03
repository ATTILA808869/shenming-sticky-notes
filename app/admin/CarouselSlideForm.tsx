"use client";

import { useActionState, useId, useState, type ChangeEvent } from "react";
import { Trash2, Upload } from "lucide-react";
import type { CarouselEntry } from "@/lib/home-carousel-data";
import { deleteCarouselSlide, saveCarouselSlide } from "./carousel-actions";

export function CarouselSlideForm({ entry, nextOrder }: { entry?: CarouselEntry; nextOrder: number }) {
  const [alt, setAlt] = useState(entry?.alt ?? "");
  const [href, setHref] = useState(entry?.href ?? "");
  const [order, setOrder] = useState(String(entry?.order ?? nextOrder));
  const [visible, setVisible] = useState(entry?.visible ?? true);
  const [image, setImage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [error, save, saving] = useActionState(saveCarouselSlide, "");
  const uploadId = useId();
  const src = image || entry?.src;

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    setUploading(true);
    setUploadError("");
    try {
      const body = new FormData();
      body.set("file", file);
      body.set("purpose", "home-carousel");
      const response = await fetch("/admin/upload", { method: "POST", body });
      const result = await response.json() as { url?: string; error?: string };
      if (!response.ok || !result.url) throw new Error(result.error || "無法上傳輪播圖片。");
      setImage(result.url);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "無法上傳輪播圖片。");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form action={save} className="grid min-w-0 gap-4 pb-4 pt-2 sm:grid-cols-[9rem_minmax(0,1fr)]">
      <input type="hidden" name="id" value={entry?.id ?? ""} />
      <input type="hidden" name="image" value={image} />
      <div className="grid min-w-0 content-start gap-2">
        <div className="grid aspect-square w-36 max-w-full place-items-center overflow-hidden rounded-md border border-orange-100 bg-orange-50/60">
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="輪播圖片預覽" className="h-full w-full object-cover" />
          ) : <span className="text-sm text-neutral-600">尚無圖片</span>}
        </div>
        <input id={uploadId} type="file" accept=".png,.jpg,.jpeg,.webp" disabled={uploading || saving}
          className="peer sr-only" onChange={upload} />
        <label htmlFor={uploadId} className="btn-secondary w-fit cursor-pointer peer-focus-visible:ring-2 peer-focus-visible:ring-temple-red">
          <Upload size={16} aria-hidden="true" />{uploading ? "處理中…" : src ? "替換圖片" : "上傳圖片"}
        </label>
      </div>
      <div className="grid min-w-0 content-start gap-3">
        <label className="grid gap-1.5 text-sm font-semibold">
          圖片說明
          <input name="alt" className="input" required maxLength={120} value={alt} onChange={event => setAlt(event.currentTarget.value)} />
        </label>
        <label className="grid gap-1.5 text-sm font-semibold">
          點擊前往網址（選填）
          <input name="href" inputMode="url" className="input" maxLength={2048} value={href} onChange={event => setHref(event.currentTarget.value)}
            placeholder="/paper-art 或 https://…" />
        </label>
        <div className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1.5 text-sm font-semibold">
            顯示順序
            <input name="order" type="number" required min={1} max={999} step={1} className="input max-w-24" value={order}
              onChange={event => setOrder(event.currentTarget.value)} />
          </label>
          <label className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <input name="visible" type="checkbox" checked={visible} onChange={event => setVisible(event.currentTarget.checked)} /> 顯示在首頁
          </label>
        </div>
        {(uploadError || error) && <p role="alert" className="text-sm text-red-700">{uploadError || error}</p>}
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary disabled:opacity-50" disabled={!src || uploading || saving}>
            {saving ? "儲存中…" : entry ? "儲存輪播" : "新增輪播圖片"}
          </button>
          {entry && !entry.isDefault && <button type="submit" formAction={deleteCarouselSlide} formNoValidate
            className="btn-secondary text-temple-red" disabled={saving || uploading}
            onClick={event => { if (!window.confirm(`刪除「${entry.alt}」？`)) event.preventDefault(); }}>
            <Trash2 size={16} aria-hidden="true" />刪除
          </button>}
        </div>
      </div>
    </form>
  );
}
