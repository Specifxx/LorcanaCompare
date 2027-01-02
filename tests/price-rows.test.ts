import { test } from "node:test";
import assert from "node:assert/strict";
import { priceRows, totalCents } from "../src/lib/price-rows";
import type { Offer } from "../src/lib/site-types";

const o = (source: string, market: Offer["market"], cents: number, inStock = true): Offer => ({ source, market, currency: market === "US" ? "USD" : "AUD", cents, inStock, url: "", title: "" });

test("in-stock rows first, cheapest item price first, and that row is the cheapest", () => {
  const r = priceRows([o("a", "US", 900, false), o("b", "US", 1500), o("ebay", "US", 1200), o("c", "AU", 100)], "US");
  assert.deepEqual(r.inStock.map((x) => x.source), ["ebay", "b"]);
  assert.deepEqual(r.outOfStock.map((x) => x.source), ["a"]);
  assert.equal(r.cheapest?.source, "ebay", "eBay carries the best price when it is genuinely cheaper than every store (owner, 2026-11-18)");
  assert.deepEqual(r.refs, []);
});

test("outside the US, TCGplayer and eBay US are references, never the cheapest", () => {
  const r = priceRows([o("tcgplayer", "US", 50), o("ebay", "US", 40), o("x", "US", 10), o("au1", "AU", 3000, false)], "AU");
  assert.equal(r.cheapest, null);
  assert.deepEqual(r.refs.map((x) => x.source), ["ebay", "tcgplayer"]);
  assert.deepEqual(r.outOfStock.map((x) => x.source), ["au1"]);
});

test("paidAlternative: eBay or TCGplayer within 50% when a store is cheapest, with how much more it is", () => {
  const r = priceRows([o("store1", "US", 1000), o("store2", "US", 1050), o("tcgplayer", "US", 1080), o("ebay", "US", 1100)], "US");
  assert.equal(r.cheapest?.source, "store1");
  assert.equal(r.paidAlternative?.offer.source, "tcgplayer");
  assert.equal(r.paidAlternative?.pctMore, 8);
  assert.equal(priceRows([o("store1", "US", 1000), o("tcgplayer", "US", 1501)], "US").paidAlternative, null, "past the band");
  assert.equal(priceRows([o("tcgplayer", "US", 900), o("store1", "US", 1000)], "US").paidAlternative, null, "the cheapest already pays");
  assert.equal(priceRows([o("ebay", "US", 900), o("store1", "US", 1000)], "US").cheapest?.source, "ebay", "eBay is the cheapest when it is");
  assert.equal(priceRows([o("ebay", "US", 900), o("store1", "US", 1000)], "US").paidAlternative, null, "never an alternative cheaper than the cheapest");
  assert.equal(priceRows([o("amazon", "US", 800), o("store1", "US", 1000)], "US").cheapest?.source, "store1", "Amazon is never the cheapest");
  assert.equal(priceRows([o("tcgplayer", "US", 1000), o("au1", "AU", 1000)], "AU").paidAlternative, null, "a US reference is never a local alternative");
});

test("display: TCGplayer and eBay always first, then the stores by delivered total, cheapest unchanged (owner, 2026-12-02)", () => {
  const us = priceRows([o("store1", "US", 1000), o("tcgplayer", "US", 1100), o("store2", "US", 1050), o("ebay", "US", 1300), o("store3", "US", 900, false)], "US");
  assert.deepEqual(us.display.map((x) => x.source), ["tcgplayer", "ebay", "store1", "store2", "store3"]);
  assert.deepEqual(us.pinned.map((x) => x.source), ["tcgplayer", "ebay"]);
  assert.deepEqual(priceRows([o("ebay", "US", 1000), o("tcgplayer", "US", 1100)], "US").pinned.map((x) => x.source), ["tcgplayer", "ebay"], "eBay cheaper");
  assert.deepEqual(priceRows([o("ebay", "US", 1100), o("tcgplayer", "US", 1100)], "US").pinned.map((x) => x.source), ["tcgplayer", "ebay"], "a tie: TCGplayer still first");
  assert.equal(us.cheapest?.source, "store1");
  const au = priceRows([o("au1", "AU", 3000), o("tcgplayer", "US", 50), o("ebay", "US", 40)], "AU");
  assert.deepEqual(au.display.map((x) => x.source), ["tcgplayer", "ebay", "au1"]);
  assert.equal(au.cheapest?.source, "au1");
  const none = priceRows([o("store1", "US", 1000)], "US");
  assert.deepEqual(none.pinned, []);
});

test("ordering and cheapest use the delivered total, not the item price (BUG-05)", () => {
  const withShip = (source: string, cents: number, shippingCents: number | null): Offer => ({ source, market: "US", currency: "USD", cents, shippingCents, inStock: true, url: "", title: "" });
  const r = priceRows([withShip("a", 900, 500), withShip("b", 1000, 0)], "US");
  assert.deepEqual(r.inStock.map((x) => x.source), ["b", "a"], "the dearer item with free postage is cheaper delivered");
  assert.equal(r.cheapest?.source, "b");
  assert.equal(totalCents(withShip("a", 900, 500)), 1400);
  assert.equal(totalCents(withShip("a", 900, null)), 900, "unknown postage: the item price");
});

const staleO = (source: string, market: Offer["market"], cents: number): Offer => ({ source, market, currency: market === "US" ? "USD" : "AUD", cents, inStock: false, stale: true, checkedAt: "2026-11-27T10:00:00.000Z", url: "", title: "" });

test("stale marketplace rows: kept with their last price, never the best price, above the live stores (owner, 2026-12-02)", () => {
  const r = priceRows([o("store1", "US", 1000), staleO("ebay", "US", 500), staleO("tcgplayer", "US", 600), o("store2", "US", 900, false)], "US");
  assert.deepEqual(r.stale.map((x) => x.source), ["ebay", "tcgplayer"]);
  assert.deepEqual(r.inStock.map((x) => x.source), ["store1"]);
  assert.deepEqual(r.outOfStock.map((x) => x.source), ["store2"], "a stale row is not an out-of-stock row");
  assert.equal(r.cheapest?.source, "store1", "a stale eBay row at half the store price is never the cheapest");
  assert.equal(r.paidAlternative, null, "a stale row is never the paid alternative");
  assert.deepEqual(r.display.map((x) => x.source), ["tcgplayer", "ebay", "store1", "store2"]);
});

test("stale rows are the only marketplace rows: the table still has them, with no live row", () => {
  const r = priceRows([staleO("ebay", "US", 1200)], "US");
  assert.deepEqual(r.display.map((x) => x.source), ["ebay"]);
  assert.equal(r.cheapest, null);
});

const ship = (source: string, cents: number, shippingCents: number | null, measured = true): Offer => ({ ...o(source, "US", cents), shippingCents, ...(measured && shippingCents != null ? { shippingMeasuredAt: "2026-12-14" } : {}) });

test("the tag and the page's headline agree: one row both ways is just 'Best price' (2026-12-22)", () => {
  const r = priceRows([ship("a", 4000, 500), ship("b", 4400, 0), ship("c", 4600, null)], "US");
  assert.equal(r.cheapest?.source, "b", "$44.00 free beats $40.00 + $5.00");
  assert.equal(r.bestNote, "delivered");
  assert.equal(r.lowestItem?.source, "a", "the $40.00 the headline names is marked in the table");
  const one = priceRows([ship("a", 4000, 200), ship("b", 4400, 0), ship("c", 4600, null)], "US");
  assert.equal(one.cheapest?.source, "a");
  assert.equal(one.bestNote, null);
  assert.equal(one.lowestItem, null);
});

test("a cheaper shop whose shipping is unknown: the known total is 'Best price delivered', the shop is 'Lowest item price'", () => {
  const r = priceRows([ship("a", 3999, null), ship("b", 4200, 464), o("tcgplayer", "US", 4500)], "US");
  assert.equal(r.cheapest?.source, "b");
  assert.equal(r.bestNote, "delivered");
  assert.equal(r.lowestItem?.source, "a");
  const byItem = priceRows([ship("a", 3999, null), ship("b", 4200, 464), o("tcgplayer", "US", 4500)], "US", "price");
  assert.equal(byItem.cheapest?.source, "a");
  assert.equal(byItem.bestNote, "before shipping");
  assert.equal(byItem.lowestItem, null, "the tag is already on it");
});

test("no shop's shipping is known: nothing is said about delivery", () => {
  const r = priceRows([ship("a", 3999, null), ship("b", 4200, null), o("tcgplayer", "US", 4500)], "US");
  assert.equal(r.cheapest?.source, "a");
  assert.equal(r.bestNote, null);
  assert.equal(r.lowestItem, null);
});

test("eBay is not refused for asking less than a dear shop, only for asking far less than every shop", () => {
  const ebay = (cents: number, post: number): Offer => ({ ...o("ebay", "US", cents), shippingCents: post });
  // One shop has a known total ($14.99) and it is a dear one; another asks $6.98 before unknown shipping. eBay's $8.50 delivered is real.
  const r = priceRows([ship("dear", 1499, 0), ship("cheap", 698, null), ebay(500, 350)], "US");
  assert.equal(r.cheapest?.source, "ebay");
  assert.equal(r.bestNote, "delivered");
  assert.equal(r.lowestItem, null, "eBay's own item price is lower than the shop's");
  const wrong = priceRows([ship("dear", 1499, 0), ship("cheap", 698, null), ebay(300, 100)], "US");
  assert.equal(wrong.cheapest?.source, "dear", "$4.00 delivered is under 75% of the lowest shop price: a wrong product, not a deal");
});

test("the phone's second line names the cheaper of eBay and TCGplayer, whichever's postage is known", () => {
  const ebay: Offer = { ...o("ebay", "US", 2000), shippingCents: 595 };
  const r = priceRows([o("store1", "US", 2400), o("tcgplayer", "US", 2495), ebay], "US");
  assert.equal(r.cheapest?.source, "store1");
  assert.equal(r.paidAlternative?.offer.source, "tcgplayer", "$24.95 on TCGplayer, not $25.95 on eBay");
});
