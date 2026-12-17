import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { adminCookie, adminSignOutKey, hasAdminSession, siteAdminConfig, type AdminSection } from "@/lib/site-admin-auth";

/** When the admin last signed out; 0 if never, or if the database can't be read (the signed cookie still has to be valid). */
const lastSignOut = cache(async () => {
  const row = await prisma.siteContent.findUnique({ where: { key: adminSignOutKey }, select: { body: true } }).catch(() => null);
  const time = Number(row?.body);
  return Number.isSafeInteger(time) ? time : 0;
});

export async function siteAdminAuthorized() {
  const token = (await cookies()).get(adminCookie)?.value ?? "";
  const config = siteAdminConfig();
  return hasAdminSession(config, token) && hasAdminSession(config, token, await lastSignOut());
}

export async function requireSiteAdmin(section: AdminSection = "site") {
  if (!await siteAdminAuthorized()) redirect(section === "site" ? "/admin/login" : "/admin/login?next=" + section);
}
