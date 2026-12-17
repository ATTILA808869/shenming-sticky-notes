import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { finishAdminOAuth, hasAdminSession, isGitHubOwner, makeAdminSession, siteAdminConfig, startAdminOAuth } from "./site-admin-auth";

const env = {
  NODE_ENV: "production",
  SITE_ADMIN_ORIGIN: "https://site.example",
  SITE_ADMIN_GITHUB_CLIENT_ID: "test-oauth-client",
  SITE_ADMIN_GITHUB_CLIENT_SECRET: "unit-test-only-long-client-secret",
  SITE_ADMIN_GITHUB_USER_ID: "151"
};
const config = siteAdminConfig(env)!;

test("missing settings and insecure production origins disable CMS access", () => {
  assert.equal(siteAdminConfig({}), null);
  assert.equal(siteAdminConfig({ ...env, SITE_ADMIN_ORIGIN: "http://localhost:3044" }), null);
  assert.equal(siteAdminConfig({ ...env, SITE_ADMIN_ORIGIN: "https://site.example/admin" }), null);
  assert.equal(siteAdminConfig({ ...env, SITE_ADMIN_GITHUB_USER_ID: "example-handle" }), null);
});

test("session tokens are scoped to the configured owner, site and signing key", () => {
  const session = makeAdminSession(config);
  assert.ok(hasAdminSession(config, session));
  assert.equal(hasAdminSession(config, session.replace(/^./, "z")), false);
  assert.equal(hasAdminSession({ ...config, owner: "152" }, session), false);
  assert.equal(hasAdminSession({ ...config, origin: "https://preview.example" }, session), false);
  assert.equal(hasAdminSession(null, session), false);
});

test("OAuth requires the matching state and generates a valid PKCE challenge", () => {
  const { authorize, cookie } = startAdminOAuth(config, "paper-art");
  const state = authorize.searchParams.get("state");
  assert.equal(authorize.origin, "https://github.com");
  assert.equal(authorize.searchParams.has("scope"), false);
  assert.equal(authorize.searchParams.get("redirect_uri"), config.origin + "/admin/auth/callback");
  assert.equal(finishAdminOAuth(config, cookie, null), null);
  assert.equal(finishAdminOAuth(config, cookie, "a".repeat(43)), null);
  assert.equal(hasAdminSession(config, cookie), false);
  const flow = finishAdminOAuth(config, cookie, state);
  assert.equal(flow?.section, "paper-art");
  assert.equal(authorize.searchParams.get("code_challenge"), createHash("sha256").update(flow!.verifier).digest("base64url"));
});

test("GitHub profile verification uses the numeric ID rather than the display name", async () => {
  const revoked: string[] = [];
  const mockGitHub = (id: number) => async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith("/token") && init?.method === "DELETE") {
      revoked.push(JSON.parse(String(init.body)).access_token);
      return new Response(null, { status: 204 });
    }
    if (url.endsWith("/access_token")) {
      assert.equal(init?.method, "POST");
      assert.match(String(init?.body), /code_verifier=mock-verifier/);
      return Response.json({ access_token: "mock-user-token" });
    }
    assert.equal(url, "https://api.github.com/user");
    assert.equal(new Headers(init?.headers).get("authorization"), "Bearer mock-user-token");
    return Response.json({ id, login: "same-name" });
  };
  assert.equal(await isGitHubOwner(config, "mock-code", "mock-verifier", mockGitHub(151)), true);
  assert.equal(await isGitHubOwner(config, "mock-code", "mock-verifier", mockGitHub(152)), false);
  assert.deepEqual(revoked, ["mock-user-token", "mock-user-token"]);
});

test("signing out ends sessions issued before it", () => {
  const before = makeAdminSession(config, Date.now() - 1000);
  const signedOutAt = Date.now() - 500;
  const after = makeAdminSession(config);
  assert.equal(hasAdminSession(config, before, signedOutAt), false);
  assert.ok(hasAdminSession(config, after, signedOutAt));
});
