"use client";

import { useState, type ChangeEvent, type ReactNode } from "react";
import { ImagePlus } from "lucide-react";
import { cardImageBackground, cardImageMessages, prepareCardUpload, type PreparedCardImage } from "./card-upload";

export function CardImageField({ savedImage, buttonLabel, children }: {
  savedImage?: string;
  buttonLabel: string;
  children: ReactNode;
}) {
  const [result, setResult] = useState<PreparedCardImage>();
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
    setPending(true);
    try {
      setResult(await prepareCardUpload(file));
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
          className={"h-32 w-32 rounded border " + cardImageBackground} />
      )}
      {result?.status === "removed" && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={keepOriginal} onChange={event => setKeepOriginal(event.target.checked)} /> 保留原圖
        </label>
      )}
      {error ? <p className="text-sm text-red-700" role="alert">{error}</p>
        : <p className="text-sm" role="status">{pending ? "正在處理圖卡…" : result ? cardImageMessages[result.status] : "PNG、JPG 或 WebP，3 MB 以內。"}</p>}
      {children}
      <button className="btn-primary w-fit disabled:opacity-50" disabled={pending || (!savedImage && !chosen)}>{buttonLabel}</button>
    </>
  );
}
