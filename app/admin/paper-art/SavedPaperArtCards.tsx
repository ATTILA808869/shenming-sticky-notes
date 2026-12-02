"use client";

import { useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { maxPaperArtReclassify, paperArtCardCategoryLabels, type PaperArtCardCategory } from "@/lib/paper-art-card";
import { reclassifyPaperArtCards } from "./actions";
import { cardImageBackground } from "./card-upload";
import { CardCategoryOptions } from "./CardCategoryOptions";

type Card = {
  id: string;
  name: string;
  image: string;
  published: boolean;
  category?: PaperArtCardCategory;
  editor: ReactNode;
};

function ReclassifyButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return <button className="btn-primary disabled:opacity-50" disabled={disabled || pending}>
    {pending ? "更新中…" : "批量更新分類"}
  </button>;
}

export function SavedPaperArtCards({ cards }: { cards: Card[] }) {
  const [filter, setFilter] = useState("");
  const [target, setTarget] = useState("");
  const [selection, setSelection] = useState<string[]>([]);
  const visible = cards.filter(card => !filter || (card.category ?? "uncategorized") === filter);
  const selected = selection.filter(id => cards.some(card => card.id === id));
  const allSelected = visible.length > 0 && visible.every(card => selected.includes(card.id));
  const withinLimit = selected.length <= maxPaperArtReclassify;

  function toggleVisible() {
    const ids = visible.map(card => card.id);
    setSelection(allSelected ? selected.filter(id => !ids.includes(id)) : [...new Set([...selected, ...ids])]);
  }

  return (
    <section className="grid gap-3 min-w-0">
      <h3 className="text-lg font-bold">已儲存圖卡</h3>
      {cards.length > 0 && <>
        <div className="flex flex-wrap items-end gap-3">
          <label className="grid gap-2 text-sm font-semibold">
            篩選圖卡分類
            <select className="input" value={filter} onChange={event => setFilter(event.target.value)}>
              <option value="">全部</option><CardCategoryOptions /><option value="uncategorized">尚未分類</option>
            </select>
          </label>
          <label className="mb-2 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={allSelected} disabled={!visible.length} onChange={toggleVisible} /> 全選目前清單
          </label>
        </div>
        <form action={reclassifyPaperArtCards} className="flex flex-wrap items-end gap-3 border-y border-orange-100 py-3">
          {withinLimit && selected.map(id => <input key={id} type="hidden" name="cardId" value={id} />)}
          <label className="grid gap-2 text-sm font-semibold">
            改成分類
            <select className="input" name="category" value={target} onChange={event => setTarget(event.target.value)} required>
              <option value="">選擇分類</option><CardCategoryOptions />
            </select>
          </label>
          <ReclassifyButton disabled={!selected.length || !target || !withinLimit} />
          <span className="mb-2 text-sm" aria-live="polite">已選 {selected.length} 張</span>
          {selected.length > 0 && <button type="button" className="btn-secondary" onClick={() => setSelection([])}>清除選取</button>}
          {!withinLimit && <p className="w-full text-sm text-red-700">一次最多改 {maxPaperArtReclassify} 張，請縮小選取範圍。</p>}
        </form>
        <ul className="grid gap-2">
          {visible.map(card => (
            <li key={card.id} className="rounded-md border border-orange-100 p-3">
              <label className="grid cursor-pointer grid-cols-[auto_3rem_minmax(0,1fr)] items-center gap-3">
                <input type="checkbox" aria-label={"選取 " + card.name} checked={selected.includes(card.id)} onChange={event => setSelection(event.target.checked
                  ? [...selected, card.id] : selected.filter(id => id !== card.id))} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={card.image} loading="lazy" alt="" className={"h-12 w-12 rounded " + cardImageBackground} />
                <span className="min-w-0">
                  <strong className="block break-words text-sm">{card.name}</strong>
                  <span className="block text-xs text-neutral-600">
                    {card.category ? paperArtCardCategoryLabels[card.category] : "尚未分類"} · {card.published ? "已上架" : "草稿"}
                  </span>
                </span>
              </label>
              <details className="mt-2">
                <summary className="w-fit cursor-pointer text-sm text-temple-red">編輯圖卡</summary>
                {card.editor}
              </details>
            </li>
          ))}
        </ul>
      </>}
      {!visible.length && <p className="text-sm text-neutral-600">{cards.length ? "此分類沒有圖卡。" : "目前尚未儲存圖卡。"}</p>}
    </section>
  );
}
