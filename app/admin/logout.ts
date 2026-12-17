"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { siteAdminAuthorized } from "@/lib/site-admin";
import { adminCookie, adminCookieOptions, adminSignOutKey, callbackPath, oauthCookie, siteAdminConfig } from "@/lib/site-admin-auth";

export async function logoutSiteAdmin() {
  const config = siteAdminConfig();
  if (config && await siteAdminAuthorized()) {
    // Recording the time ends this session everywhere, including any copied cookie, not just in this browser.
    const now = String(Date.now());
    await prisma.siteContent.upsert({
      where: { key: adminSignOutKey },
      create: { key: adminSignOutKey, title: "官網後台最後登出時間", body: now },
      update: { body: now }
    }).catch(() => null);
  }
  if (config) {
    const jar = await cookies();
    jar.set(adminCookie, "", adminCookieOptions(config, "/admin", 0));
    jar.set(oauthCookie, "", adminCookieOptions(config, callbackPath, 0));
  }
  redirect("/admin/login?status=signed-out");
}
