import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { validLineSignature } from "./line-notify";

test("LINE webhook signature", () => {
  const body = JSON.stringify({ events: [] });
  const sig = createHmac("sha256", "s3cret").update(body).digest("base64");
  assert.ok(validLineSignature("s3cret", body, sig));
  assert.ok(!validLineSignature("other", body, sig));
  assert.ok(!validLineSignature("s3cret", body + " ", sig));
  assert.ok(!validLineSignature("s3cret", body, null));
  assert.ok(!validLineSignature("s3cret", body, "abc"));
});
