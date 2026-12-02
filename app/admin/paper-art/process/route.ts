import { siteAdminAuthorized } from "@/lib/site-admin";
import { maxCardUploadBytes, prepareCardImage } from "@/lib/paper-art-image";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (request.headers.get("sec-fetch-site") === "cross-site"
    || (origin && (!URL.canParse(origin) || new URL(origin).host !== host))) {
    return Response.json({ error: "無法處理跨站上傳。" }, { status: 403 });
  }
  if (!await siteAdminAuthorized()) {
    return Response.json({ error: "官網後台登入已逾時，請重新登入。" }, { status: 401 });
  }
  if (!/^image\/(png|jpeg|webp)$/i.test(request.headers.get("content-type") ?? "")) {
    return Response.json({ error: "請選擇 PNG、JPG 或 WebP 圖片。" }, { status: 415 });
  }

  const chunks: Uint8Array[] = [];
  const input = request.body?.getReader();
  if (!input) return Response.json({ error: "沒有收到圖片。" }, { status: 400 });
  try {
    let size = 0;
    while (true) {
      const { done, value } = await input.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxCardUploadBytes) {
        await input.cancel();
        return Response.json({ error: "圖卡必須在 3 MB 以內。" }, { status: 413 });
      }
      chunks.push(value);
    }
    return Response.json(await prepareCardImage(Buffer.concat(chunks)), {
      headers: { "Cache-Control": "no-store" }
    });
  } catch {
    return Response.json({ error: "無法處理這張圖片。請確認格式，或試著縮小原圖。" }, { status: 422 });
  } finally {
    input.releaseLock();
  }
}
