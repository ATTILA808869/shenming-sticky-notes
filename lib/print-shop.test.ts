import assert from "node:assert/strict";
import { test } from "node:test";
import { cardCrop, checkCardImage, defaultPricing, isLast5, parsePricing, printPrice } from "./print-shop";

const P = defaultPricing;

test("price comes from the table plus shipping", () => {
  const p = printPrice(P, "BC02", 2, 200, "DELIVERY")!;
  assert.equal(p.price, 330);
  assert.equal(p.total, 430);
  assert.equal(printPrice(P, "BC08", 1, 500, "PICKUP")!.total, 980);
  assert.equal(printPrice(P, "BC02", 3, 200, "DELIVERY"), null);
  assert.equal(printPrice(P, "BC02", 2, 250, "DELIVERY"), null);
  assert.equal(printPrice(P, "NOPE", 2, 200, "DELIVERY"), null);
  assert.equal(printPrice(P, "BC02", 2, 200, "SHIP"), null);
});

test("card images: ratio and resolution", () => {
  assert.deepEqual(checkCardImage(1087, 661), { ok: true });
  assert.deepEqual(checkCardImage(661, 1087), { ok: true });
  assert.equal(checkCardImage(1000, 1000).ok, false);
  assert.equal(checkCardImage(2000, 600).ok, false);
  const low = checkCardImage(460, 280);
  assert.ok(low.ok && low.warning);
});

test("last five digits", () => {
  assert.ok(isLast5("01234"));
  assert.ok(!isLast5("1234") && !isLast5("12a45") && !isLast5(12345));
});

test("saved pricing: edits, new items, disabled items and bad data", () => {
  const saved = parsePricing(JSON.stringify({
    materials: [
      { code: "BC02", name: "雙面霧卡", enabled: true, prices: { 1: { 200: 300, 300: null, 500: 500 }, 2: { 200: 350, 300: 0, 500: -1 } } },
      { code: "N1", name: "新紙", enabled: true, prices: { 1: { 200: 999 }, 2: {} } },
      { code: "BC08", name: "星幻紙", enabled: false, prices: { 1: { 200: 490 }, 2: {} } }
    ],
    shipping: { DELIVERY: { fee: 80, enabled: true }, PICKUP: { fee: 0, enabled: false } }
  }));
  assert.equal(printPrice(saved, "BC02", 1, 200, "DELIVERY")!.total, 380);
  assert.equal(printPrice(saved, "BC02", 1, 300, "DELIVERY"), null);
  assert.equal(printPrice(saved, "BC02", 2, 300, "DELIVERY"), null);
  assert.equal(printPrice(saved, "N1", 1, 200, "DELIVERY")!.price, 999);
  assert.equal(printPrice(saved, "BC08", 1, 200, "DELIVERY"), null, "disabled item");
  assert.equal(printPrice(saved, "BC02", 1, 200, "PICKUP"), null, "pickup off");
  assert.equal(parsePricing("not json"), defaultPricing);
  assert.equal(parsePricing(JSON.stringify({ materials: [] })), defaultPricing);
});

test("bleed guess from the image ratio", async () => {
  const { guessBleed } = await import("./print-shop");
  assert.equal(guessBleed(1087, 661), "INCLUDED"); // 92×56 at 300 dpi
  assert.equal(guessBleed(1063, 638), "TRIM"); // 90×54 at 300 dpi
  assert.equal(guessBleed(661, 1087), "INCLUDED");
});


test("off-ratio cards are cut to the card, centred", () => {
  const c = checkCardImage(1063, 709);
  assert.equal(c.ok && c.crop, true);
  assert.deepEqual(cardCrop(1063, 709), { left: 0, top: 31, width: 1063, height: 647 });
  assert.deepEqual(cardCrop(1000, 400), { left: 171, top: 0, width: 657, height: 400 });
  assert.equal(checkCardImage(1087, 661).ok && "crop" in checkCardImage(1087, 661), false);
});
