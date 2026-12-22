import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const adminCookie = "shenming_site_admin";
export const oauthCookie = "shenming_site_admin_oauth";
export const adminSessionSeconds = 4 * 60 * 60;
export const oauthSeconds = 10 * 60;
export const callbackPath = "/admin/auth/callback";

const opaque = /^[A-Za-z0-9_-]{43}$/;
export type AdminSection = "site" | "paper-art" | "traffic" | "print-orders";
export const adminSection = (value: unknown): AdminSection => value === "paper-art" || value === "traffic" || value === "print-orders" ? value : "site";
export const adminDestination = (section: AdminSection) => section === "site" ? "/admin" : "/admin/" + section;

export function siteAdminConfig(env: Readonly<Record<string, string | undefined>> = process.env) {
  const clientId = env.SITE_ADMIN_GITHUB_CLIENT_ID?.trim();
  const secret = env.SITE_ADMIN_GITHUB_CLIENT_SECRET?.trim();
  const owner = env.SITE_ADMIN_GITHUB_USER_ID?.trim();
  const configuredOrigin = env.SITE_ADMIN_ORIGIN?.trim() ?? "";
  if (!clientId || !secret || secret.length < 24 || !owner || !/^[1-9]\d{0,15}$/.test(owner)
    || !URL.canParse(configuredOrigin)) return null;
  const url = new URL(configuredOrigin);
  const localHttp = url.protocol === "http:" && env.NODE_ENV === "development"
    && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if ((!localHttp && url.protocol !== "https:") || url.href !== url.origin + "/") return null;
  return { clientId, secret, owner, origin: url.origin, secure: !localHttp };
}

export type SiteAdminConfig = NonNullable<ReturnType<typeof siteAdminConfig>>;

function tokenSignature(config: SiteAdminConfig, purpose: "session" | "oauth", payload: string) {
  return createHmac("sha256", config.secret).update(
    JSON.stringify(["shenming-site-admin", purpose, config.clientId, config.owner, config.origin, payload])
  ).digest();
}

function pack(config: SiteAdminConfig, purpose: "session" | "oauth", value: object) {
  const payload = Buffer.from(JSON.stringify(value)).toString("base64url");
  return payload + "." + tokenSignature(config, purpose, payload).toString("base64url");
}

function unpack(config: SiteAdminConfig, purpose: "session" | "oauth", token: string): Record<string, unknown> | null {
  if (!/^[A-Za-z0-9_-]{1,600}\.[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const [payload, signature] = token.split(".");
  if (!timingSafeEqual(tokenSignature(config, purpose, payload), Buffer.from(signature, "base64url"))) return null;
  try {
    const value = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return value && typeof value === "object" && typeof value.expires === "number" && value.expires > Date.now() ? value : null;
  } catch {
    return null;
  }
}

export function makeAdminSession(config: SiteAdminConfig, now = Date.now()) {
  return pack(config, "session", { issued: now, expires: now + adminSessionSeconds * 1000, nonce: randomBytes(32).toString("base64url") });
}

/** A session counts only if it was issued after the last sign-out, so signing out ends every copy of the cookie. */
export function hasAdminSession(config: SiteAdminConfig | null, token: string, signedOutAt = 0) {
  const session = config && unpack(config, "session", token);
  return Boolean(session && typeof session.issued === "number" && session.issued > signedOutAt);
}

/** The key of the SiteContent row that records the last admin sign-out time. */
export const adminSignOutKey = "site-admin:signed-out";

export function startAdminOAuth(config: SiteAdminConfig, section: AdminSection) {
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const authorize = new URL("https://github.com/login/oauth/authorize");
  authorize.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.origin + callbackPath,
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    allow_signup: "false",
    prompt: "select_account"
  }).toString();
  return {
    authorize,
    cookie: pack(config, "oauth", { state, verifier, section, expires: Date.now() + oauthSeconds * 1000 })
  };
}

export function finishAdminOAuth(config: SiteAdminConfig, token: string, state: string | null) {
  const data = unpack(config, "oauth", token);
  if (!data || typeof data.state !== "string" || !state || !opaque.test(state) || !opaque.test(data.state)
    || !timingSafeEqual(Buffer.from(data.state), Buffer.from(state))
    || typeof data.verifier !== "string" || !opaque.test(data.verifier)) return null;
  return { verifier: data.verifier, section: adminSection(data.section) };
}

export async function isGitHubOwner(config: SiteAdminConfig, code: string, verifier: string, request = fetch) {
  const tokenResponse = await request("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.secret,
      redirect_uri: config.origin + callbackPath,
      code,
      code_verifier: verifier
    }),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(8000)
  });
  if (!tokenResponse.ok) return false;
  const token = (await tokenResponse.json()).access_token;
  if (typeof token !== "string" || !token) return false;
  const profileResponse = await request("https://api.github.com/user", {
    headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + token, "User-Agent": "shenming-site-admin" },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(8000)
  });
  const profile = profileResponse.ok ? await profileResponse.json() : null;
  // The GitHub token was only needed to read the profile; revoke it so no usable token outlives the sign-in.
  await request(`https://api.github.com/applications/${encodeURIComponent(config.clientId)}/token`, {
    method: "DELETE",
    headers: { Accept: "application/vnd.github+json", "Content-Type": "application/json", "User-Agent": "shenming-site-admin",
      Authorization: "Basic " + Buffer.from(`${config.clientId}:${config.secret}`).toString("base64") },
    body: JSON.stringify({ access_token: token }),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(5000)
  }).catch(() => null);
  return Number.isSafeInteger(profile?.id) && String(profile.id) === config.owner;
}

export function adminCookieOptions(config: SiteAdminConfig, path: string, maxAge: number) {
  return { secure: config.secure, httpOnly: true, sameSite: "lax", path, maxAge } as const;
}
