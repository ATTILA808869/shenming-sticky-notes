import { type PaperArtCardCategory } from "@/lib/paper-art-card";
import { savePaperArt } from "./actions";
import { CardCategoryOptions } from "./CardCategoryOptions";
import { CardImageField } from "./CardImageField";

export type SavedCard = {
  id: string;
  name: string;
  image: string;
  published: boolean;
  category?: PaperArtCardCategory;
  widthCm?: number;
};

export function CardEntryForm({ entry }: { entry?: SavedCard }) {
  return (
    <form action={savePaperArt} className="grid gap-3 rounded-lg border border-orange-100 p-4">
      <input type="hidden" name="id" value={entry?.id ?? ""} />
      <input type="hidden" name="kind" value="card" />
      <label className="grid gap-2 text-sm font-semibold">
        圖卡名稱
        <input name="name" className="input" required maxLength={100} defaultValue={entry?.name} />
      </label>
      <CardImageField savedImage={entry?.image} savedWidthCm={entry?.widthCm} buttonLabel={entry ? "儲存變更" : "新增"}>
        <label className="grid gap-2 text-sm font-semibold">
          圖卡分類
          <select name="category" className="input" required={!entry} defaultValue={entry?.category ?? ""}>
            <option value="" disabled={!entry}>{entry ? "尚未分類" : "選擇分類"}</option><CardCategoryOptions />
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" name="published" defaultChecked={entry?.published ?? false} /> 顯示於前台試搭頁
        </label>
      </CardImageField>
    </form>
  );
}
