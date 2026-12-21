import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inLaunchWindow, launchAlertId, launchBoardRows, launchPrices, launchSignupOpen, LAUNCH_WINDOW_DAYS } from "../src/lib/launch";
import type { Offer } from "../src/lib/site-types";

// Launch fortnight (owner, 2026-12-21).
const set = { slug: "into-the-inkdark", upcoming: false, releasedOn: "2027-02-05" };
const o = (over: Partial<Offer>): Offer => ({ source: "storea", market: "US", currency: "USD", cents: 10000, inStock: true, url: "https://x", title: "", ...over });

test("launch window: released, for LAUNCH_WINDOW_DAYS; signup open before and during", () => {
  assert.equal(inLaunchWindow(set, "2027-02-04"), false);
  assert.equal(inLaunchWindow(set, "2027-02-05"), true);
  assert.equal(inLaunchWindow(set, "2027-03-30"), false);
  assert.equal(launchSignupOpen(set, "2027-01-05"), true);
  assert.equal(launchSignupOpen(set, "2027-02-10"), true);
  assert.ok(LAUNCH_WINDOW_DAYS >= 30);
  assert.equal(launchAlertId(set), "launch:into-the-inkdark");
});

test("launch feed price: in stock, never eBay, Amazon, a pre-order row or a stale row", () => {
  const p = launchPrices([{ offers: [o({ source: "ebay", cents: 5000 }), o({ source: "amazon", cents: 6000 }), o({ cents: 7000, preorder: true }), o({ cents: 7500, stale: true }), o({ cents: 9000, inStock: false }), o({ cents: 11000 }), o({ source: "tcgplayer", cents: 10500 }), o({ market: "UK", currency: "GBP", cents: 8000 })] }]);
  assert.deepEqual(p, { US: 10500, UK: 8000 });
});

test("launch board counts stores only, per market", () => {
  const rows = launchBoardRows([{ slug: "box", name: "Box", box: true, offers: [o({ source: "tcgplayer", cents: 9000 }), o({ source: "a", cents: 12000 }), o({ source: "b", cents: 11000, inStock: false }), o({ source: "c", market: "AU", currency: "AUD", cents: 20000 })] }]);
  assert.deepEqual(rows.US, [{ slug: "box", name: "Box", inStock: 1, soldOut: 1, lowestCents: 12000, box: true }]);
  assert.equal(rows.AU?.[0].inStock, 1);
});

test("the pre-order page carries the alert and, after release, the board; the feed carries the launch item", () => {
  const page = readFileSync("src/app/preorders/[slug]/page.tsx", "utf8");
  assert.match(page, /launchSignupOpen\(s\) && <LaunchAlert/);
  assert.match(page, /!pre && inLaunchWindow\(s\)/);
  assert.match(readFileSync("src/lib/alert-feed.ts", "utf8"), /launchAlertId\(set\)/);
});
