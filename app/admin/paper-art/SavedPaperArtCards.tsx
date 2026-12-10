"use client";

import { ChevronLeft, ChevronRight, Pencil, Search, X } from "lucide-react";
import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { maxPaperArtReclassify } from "@/lib/paper-art-card";
import { cardPageSizes, getPaperArtCardPage, type CardCategoryFilter, type CardPageSize } from "@/lib/paper-art-card-list";
import { deletePaperArt, reclassifyPaperArtCards } from "./actions";
import { ConfirmDeleteButton } from "../ConfirmDeleteButton";
import { cardImageBackground } from "./card-upload";
import { CardCategoryOptions, useMaterialCategories } from "./CardCategoryOptions";
import { CardEntryForm, type SavedCard } from "./CardEntryForm";

function ReclassifyButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return <button className="btn-primary disabled:opacity-50" disabled={disabled || pending}>
    {pending ? "更新中…" : "批量更新分類"}
  </button>;
}

function CardPagination({ current, pages, onPage, label }: {
  current: number;
  pages: number;
  onPage: (page: number) => void;
  label: string;
}) {
  if (pages < 2) return null;
  const start = Math.min(Math.max(1, current - 2), Math.max(1, pages - 4));
  const buttons = Array.from({ length: Math.min(5, pages) }, (_, i) => start + i);
  const style = "grid h-9 min-w-9 place-items-center rounded-md border px-2 text-sm disabled:opacity-40";
  return (
    <nav className="flex flex-wrap items-center gap-1.5" aria-label={label}>
      <button type="button" className={style} disabled={current === 1} onClick={() => onPage(current - 1)} aria-label="上一頁" title="上一頁">
        <ChevronLeft size={17} aria-hidden="true" />
      </button>
      {buttons.map(page => (
        <button key={page} type="button" className={style + (page === current
          ? " border-temple-red bg-temple-red text-white" : " border-orange-100 hover:bg-orange-50")}
          aria-label={`第 ${page} 頁`} aria-current={page === current ? "page" : undefined} onClick={() => onPage(page)}>{page}</button>
      ))}
      <button type="button" className={style} disabled={current === pages} onClick={() => onPage(current + 1)} aria-label="下一頁" title="下一頁">
        <ChevronRight size={17} aria-hidden="true" />
      </button>
    </nav>
  );
}

export function SavedPaperArtCards({ cards }: { cards: SavedCard[] }) {
  const labels=new Map(useMaterialCategories().map(c=>[c.id,c.name]));
  const [filter, setFilter] = useState<CardCategoryFilter>("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState<CardPageSize>(20);
  const [target, setTarget] = useState("");
  const [selection, setSelection] = useState<string[]>([]);
  const [editing, setEditing] = useState<string>();
  const listTop = useRef<HTMLDivElement>(null);
  const { cards: visible, total, current, pages, offset } = getPaperArtCardPage(cards, { category: filter, query, page, size });
  const cardIds = new Set(cards.map(card => card.id));
  const selected = selection.filter(id => cardIds.has(id));
  const checked = new Set(selected);
  const selectedHere = visible.filter(card => checked.has(card.id)).length;
  const allSelected = visible.length > 0 && selectedHere === visible.length;
  const withinLimit = selected.length <= maxPaperArtReclassify;

  function toggleVisible() {
    const ids = new Set(visible.map(card => card.id));
    setSelection(allSelected ? selected.filter(id => !ids.has(id)) : [...new Set([...selected, ...ids])]);
  }

  function switchPage(next: number, scroll = false) {
    if (next === current) return;
    setEditing(undefined);
    setPage(next);
    if (scroll) listTop.current?.scrollIntoView({ block: "start" });
  }

  return (
    <section className="grid gap-3 min-w-0">
      <h3 className="text-lg font-bold">已儲存圖卡</h3>
      {cards.length > 0 && <>
        <div className="flex flex-wrap items-end gap-3">
          <label className="grid min-w-[10rem] flex-1 gap-2 text-sm font-semibold">
            搜尋圖卡名稱
            <span className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" size={16} aria-hidden="true" />
              <input type="search" className="input w-full pl-9" placeholder="例如：三太子" value={query} maxLength={100}
                onChange={event => { setQuery(event.target.value); setPage(1); setEditing(undefined); }} />
            </span>
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            篩選圖卡分類
            <select className="input" value={filter} onChange={event => {
              setFilter(event.target.value as CardCategoryFilter); setPage(1); setEditing(undefined);
            }}>
              <option value="">全部</option><CardCategoryOptions /><option value="uncategorized">尚未分類</option>
            </select>
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            每頁張數
            <select className="input" value={size} onChange={event => {
              setSize(Number(event.target.value) as CardPageSize); setPage(1); setEditing(undefined);
            }}>
              {cardPageSizes.map(value => <option key={value} value={value}>{value} 張</option>)}
            </select>
          </label>
        </div>
        <form action={reclassifyPaperArtCards} className="flex flex-wrap items-end gap-3 border-y border-orange-100 py-2">
          {withinLimit && selected.map(id => <input key={id} type="hidden" name="cardId" value={id} />)}
          <label className="grid gap-2 text-sm font-semibold">
            改成分類
            <select className="input" name="category" value={target} onChange={event => setTarget(event.target.value)} required>
              <option value="">選擇分類</option><CardCategoryOptions />
            </select>
          </label>
          <ReclassifyButton disabled={!selected.length || !target || !withinLimit} />
          <span className="mb-2 text-sm" aria-live="polite">已選 {selected.length} 張{selected.length > 0 && `（本頁 ${selectedHere} 張）`}</span>
          {selected.length > 0 && <button type="button" className="btn-secondary" onClick={() => setSelection([])}>清除選取</button>}
          {!withinLimit && <p className="w-full text-sm text-red-700">一次最多改 {maxPaperArtReclassify} 張，請縮小選取範圍。</p>}
        </form>
        <div ref={listTop} className="flex scroll-mt-24 flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={allSelected} disabled={!visible.length}
                ref={element => { if (element) element.indeterminate = selectedHere > 0 && !allSelected; }}
                onChange={toggleVisible} /> 全選本頁
            </label>
            <span className="text-neutral-600" role="status">
              {total ? `第 ${current} / ${pages} 頁 · ${offset + 1}–${offset + visible.length} 張，共 ${total} 張` : "共 0 張"}
            </span>
          </div>
          <CardPagination current={current} pages={pages} onPage={switchPage} label="圖卡分頁" />
        </div>
        <ul className="divide-y divide-orange-100 rounded-md border border-orange-100">
          {visible.map(card => (
            <li key={card.id} className="px-3 py-2">
              <div className="grid grid-cols-[minmax(0,1fr)_2.25rem_2.25rem] items-center gap-2">
                <label className="grid cursor-pointer grid-cols-[auto_2.5rem_minmax(0,1fr)] items-center gap-2.5">
                  <input type="checkbox" aria-label={"選取 " + card.name} checked={checked.has(card.id)} onChange={event => setSelection(event.target.checked
                    ? [...selected, card.id] : selected.filter(id => id !== card.id))} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={card.image} loading="lazy" alt="" className={"h-10 w-10 rounded " + cardImageBackground} />
                  <span className="min-w-0">
                    <strong className="block break-words text-sm">{card.name}</strong>
                    <span className="block text-xs text-neutral-600">
                      {labels.get(card.category??"") ?? "尚未分類"} · {card.published ? "已上架" : "草稿"}
                      {card.widthCm !== undefined && ` · ${card.widthCm} cm`}
                    </span>
                  </span>
                </label>
                <button type="button" className="grid h-9 w-9 place-items-center rounded border border-orange-100 text-temple-red hover:bg-orange-50"
                  title={editing === card.id ? "關閉編輯" : "編輯圖卡"} aria-label={(editing === card.id ? "關閉編輯 " : "編輯 ") + card.name}
                  aria-expanded={editing === card.id} onClick={() => setEditing(editing === card.id ? undefined : card.id)}>
                  {editing === card.id ? <X size={16} aria-hidden="true" /> : <Pencil size={16} aria-hidden="true" />}
                </button>
                <form>
                  <input type="hidden" name="id" value={card.id} />
                  <input type="hidden" name="kind" value="card" />
                  <ConfirmDeleteButton action={deletePaperArt} name={card.name} iconOnly />
                </form>
              </div>
              {editing === card.id && <div className="mt-2">
                <CardEntryForm key={card.id + ":" + card.name + ":" + (card.category ?? "") + ":" + card.published + ":" + (card.widthCm ?? "")} entry={card} />
              </div>}
            </li>
          ))}
        </ul>
        <CardPagination current={current} pages={pages} onPage={next => switchPage(next, true)} label="清單底部分頁" />
      </>}
      {!visible.length && <div className="flex flex-wrap items-center gap-2 text-sm text-neutral-600">
        <p>{cards.length ? "找不到符合條件的圖卡。" : "目前尚未儲存圖卡。"}</p>
        {cards.length > 0 && (query || filter) && (
          <button type="button" className="btn-secondary"
            onClick={() => { setQuery(""); setFilter(""); setPage(1); setEditing(undefined); }}>清除篩選</button>
        )}
      </div>}
    </section>
  );
}
