import { NextRequest, NextResponse } from "next/server";
import { adminCookieOptions, adminSection, callbackPath, oauthCookie, oauthSeconds, siteAdminConfig, startAdminOAuth } from "@/lib/site-admin-auth";

export async function GET(request: NextRequest) {
  const config = siteAdminConfig();
  if (!config) return new Response("官網後台尚未設定 GitHub 登入。", { status: 503 });
  if (request.headers.get("host") !== new URL(config.origin).host) {
    return NextResponse.redirect(new URL("/admin/login", config.origin));
  }

  const { authorize, cookie } = startAdminOAuth(config, adminSection(request.nextUrl.searchParams.get("next")));
  const response = NextResponse.redirect(authorize);
  response.headers.set("Cache-Control", "no-store");
  response.cookies.set(oauthCookie, cookie, adminCookieOptions(config, callbackPath, oauthSeconds));
  return response;
}
