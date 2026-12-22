import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { siteAdminAuthorized } from "@/lib/site-admin";

const sideName: Record<string, string> = { FRONT: "正面", BACK: "背面" };

/** The customer's original file, byte for byte. `?view=1` shows it in the page instead of downloading. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await siteAdminAuthorized()) return new NextResponse("請先登入官網後台。", { status: 401 });
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new NextResponse("找不到檔案", { status: 404 });
  const file = await prisma.printFile.findUnique({ where: { id }, include: { order: { select: { orderNo: true, name: true } } } });
  if (!file?.order) return new NextResponse("找不到檔案", { status: 404 });
  const ext = file.mime === "image/png" ? "png" : "jpg";
  const name = `${file.order.orderNo}-${file.order.name}-${sideName[file.side] ?? file.side}.${ext}`.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "_");
  const view = new URL(request.url).searchParams.get("view") === "1";
  return new NextResponse(new Uint8Array(file.bytes), { headers: {
    "content-type": file.mime,
    "content-disposition": `${view ? "inline" : "attachment"}; filename="${ext === "png" ? "card.png" : "card.jpg"}"; filename*=UTF-8''${encodeURIComponent(name)}`,
    "cache-control": "private, no-store",
    "x-content-type-options": "nosniff"
  } });
}
