"use client";

import { useId, useRef, useState } from "react";
import { CircleAlert, Upload } from "lucide-react";
import { readUploadReply, uploadFailure } from "@/lib/admin-upload";

const maxBytes = 1_500_000;

export function ImageField({ name, defaultValue = "", label = "圖片網址" }: { name: string; defaultValue?: string | null; label?: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const [value, setValue] = useState(defaultValue ?? "");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File) {
    setError("");
    if (!file.type.startsWith("image/")) return setError("只能上傳圖片檔（PNG、JPG、WebP）。");
    if (file.size > maxBytes) return setError(`圖片 ${(file.size / 1_000_000).toFixed(1)} MB，超過 1.5 MB 上限，請壓縮後再上傳。`);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      setValue(await readUploadReply(await fetch("/admin/upload", { method: "POST", body: formData })));
    } catch (failure) {
      setError(uploadFailure(failure));
    } finally {
      setUploading(false);
    }
  }

  return (
    <label className="grid gap-2 text-sm font-semibold">
      {label}
      <div className="flex gap-2">
        <input className="input" name={name} value={value} onChange={(event) => setValue(event.target.value)} placeholder="https://... 或 /uploads/..."
          aria-invalid={!!error} aria-describedby={error ? errorId : undefined} />
        <button className="btn-secondary shrink-0 disabled:opacity-60" type="button" disabled={uploading} onClick={() => fileRef.current?.click()}>
          <Upload size={16} aria-hidden="true" />
          {uploading ? "上傳中…" : "上傳"}
        </button>
      </div>
      {error && <span id={errorId} role="alert" className="flex items-start gap-1.5 font-normal text-red-700">
        <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0" />{error}</span>}
      <input
        ref={fileRef}
        className="hidden"
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) upload(file);
        }}
      />
    </label>
  );
}
