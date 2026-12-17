export type PreparedCardImage = {
  original: string;
  processed: string;
  status: "transparent" | "removed" | "unchanged";
};

export const cardImageMessages: Record<PreparedCardImage["status"], string> = {
  transparent: "原圖已有透明背景，保留原本的透明效果。",
  removed: "已自動去背，請確認預覽再儲存。",
  unchanged: "未能可靠辨識背景，已保留原圖。可改用已去背的 PNG。"
};

export const cardImageBackground = "object-contain [background:repeating-conic-gradient(#f1f1f1_0%_25%,#fff_0%_50%)_0_0/16px_16px]";

export async function prepareCardUpload(file: File): Promise<PreparedCardImage> {
  if (file.size > 3 * 1024 * 1024) throw new Error("圖卡必須在 3 MB 以內。");
  const response = await fetch("/admin/paper-art/process", {
    method: "POST",
    headers: { "Content-Type": file.type || "application/octet-stream" },
    body: file
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? (response.status === 413 ? "圖卡檔案太大，請壓縮後再上傳。"
    : response.status === 401 ? "後台登入已逾時，請重新登入後再上傳。" : "圖片處理失敗，請再試一次。"));
  return data;
}
