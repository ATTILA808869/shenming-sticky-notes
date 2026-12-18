import assert from "node:assert/strict";
import test from "node:test";
import { findInlineImages, parseLegacyBackup, replaceInlineImages } from "./legacy-image-text";

const a = "data:image/png;base64,iVBORw0KGgo=";
const b = "data:image/webp;base64,UklGRg==";

test("inline images are found even inside a comma-separated product list", () => {
  assert.deepEqual(findInlineImages(`${a},/images/x.png,${b}`), [a, b]);
  assert.deepEqual(findInlineImages("/media/abc.webp"), []);
  assert.deepEqual(findInlineImages(null), []);
});

test("replacing keeps every other character", () => {
  const value = `${a}, /images/x.png ,${b}`;
  assert.equal(replaceInlineImages(value, new Map([[a, "/media/1.webp"], [b, "/media/2.webp"]])), "/media/1.webp, /images/x.png ,/media/2.webp");
  assert.equal(replaceInlineImages(value, new Map()), value);
});

test("only this site's backup format is accepted, and only for the image fields", () => {
  const ok = { kind: "shenming-legacy-images", version: 1, createdAt: "", items: [{ table: "post", id: "p1", field: "coverUrl", value: a }] };
  assert.ok(parseLegacyBackup(JSON.stringify(ok)));
  assert.equal(parseLegacyBackup("not json"), null);
  assert.equal(parseLegacyBackup(JSON.stringify({ ...ok, kind: "other" })), null);
  assert.equal(parseLegacyBackup(JSON.stringify({ ...ok, items: [{ table: "post", id: "p1", field: "title", value: "x" }] })), null);
  assert.equal(parseLegacyBackup(JSON.stringify({ ...ok, items: [{ table: "order", id: "o1", field: "imageUrl", value: "x" }] })), null);
});
