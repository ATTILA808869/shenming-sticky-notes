"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { isPrintStatus } from "@/lib/print-shop";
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
