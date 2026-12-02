import assert from "node:assert/strict";
import { test } from "node:test";
import { getPaperArtCardPage } from "./paper-art-card-list";
import type { PaperArtCardCategory } from "./paper-art-card";

const deity = "deity" as const;
const cards: { name: string; category?: PaperArtCardCategory }[] = [
  ...Array.from({ length: 87 }, (_, index) => ({ name: "三太子 " + String(index + 1).padStart(2, "0"), category: deity })),
  { name: "祝壽 ＡＢＣ", category: "blessing" },
  { name: "早期圖卡" }
];

test("paginates a collection with more than eighty deity cards", () => {
  const options = { category: deity, query: "", size: 20 as const };
  const first = getPaperArtCardPage(cards, { ...options, page: 1 });
  assert.equal(first.total, 87);
  assert.equal(first.pages, 5);
  assert.equal(first.cards.length, 20);
  const last = getPaperArtCardPage(cards, { ...options, page: 10 });
  assert.equal(last.current, 5);
  assert.equal(last.offset, 80);
  assert.equal(last.cards.length, 7);
  assert.equal(last.cards.at(-1)?.name, "三太子 87");
});

test("matches partial names, multiple terms and full-width letters or digits", () => {
  assert.equal(getPaperArtCardPage(cards, { category: deity, query: "太子　０３", page: 1, size: 10 }).cards[0]?.name, "三太子 03");
  assert.equal(getPaperArtCardPage(cards, { category: "blessing", query: "abc", page: 1, size: 20 }).total, 1);
  assert.equal(getPaperArtCardPage(cards, { category: deity, query: "abc", page: 1, size: 20 }).total, 0);
  assert.equal(getPaperArtCardPage(cards, { category: "uncategorized", query: "圖卡", page: 1, size: 10 }).total, 1);
});
