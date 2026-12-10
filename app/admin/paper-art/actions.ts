"use server";

import { createHash, randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isCardImage, paperArtCardCategory, paperArtDefaultIds, paperArtEntry, paperArtPrefix, parsePaperArtEntry } from "@/lib/paper-art";
import { validateStoredCardImage } from "@/lib/paper-art-image";
import { maxPaperArtReclassify } from "@/lib/paper-art-card";
import { requireSiteAdmin, siteAdminAuthorized } from "@/lib/site-admin";
import { accessoryPrefix, categoryPrefix, getMaterialCatalog, materialCategoryExists } from "@/lib/paper-art-materials";
import { paperArtAccessories } from "@/lib/paper-art-accessories";

const path = "/admin/paper-art";

export async function createMaterialCategory(form: FormData) {
  await requireSiteAdmin("paper-art");
  const name=String(form.get("name")??"").normalize("NFKC").trim().replace(/\s+/g," ");
  if(!name||name.length>30||/[\u0000-\u001f\u007f]/.test(name))redirect(path+"?status=category-invalid");
  const normalized=name.toLowerCase();
  const {categories}=await getMaterialCatalog();
  if(["全部","全部分類","尚未分類",...categories.map(c=>c.name.toLowerCase())].includes(normalized))redirect(path+"?status=category-duplicate");
  const id="custom-"+createHash("sha256").update(normalized).digest("hex").slice(0,32);
  await prisma.siteContent.upsert({where:{key:categoryPrefix+id},create:{key:categoryPrefix+id,title:name,body:""},update:{}});
  redirect(path+"?status=category-created");
}

export async function assignAccessoryCategory(form: FormData) {
  await requireSiteAdmin("paper-art");
  const item=paperArtAccessories.find(a=>a.id===form.get("accessoryId"));
  const category=paperArtCardCategory.safeParse(form.get("category"));
  if(!item||!category.success||!await materialCategoryExists(category.data))redirect(path+"?status=invalid-category");
  const key=accessoryPrefix+item.id;
  await prisma.siteContent.upsert({where:{key},create:{key,title:item.name,body:category.data},update:{body:category.data}});
  redirect(path+"?status=saved");
}

export async function savePaperArt(form: FormData) {
  const read = (name: string) => String(form.get(name) ?? "").trim();
  await requireSiteAdmin("paper-art");

  const id = read("id");
  const name = read("name");
  const kind = read("kind");
  const model = read("model");
  const image = read("image");
  const widthCm = read("widthCm");
  const entry = paperArtEntry.safeParse({
    kind, model: model === "0" || model === "1" ? Number(model) : undefined,
    category: read("category") || undefined, widthCm: widthCm ? Number(widthCm) : undefined
  });
  const isDefault = paperArtDefaultIds.some(defaultId => defaultId === id);
  if (!entry.success || !name || name.length > 100 || (id && !id.startsWith(paperArtPrefix))
    || (isDefault && kind !== "product") || (!id && entry.data.kind === "card" && !entry.data.category)) {
    redirect(path + "?status=invalid");
  }

  if(entry.data.kind==="card" && entry.data.category && !await materialCategoryExists(entry.data.category))redirect(path+"?status=invalid-category");
  const existing = id
    ? await prisma.siteContent.findUnique({ where: { key: id }, select: { imageUrl: true, body: true } }).catch(() => null)
    : null;
  if (id && !isDefault && (!existing || parsePaperArtEntry(existing.body)?.kind !== kind)) {
    redirect(path + "?status=invalid");
  }
  const cardImage = image || existing?.imageUrl || "";
  if (kind === "card" && (!isCardImage(cardImage) || (image && !await validateStoredCardImage(image)))) {
    redirect(path + "?status=invalid");
  }

  const data = {
    title: name,
    subtitle: form.has("published") ? "published" : "draft",
    body: JSON.stringify(entry.data),
    imageUrl: kind === "card" ? cardImage : null
  };
  try {
    if (isDefault) await prisma.siteContent.upsert({ where: { key: id }, create: { key: id, ...data }, update: data });
    else if (id) await prisma.siteContent.update({ where: { key: id }, data });
    else await prisma.siteContent.create({ data: { key: paperArtPrefix + randomUUID(), ...data } });
  } catch {
    redirect(path + "?status=error");
  }
  redirect(path + "?status=saved");
}

export async function deletePaperArt(form: FormData) {
  await requireSiteAdmin("paper-art");
  const id = form.get("id");
  const kind = form.get("kind");
  if (typeof id !== "string" || !id.startsWith(paperArtPrefix) || id.length > 150
    || paperArtDefaultIds.some(defaultId => defaultId === id) || (kind !== "card" && kind !== "product")) {
    redirect(path + "?status=not-found");
  }
  let removed = false;
  try {
    const row = await prisma.siteContent.findUnique({ where: { key: id }, select: { body: true } });
    if (row && parsePaperArtEntry(row.body)?.kind === kind) {
      const result = await prisma.siteContent.deleteMany({ where: { key: id, body: row.body } });
      removed = result.count === 1;
    }
  } catch {
    redirect(path + "?status=delete-error");
  }
  redirect(path + (removed ? "?status=deleted" : "?status=not-found"));
}

const batchCard = z.object({
  uploadId: z.string().uuid(),
  name: z.string().trim().min(1).max(100),
  category: paperArtCardCategory,
  published: z.boolean(),
  image: z.string().max(800_100)
});

export async function saveBatchPaperArtCard(input: z.input<typeof batchCard>) {
  if (!await siteAdminAuthorized()) return { error: "登入已逾時，請重新登入後再試。" };
  const parsed = batchCard.safeParse(input);
  if (!parsed.success || !await validateStoredCardImage(parsed.data.image)) return { error: "圖卡名稱、分類或圖片無效。" };
  const { uploadId, name, category, published, image } = parsed.data;
  const key = paperArtPrefix + "batch:" + uploadId;
  try {
    if(!await materialCategoryExists(category))return {error:"找不到素材分類。"};
    await prisma.siteContent.upsert({
      where: { key },
      create: {
        key,
        title: name,
        subtitle: published ? "published" : "draft",
        body: JSON.stringify({ kind: "card", category }),
        imageUrl: image
      },
      update: {}
    });
    return { ok: true };
  } catch {
    return { error: "無法儲存這張圖卡，請稍後重試。" };
  }
}

export async function reclassifyPaperArtCards(form: FormData) {
  await requireSiteAdmin("paper-art");
  const category = paperArtCardCategory.safeParse(form.get("category"));
  const selection = z.array(z.string().startsWith(paperArtPrefix).max(150)).min(1).max(maxPaperArtReclassify)
    .safeParse([...new Set(form.getAll("cardId"))]);
  if (!category.success || !selection.success || !await materialCategoryExists(category.data)) {
    redirect(path + "?status=invalid-category");
  }
  const ids = selection.data;

  let changed: boolean;
  try {
    changed = await prisma.$transaction(async tx => {
      const matched = await tx.siteContent.findMany({ where: { key: { in: ids } }, select: { key: true, body: true } });
      if (matched.length !== ids.length) return false;
      const updates = new Map<string, string[]>();
      for (const row of matched) {
        const entry = parsePaperArtEntry(row.body);
        if (entry?.kind !== "card") return false;
        const body = JSON.stringify({ ...entry, category: category.data });
        const keys = updates.get(body) ?? [];
        keys.push(row.key);
        updates.set(body, keys);
      }
      for (const [body, keys] of updates) {
        await tx.siteContent.updateMany({ where: { key: { in: keys } }, data: { body } });
      }
      return true;
    });
  } catch {
    redirect(path + "?status=error");
  }
  redirect(path + (changed ? "?status=reclassified" : "?status=invalid-category"));
}
