import { NextResponse } from "next/server";
import { maxCarouselUploadBytes, prepareCarouselImage } from "@/lib/home-carousel-image";
import { siteAdminAuthorized } from "@/lib/site-admin";
import { encodeSiteImage, maxSiteImageUploadBytes, storeSiteImage } from "@/lib/site-image";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (request.headers.get("sec-fetch-site") === "cross-site"
    || (origin && (!URL.canParse(origin) || new URL(origin).host !== host))) {
    return NextResponse.json({ error: "請從官網後台上傳圖片。" }, { status: 403 });
  }
  if (!await siteAdminAuthorized()) {
    return NextResponse.json({ error: "官網後台登入已逾時，請重新登入。" }, { status: 401 });
  }
  const formData = await request.formData().catch(() => null);
  if (!formData) return NextResponse.json({ error: "圖片沒有完整送達，請再試一次。" }, { status: 400 });
  const file = formData.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "沒有收到圖片檔，請重新選擇。" }, { status: 400 });

  if (formData.get("purpose") === "home-carousel") {
    if (file.size > maxCarouselUploadBytes) {
      return NextResponse.json({ error: "輪播圖片不能超過 3 MB。" }, { status: 400 });
    }
    try {
      const url = await prepareCarouselImage(Buffer.from(await file.arrayBuffer()));
      return NextResponse.json({ url });
    } catch {
      return NextResponse.json({ error: "無法處理圖片，請改用 PNG、JPG 或 WebP。" }, { status: 400 });
    }
  }

  if (!file.type.startsWith("image/")) {
    return NextResponse.json({ error: "只能上傳圖片檔（PNG、JPG、WebP）。" }, { status: 400 });
  }
  if (file.size > maxSiteImageUploadBytes) {
    return NextResponse.json({ error: "圖片超過 4 MB 上限，請壓縮後再上傳。" }, { status: 400 });
  }
  let image: Awaited<ReturnType<typeof encodeSiteImage>>;
  try {
    image = await encodeSiteImage(Buffer.from(await file.arrayBuffer()));
  } catch {
    return NextResponse.json({ error: "無法讀取這張圖片，請改用 PNG、JPG 或 WebP。" }, { status: 400 });
  }
  try {
    return NextResponse.json({ url: await storeSiteImage(image) });
  } catch {
    return NextResponse.json({ error: "圖片沒有存進網站，請稍後再試。" }, { status: 500 });
  }
}
