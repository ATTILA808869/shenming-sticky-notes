import assert from "node:assert/strict";
import { test } from "node:test";
import { checkCardImage, defaultPricing, isLast5, parsePricing, paymentNotice, printPrice } from "./print-shop";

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

test("last five digits and the notice text", () => {
  assert.ok(isLast5("01234"));
  assert.ok(!isLast5("1234") && !isLast5("12a45") && !isLast5(12345));
  const t = paymentNotice({ orderNo: "P261222-ABCD", name: "林小晴", total: 430, last5: "54321" });
  assert.match(t, /已完成轉帳通知/);
  assert.match(t, /P261222-ABCD/);
  assert.match(t, /NT\$430/);
  assert.match(t, /54321/);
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

test("LINE link opens the official chat with the notice typed in", async () => {
  const { lineMessageUrl } = await import("./print-shop");
  assert.equal(lineMessageUrl("已付款 A&B"), "https://line.me/R/oaMessage/%40509nbhbb/?" + encodeURIComponent("已付款 A&B"));
});
