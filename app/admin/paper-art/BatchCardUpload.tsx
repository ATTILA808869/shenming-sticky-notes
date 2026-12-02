"use client";

import { FolderUp, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent } from "react";
import { maxPaperArtBatch, type PaperArtCardCategory } from "@/lib/paper-art-card";
import { saveBatchPaperArtCard } from "./actions";
import { cardImageBackground, cardImageMessages, prepareCardUpload, type PreparedCardImage } from "./card-upload";
import { CardCategoryOptions } from "./CardCategoryOptions";

type BatchRow = {
  id: string;
  name: string;
  keepOriginal?: boolean;
  prepared?: PreparedCardImage;
  error?: string;
};

export function BatchCardUpload() {
  const router = useRouter();
  const [rows, setRows] = useState<BatchRow[]>([]);
  const [category, setCategory] = useState<PaperArtCardCategory | "">("");
  const [published, setPublished] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const ready = rows.filter(row => row.prepared);

  function change(id: string, values: Partial<BatchRow>) {
    setRows(current => current.map(row => row.id === id ? { ...row, ...values } : row));
  }

  async function prepare(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (!files.length || busy) return;
    if (files.length + rows.length > maxPaperArtBatch) {
      setMessage(`每批最多 ${maxPaperArtBatch} 張，請減少待處理的圖卡數量。`);
      return;
    }
    const incoming = files.map(file => ({
      id: crypto.randomUUID(),
      name: file.name.replace(/\.[^.]+$/, "").trim().slice(0, 100) || "未命名圖卡"
    }));
    setRows(current => [...current, ...incoming]);
    setBusy(true);
    try {
      let failures = 0;
      for (const [index, file] of files.entries()) {
        setMessage(`正在處理圖片 ${index + 1} / ${files.length}`);
        try {
          change(incoming[index].id, { prepared: await prepareCardUpload(file) });
        } catch (err) {
          failures++;
          change(incoming[index].id, { error: err instanceof Error ? err.message : "圖片處理失敗。" });
        }
      }
      setMessage(`已完成 ${files.length - failures} 張圖片的預覽。` + (failures ? `有 ${failures} 張無法處理。` : ""));
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (busy || !category || !ready.length || ready.some(row => !row.name.trim())) return;
    setBusy(true);
    let saved = 0;
    try {
      for (const [index, row] of ready.entries()) {
        if (!row.prepared) continue;
        setMessage(`正在儲存圖卡 ${index + 1} / ${ready.length}`);
        try {
          const result = await saveBatchPaperArtCard({
            uploadId: row.id, name: row.name, category, published,
            image: row.keepOriginal ? row.prepared.original : row.prepared.processed
          });
          if (result.error) {
            change(row.id, { error: result.error });
            continue;
          }
          saved++;
          setRows(current => current.filter(item => item.id !== row.id));
        } catch {
          change(row.id, { error: "連線中斷，請重試這張圖卡。" });
        }
      }
      setMessage(`${published ? "已上架" : "已存為草稿"} ${saved} 張。` + (saved < ready.length ? `另有 ${ready.length - saved} 張未儲存。` : ""));
      if (saved) router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <fieldset disabled={busy} className="grid min-w-0 gap-3">
      <label className="grid gap-2 text-sm font-semibold">
        選擇多張圖卡
        <input type="file" multiple accept=".png,.jpg,.jpeg,.webp" className="w-full min-w-0" onChange={prepare} />
      </label>
      <p className="text-sm text-neutral-600">每批最多 {maxPaperArtBatch} 張，每張 3 MB 以內。</p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-2 text-sm font-semibold">
          整批分類
          <select className="input" value={category} onChange={event => setCategory(event.target.value as typeof category)}>
            <option value="">選擇分類</option><CardCategoryOptions />
          </select>
        </label>
        <label className="mb-2 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={published} onChange={event => setPublished(event.target.checked)} /> 顯示於前台試搭頁
        </label>
      </div>
      <ul className="divide-y divide-orange-100">
        {rows.map(row => (
          <li key={row.id} className="grid grid-cols-[3.25rem_minmax(0,1fr)_2.25rem] items-start gap-2 py-3 sm:grid-cols-[4rem_minmax(0,1fr)_2.25rem]">
            {row.prepared ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={row.keepOriginal ? row.prepared.original : row.prepared.processed} alt="" className={"aspect-square w-full rounded " + cardImageBackground} />
            ) : <span aria-hidden="true" className="aspect-square rounded bg-orange-50" />}
            <div className="grid min-w-0 gap-1">
              <input aria-label="批量圖卡名稱" value={row.name} maxLength={100} onChange={event => change(row.id, { name: event.target.value })} className="input min-w-0 text-sm" />
              {row.error ? <p className="text-sm text-red-700">{row.error}</p>
                : row.prepared && <p className="text-xs text-neutral-600">{cardImageMessages[row.prepared.status]}</p>}
              {row.prepared?.status === "removed" && <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={row.keepOriginal ?? false} onChange={event => change(row.id, { keepOriginal: event.target.checked })} /> 保留原圖
              </label>}
            </div>
            <button type="button" aria-label={"移除 " + row.name} title="移除圖卡" className="grid h-9 w-9 place-items-center rounded border"
              onClick={() => setRows(current => current.filter(item => item.id !== row.id))}>
              <X size={16} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <p className="text-sm" role="status">{message}</p>
      <button type="button" className="btn-primary w-fit disabled:opacity-50" onClick={save}
        disabled={!category || !ready.length || ready.some(row => !row.name.trim())}>
        <FolderUp size={18} aria-hidden="true" /> {published ? "上架" : "存為草稿"} {ready.length} 張
      </button>
    </fieldset>
  );
}
