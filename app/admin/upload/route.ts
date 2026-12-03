import { NextResponse } from "next/server";
import { maxCarouselUploadBytes, prepareCarouselImage } from "@/lib/home-carousel-image";
import { siteAdminAuthorized } from "@/lib/site-admin";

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
  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Missing file" }, { status: 400 });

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

  if (file.size > 1_500_000) {
    return NextResponse.json({ error: "Image is too large. Please use an image under 1.5MB." }, { status: 400 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const dataUrl = `data:${file.type || "image/png"};base64,${bytes.toString("base64")}`;
  return NextResponse.json({ url: dataUrl });
}
