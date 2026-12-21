import assert from "node:assert/strict";
import { test } from "node:test";
import { checkCardImage, isLast5, paymentNotice, printPrice } from "./print-shop";

test("price comes from the table plus shipping", () => {
  const p = printPrice("BC02", 2, 200, "DELIVERY")!;
  assert.equal(p.price, 330);
  assert.equal(p.total, 430);
  assert.equal(printPrice("BC08", 1, 500, "PICKUP")!.total, 920);
  assert.equal(printPrice("BC02", 3, 200, "DELIVERY"), null);
  assert.equal(printPrice("BC02", 2, 250, "DELIVERY"), null);
  assert.equal(printPrice("NOPE", 2, 200, "DELIVERY"), null);
  assert.equal(printPrice("BC02", 2, 200, "SHIP"), null);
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
