"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { isCardImage, paperArtDefaultIds, paperArtEntry, paperArtPrefix } from "@/lib/paper-art";
import { validateStoredCardImage } from "@/lib/paper-art-image";
import { requireSiteAdmin } from "@/lib/site-admin";

const path = "/admin/paper-art";

export async function savePaperArt(form: FormData) {
  const read = (name: string) => String(form.get(name) ?? "").trim();
  await requireSiteAdmin("paper-art");

  const id = read("id");
  const name = read("name");
  const kind = read("kind");
  const model = read("model");
  const image = read("image");
  const entry = paperArtEntry.safeParse({ kind, model: model === "0" || model === "1" ? Number(model) : undefined });
  const isDefault = paperArtDefaultIds.some(defaultId => defaultId === id);
  if (!entry.success || !name || name.length > 100 || (id && !id.startsWith(paperArtPrefix))
    || (isDefault && kind !== "product")) {
    redirect(path + "?status=invalid");
  }

  const existing = id && kind === "card"
    ? await prisma.siteContent.findUnique({ where: { key: id }, select: { imageUrl: true } }).catch(() => null)
    : null;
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
