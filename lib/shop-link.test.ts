import assert from "node:assert/strict";
import test from "node:test";
import { paperArtFooter, paperArtHeader } from "./paper-art-shell";
import { parseShopLink } from "./shop-link";

test("store links accept full and short HTTPS links while preserving query parameters", () => {
  for (const url of ["https://tw.shp.ee/example", "https://shopee.tw/example?source=site&ref=menu"]) {
    assert.equal(parseShopLink(" " + url + " "), url);
  }
  for (const url of ["", "/categories", "http://shopee.tw/shop", "https://", "javascript:alert(1)",
    "https://user:password@shopee.tw", "https://shopee.tw/a\\b", "https://shopee.tw/a\tb"]) {
    assert.equal(parseShopLink(url), null, url);
  }
});

test("the standalone studio uses the saved link and escapes its query string", () => {
  const url = "https://shopee.tw/example?source=site&ref=menu";
  for (const html of [paperArtHeader(url), paperArtFooter(url)]) {
    assert.match(html, /href="https:\/\/shopee\.tw\/example\?source=site&amp;ref=menu"/);
    assert.doesNotMatch(html, /fy2WKTyh/);
  }
});
