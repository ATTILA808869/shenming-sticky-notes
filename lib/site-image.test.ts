import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { composeShareImage } from "./share-image";
import { encodeSiteImage, siteImageId, siteImagePath } from "./site-image";

const photo = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: { r: 200, g: 60, b: 50 } } }).jpeg().toBuffer();

test("uploads are re-encoded as WebP no wider than 1600px", async () => {
  const image = await encodeSiteImage(await photo(3000, 2000));
  assert.equal(image.width, 1600);
  assert.equal(image.height, 1067);
  assert.equal((await sharp(image.data).metadata()).format, "webp");
});

test("files that are not pictures are refused", async () => {
  await assert.rejects(encodeSiteImage(Buffer.from("not an image")));
});

test("only generated ids are served from /media", () => {
  const path = siteImagePath("AbCdEfGhIjKlMnOpQrStUv");
  assert.equal(path, "/media/AbCdEfGhIjKlMnOpQrStUv.webp");
  assert.equal(siteImageId("AbCdEfGhIjKlMnOpQrStUv.webp"), "AbCdEfGhIjKlMnOpQrStUv");
  assert.equal(siteImageId("../secret.webp"), null);
});

test("share cards are 1200×630 for inline, public and missing pictures", async () => {
  const inline = "data:image/jpeg;base64," + (await photo(800, 800)).toString("base64");
  for (const src of [inline, "/images/brand-logo.png", null, "/../package.json"]) {
    const meta = await sharp(await composeShareImage(src, "/images/brand-logo.png")).metadata();
    assert.deepEqual([meta.width, meta.height, meta.format], [1200, 630, "jpeg"], String(src).slice(0, 30));
  }
});
