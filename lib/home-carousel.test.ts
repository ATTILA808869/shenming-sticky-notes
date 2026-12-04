import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { isCarouselDestination, parseCarouselSettings } from "./home-carousel";
import { decodeCarouselImage, prepareCarouselImage, validateCarouselImage } from "./home-carousel-image";

test("carousel links accept site paths and web URLs only", () => {
  for (const url of ["/paper-art", "/blog/活動?from=輪播", "https://example.com/events", "http://example.com/"]) {
    assert.equal(isCarouselDestination(url), true, url);
  }
  for (const url of ["javascript:alert(1)", "//example.com", "/\\example.com", "/\texample.com", "data:text/html,hello", "https://a:b@example.com/"]) {
    assert.equal(isCarouselDestination(url), false, url);
  }
});

test("carousel settings preserve order and visibility", () => {
  assert.deepEqual(parseCarouselSettings('{"order":21,"visible":false,"uploaded":true}'), { order: 21, visible: false, uploaded: true });
  assert.equal(parseCarouselSettings('{"order":0,"visible":true,"uploaded":true}'), null);
  assert.equal(parseCarouselSettings("not JSON"), null);
});

test("removal is distinct from hiding a carousel image", () => {
  assert.equal(parseCarouselSettings('{"order":10,"visible":false,"uploaded":false}')?.removed, undefined);
  assert.equal(parseCarouselSettings('{"order":10,"visible":false,"uploaded":false,"removed":true}')?.removed, true);
});

test("carousel uploads preserve proportions and are stored as bounded WebP images", async () => {
  const input = await sharp({ create: { width: 1600, height: 800, channels: 3, background: "#ee674d" } }).jpeg().toBuffer();
  const value = await prepareCarouselImage(input);
  assert.equal(await validateCarouselImage(value), true);
  const image = await sharp(decodeCarouselImage(value)!).metadata();
  assert.equal(image.format, "webp");
  assert.equal(image.width, 1280);
  assert.equal(image.height, 640);
  assert.equal(await validateCarouselImage("data:image/webp;base64,YmFk"), false);
  await assert.rejects(prepareCarouselImage(Buffer.from("not an image")));
});
