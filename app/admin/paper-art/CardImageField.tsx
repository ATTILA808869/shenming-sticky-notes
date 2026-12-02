"use client";

import { useState, type ChangeEvent, type ReactNode } from "react";
import { ImagePlus } from "lucide-react";

type PreparedImage = {
  original: string;
  processed: string;
  status: "transparent" | "removed" | "unchanged";
};

const messages: Record<PreparedImage["status"], string> = {
  transparent: "原圖已有透明背景，保留原本的透明效果。",
  removed: "已自動去背，請確認預覽再儲存。",
  unchanged: "未能可靠辨識背景，已保留原圖。可改用已去背的 PNG。"
};

export function CardImageField({ savedImage, buttonLabel, children }: {
  savedImage?: string;
  buttonLabel: string;
  children: ReactNode;
}) {
  const [result, setResult] = useState<PreparedImage>();
  const [keepOriginal, setKeepOriginal] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const chosen = result ? (keepOriginal ? result.original : result.processed) : "";

  async function prepare(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    setResult(undefined);
    setError("");
    if (file.size > 3 * 1024 * 1024) {
      setError("圖卡必須在 3 MB 以內。");
      return;
    }
    setPending(true);
    try {
      const response = await fetch("/admin/paper-art/process", {
        method: "POST",
        headers: { "Content-Type": file.type || "application/octet-stream" },
        body: file
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "圖片處理失敗。");
      setResult(data);
      setKeepOriginal(false);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "圖片處理失敗，請再試一次。");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <input type="hidden" name="image" value={chosen} />
      <label className="grid gap-2 text-sm font-semibold">
        <span className="flex items-center gap-2"><ImagePlus size={18} aria-hidden="true" /> 選擇圖卡圖片</span>
        <input type="file" accept=".png,.jpg,.jpeg,.webp" className="min-w-0" onChange={prepare} disabled={pending} />
      </label>
      {(chosen || savedImage) && (
        // Originals and previews can be local data URLs.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={chosen || savedImage} alt={chosen ? "新圖卡預覽" : "已儲存圖卡"}
          className="h-32 w-32 rounded border object-contain [background:repeating-conic-gradient(#f1f1f1_0%_25%,#fff_0%_50%)_0_0/16px_16px]" />
      )}
      {result?.status === "removed" && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={keepOriginal} onChange={event => setKeepOriginal(event.target.checked)} /> 保留原圖
        </label>
      )}
      {error ? <p className="text-sm text-red-700" role="alert">{error}</p>
        : <p className="text-sm" role="status">{pending ? "正在處理圖卡…" : result ? messages[result.status] : "PNG、JPG 或 WebP，3 MB 以內。"}</p>}
      {children}
      <button className="btn-primary w-fit disabled:opacity-50" disabled={pending || (!savedImage && !chosen)}>{buttonLabel}</button>
    </>
  );
}
