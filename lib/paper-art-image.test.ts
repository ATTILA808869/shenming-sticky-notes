import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { createCardPreview, decodeCardImage, prepareCardImage, validateStoredCardImage } from "./paper-art-image";

const width = 40;
const height = 40;

async function createPng(pixel: (x: number, y: number) => number[]) {
  const pixels = Buffer.from(Array.from({ length: width * height }, (_, i) => pixel(i % width, Math.floor(i / width))).flat());
  return sharp(pixels, { raw: { width, height, channels: 4 } }).png().toBuffer();
}

async function alpha(image: string, x: number, y: number) {
  const output = await sharp(decodeCardImage(image)!.data).ensureAlpha().raw().toBuffer();
  return output[(x + y * width) * 4 + 3];
}

test("removes white background but leaves enclosed white details opaque", async () => {
  const input = await createPng((x, y) => x > 9 && x < 30 && y > 9 && y < 30 && !(x === 20 && y === 20)
    ? [210, 70, 25, 255] : [255, 255, 255, 255]);
  const result = await prepareCardImage(input);
  assert.equal(result.status, "removed");
  assert.equal(await alpha(result.processed, 0, 0), 0);
  assert.equal(await alpha(result.processed, 10, 10), 255);
  assert.equal(await alpha(result.processed, 20, 20), 255);
  assert.equal(await alpha(result.original, 0, 0), 255);
  assert.ok(await validateStoredCardImage(result.processed));
});

test("preserves existing transparency", async () => {
  const input = await createPng((x, y) => [230, 68, 30, x === y ? 128 : 0]);
  const result = await prepareCardImage(input);
  assert.equal(result.status, "transparent");
  assert.equal(result.original, result.processed);
  assert.equal(await alpha(result.processed, 5, 5), 128);
});

test("keeps complex backgrounds and blank cards intact", async () => {
  const complex = await createPng((x, y) => [x * 6, y * 6, (x + y) * 3, 255]);
  const blank = await createPng(() => [255, 255, 255, 255]);
  for (const image of [complex, blank]) {
    const result = await prepareCardImage(image);
    assert.equal(result.status, "unchanged");
    assert.equal(result.original, result.processed);
  }
});

test("rejects non-images and declared formats that do not match the image", async () => {
  await assert.rejects(prepareCardImage(Buffer.from("not an image")));
  const input = await createPng(() => [255, 255, 255, 255]);
  assert.equal(await validateStoredCardImage("data:image/jpeg;base64," + input.toString("base64")), false);
  assert.equal(await validateStoredCardImage("data:image/png;base64,a"), false);
});

test("public previews reduce the longest edge, preserve transparency and do not enlarge small cards", async () => {
  const icon = await sharp({ create: { width: 384, height: 256, channels: 4, background: "#de693c" } }).png().toBuffer();
  const full = await sharp({ create: { width: 768, height: 512, channels: 4, background: "#00000000" } })
    .composite([{ input: icon, gravity: "center" }]).png().toBuffer();
  const preview = await createCardPreview(full);
  const meta = await sharp(preview).metadata();
  assert.equal(meta.format, "webp");
  assert.equal(meta.width, 256);
  assert.equal(meta.height, 171);
  assert.equal(meta.hasAlpha, true);

  const { data, info } = await sharp(preview).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal(data[3], 0);
  assert.equal(data[(Math.floor(info.height / 2) * info.width + Math.floor(info.width / 2)) * 4 + 3], 255);
  const small = await createCardPreview(await createPng(() => [200, 60, 20, 255]));
  assert.equal((await sharp(small).metadata()).width, width);
});
