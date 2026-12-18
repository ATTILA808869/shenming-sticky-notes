"use client";

import { useState } from "react";
import { parseLegacyBackup } from "@/lib/legacy-image-text";
import { finishLegacyRestore, restoreLegacyItemAction } from "./legacy-images/actions";

/** Reads the backup in the browser and restores it one field per request. */
export function LegacyRestoreForm() {
  const [state, setState] = useState<{ busy: boolean; text: string; error: boolean }>({ busy: false, text: "", error: false });
  async function restore(file: File) {
    const backup = parseLegacyBackup(await file.text());
    if (!backup) return setState({ busy: false, text: "這不是本網站的舊圖片備份檔，沒有做任何更動。", error: true });
    if (!window.confirm(`備份裡有 ${backup.items.length} 筆，確定全部改回搬移前的內容？`)) return;
    let restored = 0;
    for (const [i, item] of backup.items.entries()) {
      setState({ busy: true, text: `還原中… ${i + 1} / ${backup.items.length}`, error: false });
      const result = await restoreLegacyItemAction(item).catch(() => ({ ok: false }));
      if (result.ok) restored++;
    }
    await finishLegacyRestore(restored, backup.items.length);
  }
  return <div className="mt-3 grid gap-2">
    <span className="text-sm text-neutral-600">選擇先前下載的備份檔，備份裡的每一筆都會改回搬移前的內容。</span>
    <input type="file" accept="application/json,.json" disabled={state.busy} className="text-sm"
      onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) void restore(file); }} />
    {state.text && <p role={state.error ? "alert" : "status"} className={state.error ? "text-sm text-red-700" : "text-sm"}>{state.text}</p>}
  </div>;
}
