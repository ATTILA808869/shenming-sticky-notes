import { CardImageField } from "./CardImageField";
import { BatchCardUpload } from "./BatchCardUpload";
import { CardCategoryOptions } from "./CardCategoryOptions";
import { SavedPaperArtCards } from "./SavedPaperArtCards";
import { getPaperArtEntries, paperArtModels } from "@/lib/paper-art";
import { requireSiteAdmin } from "@/lib/site-admin";
import { AdminHeader } from "../AdminHeader";
import { savePaperArt } from "./actions";

export const metadata = { robots: { index: false, follow: false } };

type Entry = Awaited<ReturnType<typeof getPaperArtEntries>>[number];

function EntryForm({ kind, entry }: { kind: Entry["kind"]; entry?: Entry }) {
  const published = <label className="flex items-center gap-2 text-sm font-semibold">
    <input type="checkbox" name="published" defaultChecked={entry?.published ?? false} /> 顯示於前台試搭頁
  </label>;
  const buttonLabel = entry ? "儲存變更" : "新增";
  return (
    <form action={savePaperArt} className="grid gap-3 rounded-lg border border-orange-100 p-4">
      <input type="hidden" name="id" value={entry?.id ?? ""} />
      <input type="hidden" name="kind" value={kind} />
      <label className="grid gap-2 text-sm font-semibold">
        {kind === "product" ? "商品名稱" : "圖卡名稱"}
        <input name="name" className="input" required maxLength={100} defaultValue={entry?.name} />
      </label>
      {kind === "product" ? (
        <>
          <label className="grid gap-2 text-sm font-semibold">
            3D 胚體
            <select name="model" className="input" defaultValue={entry?.kind === "product" ? entry.model : 0}>
              {paperArtModels.map((name, i) => <option key={name} value={i}>{name}</option>)}
            </select>
          </label>
          {published}
          <button className="btn-primary w-fit">{buttonLabel}</button>
        </>
      ) : <CardImageField savedImage={entry?.image} buttonLabel={buttonLabel}>
        <label className="grid gap-2 text-sm font-semibold">
          圖卡分類
          <select name="category" className="input" required={!entry} defaultValue={entry?.kind === "card" ? entry.category ?? "" : ""}>
            <option value="" disabled={!entry}>{entry ? "尚未分類" : "選擇分類"}</option><CardCategoryOptions />
          </select>
        </label>
        {published}
      </CardImageField>}
    </form>
  );
}

const messages: Record<string, string> = {
  saved: "已儲存。",
  invalid: "請確認名稱、圖卡分類及圖片格式。",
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
            <EntryForm kind="product" />
            {entries.filter(entry => entry.kind === "product").map(entry => <EntryForm key={entry.id} kind="product" entry={entry} />)}
          </section>
          <section className="temple-card grid min-w-0 content-start gap-4 p-4 sm:p-6">
            <h2 className="text-2xl font-black">神明便利貼圖卡</h2>
            <details className="rounded-lg border border-orange-100 p-4">
              <summary className="cursor-pointer font-semibold">新增單張圖卡</summary>
              <EntryForm kind="card" />
            </details>
            <details className="rounded-lg border border-orange-100 p-4" open>
              <summary className="mb-3 cursor-pointer font-semibold">批量上架圖卡</summary>
              <BatchCardUpload />
            </details>
            <SavedPaperArtCards cards={entries.filter(entry => entry.kind === "card").map(entry => ({
              ...entry,
              editor: <EntryForm key={entry.id + ":" + (entry.category ?? "")} kind="card" entry={entry} />
            }))} />
          </section>
        </div>
      ) : <p role="alert">暫時無法載入紙藝商品與圖卡，請稍後再試。</p>}
    </main>
  );
}
