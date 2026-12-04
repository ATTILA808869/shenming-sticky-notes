"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { carouselId, carouselSettings, defaultCarouselSlides, homeCarouselPrefix, isCarouselDestination, maxCarouselSlides, parseCarouselSettings } from "@/lib/home-carousel";
import { getCarouselEntries } from "@/lib/home-carousel-data";
import { validateCarouselImage } from "@/lib/home-carousel-image";
import { prisma } from "@/lib/prisma";
import { requireSiteAdmin } from "@/lib/site-admin";

const returnToCarousel = (status: string) => `/admin?carousel=${status}#home-carousel`;
const value = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

export async function saveCarouselSlide(_error: string, form: FormData) {
  await requireSiteAdmin();
  const id = value(form, "id");
  const title = value(form, "alt");
  const href = value(form, "href");
  const image = value(form, "image");
  if ((id && !carouselId.test(id)) || !title || title.length > 120) return "請輸入有效的圖片說明。";
  if (href && !isCarouselDestination(href)) return "請輸入 http(s) 網址，或以 / 開頭的站內路徑。";
  if (image && !await validateCarouselImage(image)) return "圖片無法使用，請重新上傳。";

  try {
    const key = homeCarouselPrefix + (id || randomUUID());
    const original = defaultCarouselSlides.some(slide => slide.id === id);
    const row = id ? await prisma.siteContent.findUnique({ where: { key }, select: { body: true } }) : null;
    const previous = row && parseCarouselSettings(row.body);
    if ((id && !original && !row) || previous?.removed) return "找不到這張輪播圖片。";
    if (!id && (await getCarouselEntries(true)).length >= maxCarouselSlides) return `最多可新增 ${maxCarouselSlides} 張輪播圖片。`;
    const settings = carouselSettings.safeParse({
      order: Number(value(form, "order")), visible: form.has("visible"),
      uploaded: Boolean(image || previous?.uploaded)
    });
    if (!settings.success) return "顯示順序須為 1 到 999 的整數。";
    if (!settings.data.uploaded && !original) return "請先上傳輪播圖片。";
    const content = { title, subtitle: href || null, body: JSON.stringify(settings.data) };
    if (row) {
      const result = await prisma.siteContent.updateMany({
        where: { key, body: row.body }, data: { ...content, ...(image ? { imageUrl: image } : {}) }
      });
      if (!result.count) return "這張輪播圖片已變更，請重新整理後再試。";
    } else {
      await prisma.siteContent.create({ data: { key, ...content, imageUrl: image || null } });
    }
  } catch {
    return "無法儲存輪播圖片，請稍後再試。";
  }
  revalidatePath("/");
  revalidatePath("/admin");
  redirect(returnToCarousel("saved"));
}

export async function deleteCarouselSlide(form: FormData) {
  await requireSiteAdmin();
  const id = value(form, "id");
  if (!carouselId.test(id)) redirect(returnToCarousel("error"));
  const key = homeCarouselPrefix + id;
  const original = defaultCarouselSlides.findIndex(slide => slide.id === id);
  let changed = false;
  try {
    if (original !== -1) {
      // Keep only a marker so the built-in image is not added back on the next read.
      const body = JSON.stringify({ order: (original + 1) * 10, visible: false, uploaded: false, removed: true });
      const deleted = { title: "", subtitle: null, imageUrl: null, body };
      await prisma.siteContent.upsert({ where: { key }, update: deleted, create: { key, ...deleted } });
      changed = true;
    } else {
      changed = (await prisma.siteContent.deleteMany({ where: { key } })).count === 1;
    }
  } catch {
    redirect(returnToCarousel("error"));
  }
  revalidatePath("/");
  revalidatePath("/admin");
  redirect(returnToCarousel(changed ? "deleted" : "missing"));
}
