import { CardImageField } from "./CardImageField";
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
      ) : <CardImageField savedImage={entry?.image} buttonLabel={buttonLabel}>{published}</CardImageField>}
    </form>
  );
}

const messages: Record<string, string> = {
  saved: "已儲存。",
  invalid: "請填寫名稱，並上傳有效的 PNG、WebP 或 JPG 圖卡。",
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
        <div className="grid gap-6 lg:grid-cols-2">
          {(["product", "card"] as const).map(kind => (
            <section key={kind} className="temple-card grid content-start gap-4 p-6">
              <h2 className="text-2xl font-black">{kind === "product" ? "紙藝商品" : "神明便利貼圖卡"}</h2>
              <EntryForm kind={kind} />
              {entries.filter(entry => entry.kind === kind).map(entry => <EntryForm key={entry.id} kind={kind} entry={entry} />)}
            </section>
          ))}
        </div>
      ) : <p role="alert">暫時無法載入紙藝商品與圖卡，請稍後再試。</p>}
    </main>
  );
}
