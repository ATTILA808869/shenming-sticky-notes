import { BatchCardUpload } from "./BatchCardUpload";
import { CardEntryForm } from "./CardEntryForm";
import { SavedPaperArtCards } from "./SavedPaperArtCards";
import { getPaperArtEntries, paperArtDefaultIds, paperArtModels } from "@/lib/paper-art";
import { requireSiteAdmin } from "@/lib/site-admin";
import { AdminHeader } from "../AdminHeader";
import { ConfirmDeleteButton } from "../ConfirmDeleteButton";
import { deletePaperArt, savePaperArt } from "./actions";

export const metadata = { robots: { index: false, follow: false } };

type Product = Extract<Awaited<ReturnType<typeof getPaperArtEntries>>[number], { kind: "product" }>;

function ProductForm({ entry }: { entry?: Product }) {
  return (
    <form action={savePaperArt} className="grid gap-3 rounded-lg border border-orange-100 p-4">
      <input type="hidden" name="id" value={entry?.id ?? ""} />
      <input type="hidden" name="kind" value="product" />
      <label className="grid gap-2 text-sm font-semibold">
        商品名稱
        <input name="name" className="input" required maxLength={100} defaultValue={entry?.name} />
      </label>
      <label className="grid gap-2 text-sm font-semibold">
        3D 胚體
        <select name="model" className="input" defaultValue={entry?.model ?? 0}>
          {paperArtModels.map((name, i) => <option key={name} value={i}>{name}</option>)}
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" name="published" defaultChecked={entry?.published ?? false} /> 顯示於前台試搭頁
      </label>
      <div className="flex flex-wrap gap-2">
        <button className="btn-primary w-fit">{entry ? "儲存變更" : "新增"}</button>
        {entry && !paperArtDefaultIds.some(id => id === entry.id) && (
          <ConfirmDeleteButton action={deletePaperArt} name={entry.name} />
        )}
      </div>
    </form>
  );
}

const messages: Record<string, string> = {
  saved: "已儲存。",
  deleted: "已刪除，前台試搭頁不再顯示。",
  "not-found": "找不到可刪除的項目，請重新整理後再試。",
  "delete-error": "無法刪除，請稍後再試。",
  invalid: "請確認名稱、圖卡分類、圖片格式及尺寸。",
  reclassified: "已更新所選圖卡的分類，上架狀態不變。",
  "invalid-category": "請選擇有效的圖卡和分類。",
  error: "儲存失敗，請稍後再試。"
};

export default async function PaperArtAdmin({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireSiteAdmin("paper-art");
  const { status } = await searchParams;
  const entries = await getPaperArtEntries(false).catch(() => null);

  return (
    <main className="container grid gap-6 py-10">
      <AdminHeader section="paper-art" />
      {status && Object.hasOwn(messages, status) && <p role="status">{messages[status]}</p>}
      {entries ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
          <section className="temple-card grid min-w-0 content-start gap-4 p-4 sm:p-6">
            <h2 className="text-2xl font-black">紙藝商品</h2>
            <ProductForm />
            {entries.filter(entry => entry.kind === "product").map(entry => <ProductForm key={entry.id} entry={entry} />)}
          </section>
          <section className="temple-card grid min-w-0 content-start gap-4 p-4 sm:p-6">
            <h2 className="text-2xl font-black">神明便利貼圖卡</h2>
            <details className="rounded-lg border border-orange-100 p-4">
              <summary className="cursor-pointer font-semibold">新增單張圖卡</summary>
              <CardEntryForm />
            </details>
            <details className="rounded-lg border border-orange-100 p-4 [&[open]>summary]:mb-3">
              <summary className="cursor-pointer font-semibold">批量上架圖卡</summary>
              <BatchCardUpload />
            </details>
            <SavedPaperArtCards cards={entries.filter(entry => entry.kind === "card")} />
          </section>
        </div>
      ) : <p role="alert">暫時無法載入紙藝商品與圖卡，請稍後再試。</p>}
    </main>
  );
}
