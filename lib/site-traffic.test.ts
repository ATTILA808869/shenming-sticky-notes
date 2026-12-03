import assert from "node:assert/strict";
import test from "node:test";
import { publicTrafficPath, shiftTrafficDay, taipeiDay, trafficRange, trafficSource } from "./site-traffic";

test("report dates shift at midnight in Taipei", () => {
  assert.equal(taipeiDay(new Date("2026-12-02T15:59:59Z")), "2026-12-02");
  assert.equal(taipeiDay(new Date("2026-12-02T16:00:00Z")), "2026-12-03");
  assert.equal(shiftTrafficDay("2026-12-03", -6), "2026-11-27");
  assert.equal(trafficRange("30"), "30");
  assert.equal(trafficRange("invalid"), "7");
});

test("only known public routes can be recorded", () => {
  assert.equal(publicTrafficPath("/paper-art/"), "/paper-art");
  assert.equal(publicTrafficPath("/blog/%E9%97%9C%E5%85%AC"), "/blog/關公");
  for (const path of ["/admin/traffic", "/games/nezha", "/games/nezha/gm", "/api/site-traffic", "/about?email=private", "/blog/%", "/blog/../admin"]) {
    assert.equal(publicTrafficPath(path), null, path);
  }
});

test("source grouping stores only a validated external domain or direct label", () => {
  assert.equal(trafficSource("l.Instagram.com", "example.com"), "instagram.com");
  assert.equal(trafficSource("www.google.com.tw", "example.com"), "google.com.tw");
  assert.equal(trafficSource("www.example.com", "example.com"), null);
  assert.equal(trafficSource("direct", "example.com"), "direct");
  assert.equal(trafficSource("https://instagram.com/username?private=1", "example.com"), null);
});
