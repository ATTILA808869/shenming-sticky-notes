import assert from "node:assert/strict";
import test from "node:test";
import { pageMetadata, shareImage, summarize } from "./seo";

test("search snippets are trimmed on whole characters", () => {
  assert.equal(summarize("  媽祖\n\n保庇  "), "媽祖 保庇");
  const long = summarize("神".repeat(100), 10);
  assert.equal(Array.from(long).length, 10);
  assert.ok(long.endsWith("…"));
});

test("inline images never become share pictures", () => {
  assert.equal(shareImage("data:image/png;base64,AAAA", "/images/a.png"), "/images/a.png");
  assert.equal(shareImage(null, ""), "/images/brand-logo.png");
});

test("each page shares its own title and address", () => {
  const meta = pageMetadata({ title: "關於品牌", path: "/about", description: "" });
  assert.equal(meta.alternates?.canonical, "/about");
  assert.equal((meta.openGraph as { url?: string }).url, "/about");
  assert.equal((meta.openGraph as { title?: string }).title, "關於品牌｜神明便利貼");
  assert.ok(meta.description);
});
