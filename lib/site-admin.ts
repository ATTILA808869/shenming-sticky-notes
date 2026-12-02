import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminCookie, hasAdminSession, siteAdminConfig, type AdminSection } from "@/lib/site-admin-auth";

export async function siteAdminAuthorized() {
  return hasAdminSession(siteAdminConfig(), (await cookies()).get(adminCookie)?.value ?? "");
}

export async function requireSiteAdmin(section: AdminSection = "site") {
  if (!await siteAdminAuthorized()) redirect(section === "paper-art" ? "/admin/login?next=paper-art" : "/admin/login");
}
