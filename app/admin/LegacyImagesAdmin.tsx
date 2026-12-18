import { Download, RotateCcw } from "lucide-react";
import { migrateLegacyImagesAction } from "./legacy-images/actions";
import { LegacyRestoreForm } from "./LegacyRestoreForm";
import { SaveButton } from "./SaveButton";
import { SaveNotice } from "./SaveNotice";

type Summary = { fields: number; images: number; bytes: number } | null;
type Status = { legacy?: string; moved?: string; failed?: string; remaining?: string; restored?: string; total?: string };

function message({ legacy, moved, failed, remaining, restored, total }: Status): [string, boolean] | null {
  switch (legacy) {
    case "moved": return [`本次搬移 ${moved ?? 0} 筆${Number(failed) ? `，${failed} 筆失敗（維持原樣）` : ""}。${Number(remaining) ? `還剩 ${remaining} 筆，請再按一次「開始搬移」。` : "全部搬移完成。"}`, !Number(failed)];
    case "restored": return [`已依備份還原 ${restored ?? 0} 筆。`, true];
    case "restore-partial": return [`已還原 ${restored ?? 0} / ${total ?? "?"} 筆，其餘的找不到或沒有改到，請再試一次。`, false];
    case "need-backup": return ["請先下載備份，並勾選「我已下載備份」再搬移。", false];
    case "bad-backup": return ["這不是本網站的舊圖片備份檔，沒有做任何更動。", false];
    case "error": return ["處理失敗，資料沒有更動，請稍後再試。", false];
    default: return null;
  }
}

const mb = (bytes: number) => (bytes / 1_000_000).toFixed(1) + " MB";

export function LegacyImagesAdmin({ summary, status }: { summary: Summary; status: Status }) {
  const notice = message(status);
  return (
    <section id="legacy-images" className="temple-card scroll-mt-36 p-6">
      <h2 className="text-2xl font-black">舊圖片搬移</h2>
      <p className="mt-2 text-sm leading-6 text-neutral-600">
        較早上傳的圖片是存成一長串文字，會拖慢頁面。這裡會把商品分類、文章封面、首頁／關於／聯絡與商品的舊圖片，
        一筆一筆轉存成圖片檔（/media/…）。首頁輪播與紙藝圖卡不受影響。
      </p>
      {notice && <div className="mt-3"><SaveNotice key={JSON.stringify(status)} message={notice[0]} ok={notice[1]} /></div>}
      <p className="mt-4 text-lg font-bold">
        {summary === null ? "目前無法讀取資料庫。" : summary.fields
          ? `還有 ${summary.fields} 筆、共 ${summary.images} 張舊圖片（約 ${mb(summary.bytes)}）。`
          : "沒有需要搬移的舊圖片。"}
      </p>
      {!!summary?.fields && <ol className="mt-4 grid gap-4 md:grid-cols-2">
        <li className="grid content-start gap-2 rounded-lg border border-orange-100 p-4">
          <strong>步驟 1：下載備份</strong>
          <span className="text-sm text-neutral-600">備份檔記下每一筆的原始內容，需要時可以在下方還原。</span>
          <a className="btn-secondary w-fit" href="/admin/legacy-images/backup" download><Download size={16} aria-hidden="true" />下載備份</a>
        </li>
        <li className="rounded-lg border border-orange-100 p-4">
          <form action={migrateLegacyImagesAction} className="grid content-start gap-2">
            <strong>步驟 2：開始搬移</strong>
            <span className="text-sm text-neutral-600">每筆圖片存好並確認讀得到後才會改網址；失敗的那筆維持原樣。筆數多時可能要按幾次。</span>
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="backedUp" required /> 我已下載備份</label>
            <SaveButton>開始搬移</SaveButton>
          </form>
        </li>
      </ol>}
      <details className="mt-4 rounded-lg border border-orange-100 p-4">
        <summary className="cursor-pointer font-semibold"><RotateCcw size={15} aria-hidden="true" className="mr-1 inline" />用備份檔還原</summary>
        <LegacyRestoreForm />
      </details>
    </section>
  );
}
