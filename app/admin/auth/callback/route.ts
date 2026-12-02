import { NextRequest, NextResponse } from "next/server";
import {
  adminCookie, adminCookieOptions, adminDestination, adminSessionSeconds, callbackPath, finishAdminOAuth,
  isGitHubOwner, makeAdminSession, oauthCookie, siteAdminConfig
} from "@/lib/site-admin-auth";

export async function GET(request: NextRequest) {
  const config = siteAdminConfig();
  if (!config || request.headers.get("host") !== new URL(config.origin).host) {
    return new Response("無法驗證官網後台登入。", { status: 400 });
  }

  const { searchParams } = request.nextUrl;
  const flow = finishAdminOAuth(config, request.cookies.get(oauthCookie)?.value ?? "", searchParams.get("state"));
  const code = searchParams.get("code");
  let allowed = false;
  if (flow && code && code.length <= 512) {
    allowed = await isGitHubOwner(config, code, flow.verifier).catch(() => false);
  }

  const destination = allowed && flow ? adminDestination(flow.section) : "/admin/login?status=failed";
  const response = NextResponse.redirect(new URL(destination, config.origin), 303);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.cookies.set(oauthCookie, "", adminCookieOptions(config, callbackPath, 0));
  if (allowed) {
    response.cookies.set(adminCookie, makeAdminSession(config), adminCookieOptions(config, "/admin", adminSessionSeconds));
  }
  return response;
}
