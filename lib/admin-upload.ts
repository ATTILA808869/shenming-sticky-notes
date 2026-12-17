/** Turns any upload reply, including a host's plain-text 413 or a lost connection, into one Chinese sentence. */
export async function readUploadReply(response: Response, fallback = "圖片上傳失敗，請再試一次。") {
  let data: { url?: string; error?: string } = {};
  try { data = await response.json(); } catch { /* not JSON: use the status below */ }
  if (response.ok && data.url) return data.url;
  if (data.error) throw new Error(data.error);
  if (response.status === 413) throw new Error("圖片檔案太大，請壓縮後再上傳。");
  if (response.status === 401 || response.status === 403) throw new Error("後台登入已逾時，請重新登入後再上傳。");
  throw new Error(fallback);
}

export const uploadFailure = (error: unknown, fallback = "圖片上傳失敗，請再試一次。") =>
  error instanceof TypeError ? "網路連線中斷，圖片沒有上傳，請確認網路後再試。"
    : error instanceof Error && error.message ? error.message : fallback;
