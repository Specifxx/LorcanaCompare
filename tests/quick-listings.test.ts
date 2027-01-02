// The quick view's eBay and TCGplayer listings lead it (owner, 2026-12-28).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { AdTile, CardAds } from "@/lib/card-ads";
import { quickTiles } from "@/lib/card-ads";
import { quickEbayTiles, quickTcgTiles, QUICK_EBAY_MAX, QUICK_TCG_MAX } from "@/lib/quick-listings";

const tile = (id: number, cents = 1000, currency = "USD", image: string | null = "x.jpg"): AdTile => ({ id, slug: `p-${id}`, name: `Product ${id}`, image, cents, currency, url: `https://www.ebay.com/itm/${id}`, ref: cents });
const many = (from: number, n: number, currency = "USD") => Array.from({ length: n }, (_, i) => tile(from + i, 1000 + i, currency));

test("this product's own listings lead, then its set's, no product twice; TCGplayer at its lowest listing", () => {
  const own: CardAds = { ebay: { US: [tile(1)] }, tcgplayer: [tile(1, 2000)] };
  const rest: CardAds = { ebay: { US: [tile(2), tile(1)], UK: [tile(3, 900, "GBP")] }, tcgplayer: [tile(2, 3000)] };
  const all = quickTiles(own, rest, (id) => (id === 1 ? 1850 : undefined), 8);
  assert.deepEqual(all.ebay.US!.map((t) => t.id), [1, 2]);
  assert.deepEqual(all.tcgplayer.map((t) => [t.id, t.cents]), [[1, 1850], [2, 3000]]);
});

test("a visitor sees their own eBay's listings; where those are few, eBay US's follow, each in its own currency", () => {
  const ads: CardAds = { ebay: { US: many(1, 12), UK: [tile(1, 900, "GBP")], AU: many(50, 5, "AUD") }, tcgplayer: [] };
  assert.equal(quickEbayTiles(ads, "US").length, QUICK_EBAY_MAX);
  assert.ok(quickEbayTiles(ads, "AU").every((x) => x.market === "AU" && x.t.currency === "AUD"));
  const uk = quickEbayTiles(ads, "UK");
  assert.deepEqual([uk[0].market, uk[0].t.currency, uk[1].market, uk[1].t.currency], ["UK", "GBP", "US", "USD"]);
  assert.equal(new Set(uk.map((x) => x.t.id)).size, uk.length);
});

test("nothing to list: no photo no tile; TCGplayer's block is not drawn, eBay's shows tagged searches (owner, 2027-01-02), an older cached answer is safe", () => {
  assert.deepEqual(quickEbayTiles({ ebay: { US: [tile(1, 1, "USD", null)] }, tcgplayer: [] }, "US"), []);
  assert.deepEqual(quickEbayTiles(undefined, "UK"), []);
  assert.deepEqual(quickTcgTiles(undefined), []);
  assert.equal(quickTcgTiles({ ebay: {}, tcgplayer: many(1, 9) }).length, QUICK_TCG_MAX);
  assert.equal((readFileSync("src/components/QuickListings.tsx", "utf8").match(/if \(!tiles\.length\) return null;/g) ?? []).length, 1);
});

test("the order: TCGplayer under the photo; eBay, the price history, then the price rows", () => {
  const qv = readFileSync("src/components/QuickView.tsx", "utf8");
  const at = (s: string) => {
    const i = qv.indexOf(s);
    assert.ok(i > 0, s);
    return i;
  };
  assert.ok(at("<QuickCheapest ") < at("<QuickTcgListings "));
  assert.ok(at("<QuickTcgListings ") < at("<QuickEbayListings "));
  assert.ok(at("<QuickEbayListings ") < at("<PriceHistory "));
  assert.ok(at("<PriceHistory ") < at("<PriceTable "));
  // A phone's one list keeps that order: TCGplayer 1, eBay 2, history 3, rows 4.
  for (const [what, order] of [["<QuickTcgListings ", 1], ["<QuickEbayListings ", 2]] as const) assert.match(qv.slice(at(what), at(what) + 220), new RegExp(`order-${order} `));
});

test("ads: labelled, sponsored, through /go under their own placements, never Amazon", () => {
  const s = readFileSync("src/components/QuickListings.tsx", "utf8");
  assert.equal((s.match(/Ad · live listings/g) ?? []).length, 2);
  assert.match(s, /const REL = "sponsored nofollow noopener"/);
  assert.equal((s.match(/href=\{goHref\(/g) ?? []).length, (s.match(/<a /g) ?? []).length);
  assert.equal((s.match(/rel=\{REL\}/g) ?? []).length, (s.match(/<a /g) ?? []).length);
  assert.match(s, /"quickview-ebay"/);
  assert.match(s, /"quickview-tcgplayer"/);
  assert.doesNotMatch(s, /amazon/i);
});
