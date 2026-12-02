"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminCookie, adminCookieOptions, siteAdminConfig } from "@/lib/site-admin-auth";

export async function logoutSiteAdmin() {
  const config = siteAdminConfig();
  if (config) (await cookies()).set(adminCookie, "", adminCookieOptions(config, "/admin", 0));
  redirect("/admin/login");
}
