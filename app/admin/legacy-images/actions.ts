"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parseLegacyBackup } from "@/lib/legacy-image-text";
import { migrateLegacyImages, restoreLegacyImages } from "@/lib/legacy-images";
import { requireSiteAdmin } from "@/lib/site-admin";

const back = (params: Record<string, string | number>) =>
  `/admin?${new URLSearchParams(Object.entries(params).map(([key, value]) => [key, String(value)]))}#legacy-images`;

export async function migrateLegacyImagesAction(form: FormData) {
  await requireSiteAdmin();
  if (form.get("backedUp") !== "on") redirect(back({ legacy: "need-backup" }));
  let result: Awaited<ReturnType<typeof migrateLegacyImages>>;
  try {
    result = await migrateLegacyImages();
  } catch {
    redirect(back({ legacy: "error" }));
  }
  revalidatePath("/", "layout");
  redirect(back({ legacy: "moved", moved: result.moved, failed: result.failed, remaining: result.remaining }));
}

/** Restores one field from the backup; the browser sends the backup a field at a time so no request gets too large. */
export async function restoreLegacyItemAction(item: unknown) {
  await requireSiteAdmin();
  const backup = parseLegacyBackup(JSON.stringify({ kind: "shenming-legacy-images", version: 1, createdAt: "", items: [item] }));
  if (!backup) return { ok: false as const };
  try {
    return { ok: (await restoreLegacyImages(backup)).restored === 1 };
  } catch {
    return { ok: false as const };
  }
}

export async function finishLegacyRestore(restored: number, total: number) {
  await requireSiteAdmin();
  revalidatePath("/", "layout");
  redirect(back({ legacy: restored === total ? "restored" : "restore-partial", restored, total }));
}
