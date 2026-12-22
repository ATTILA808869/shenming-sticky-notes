"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { newBindCode, notifyShop, removeLineTarget } from "@/lib/line-notify";
import { prisma } from "@/lib/prisma";
import { randomBytes } from "node:crypto";
import { isPrintStatus, printPricingKey, printQuantities, printSides, shippingLabels, shippingMethods, type PrintMaterial, type PrintPricing } from "@/lib/print-shop";
import { requireSiteAdmin } from "@/lib/site-admin";

const value = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const back = (id: string, msg: string) => redirect(`/admin/print-orders?saved=${msg}&open=${encodeURIComponent(id)}#o-${encodeURIComponent(id)}`);

export async function setPrintOrderStatus(form: FormData) {
  await requireSiteAdmin("print-orders");
  const id = value(form, "id"), status = value(form, "status");
  if (!isPrintStatus(status)) back(id, "bad");
  const done = await prisma.printOrder.updateMany({ where: { id }, data: { status, updatedAt: new Date() } }).catch(() => null);
  revalidatePath("/admin/print-orders");
  back(id, done?.count ? "status" : "error");
}

export async function deletePrintOrder(form: FormData) {
  await requireSiteAdmin("print-orders");
  const id = value(form, "id");
  await prisma.printOrder.deleteMany({ where: { id } }).catch(() => null);
  revalidatePath("/admin/print-orders");
  redirect("/admin/print-orders?saved=deleted");
}

/** Saves the price table from the admin form. Rows are m.<i>.<field>; an empty price means the combination is not offered. */
export async function savePrintPricing(form: FormData) {
  await requireSiteAdmin("print-orders");
  const rows = Number(value(form, "rows"));
  const materials: PrintMaterial[] = [];
  const num = (key: string) => { const v = value(form, key); return v === "" ? null : Number(v); };
  for (let i = 0; i < Math.min(rows, 60); i++) {
    const f = (k: string) => value(form, `m.${i}.${k}`);
    const name = f("name").slice(0, 40);
    if (!name || form.get(`m.${i}.remove`)) continue;
    const prices = { 1: {}, 2: {} } as PrintMaterial["prices"];
    for (const s of printSides) for (const q of printQuantities) {
      const v = num(`m.${i}.p${s}.${q}`);
      if (v !== null && (!Number.isInteger(v) || v <= 0 || v > 1_000_000)) return redirect("/admin/print-orders/pricing?saved=bad-price");
      prices[s][q] = v;
    }
    const code = /^[A-Za-z0-9]{2,10}$/.test(f("code")) ? f("code") : "M" + randomBytes(3).toString("hex").toUpperCase();
    materials.push({ code, name, note: f("note").slice(0, 40) || undefined, enabled: Boolean(form.get(`m.${i}.enabled`)), prices });
  }
  if (!materials.length) return redirect("/admin/print-orders/pricing?saved=empty");
  if (new Set(materials.map(m => m.code)).size !== materials.length) return redirect("/admin/print-orders/pricing?saved=error");
  const shipping = {} as PrintPricing["shipping"];
  for (const k of shippingMethods) {
    const fee = num(`ship.${k}.fee`) ?? 0;
    if (!Number.isInteger(fee) || fee < 0 || fee > 1_000_000) return redirect("/admin/print-orders/pricing?saved=bad-price");
    shipping[k] = { label: shippingLabels[k], fee, enabled: Boolean(form.get(`ship.${k}.enabled`)) };
  }
  if (!shippingMethods.some(k => shipping[k].enabled)) return redirect("/admin/print-orders/pricing?saved=no-shipping");
  const body = JSON.stringify({ materials, shipping } satisfies PrintPricing);
  const ok = await prisma.siteContent.upsert({ where: { key: printPricingKey }, create: { key: printPricingKey, title: "名片價格與品項", body }, update: { body } })
    .then(() => true, () => false);
  revalidatePath("/print");
  revalidatePath("/admin/print-orders/pricing");
  redirect("/admin/print-orders/pricing?saved=" + (ok ? "saved" : "error"));
}

export async function lineNewBindCode() {
  await requireSiteAdmin("print-orders");
  await newBindCode();
  redirect("/admin/print-orders/pricing?line=code#line");
}

export async function lineRemove(form: FormData) {
  await requireSiteAdmin("print-orders");
  await removeLineTarget(value(form, "id"));
  redirect("/admin/print-orders/pricing?line=removed#line");
}

export async function lineTest() {
  await requireSiteAdmin("print-orders");
  const n = await notifyShop("✅ 測試：名片訂單通知設定成功。之後有新訂單或客人回報付款都會傳到這裡。").catch(() => 0);
  redirect(`/admin/print-orders/pricing?line=${n ? "sent" : "failed"}#line`);
}
