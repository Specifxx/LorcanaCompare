import { test } from "node:test";
import assert from "node:assert/strict";
import { ebayBand, ebayBandOf, ebayReferenceUsd, ebayTrusted, tcgplayerOfferCents } from "@/lib/import/sanity";

test("a TCGplayer low under half the market shows the market price", () => {
  // Hyperia City booster box, 2026-10-27: low $1.00, market $150.67.
  assert.equal(tcgplayerOfferCents([100], 15067), 15067);
  assert.equal(tcgplayerOfferCents([13999], 15067), 13999);
  assert.equal(tcgplayerOfferCents([], 15067), 15067);
  assert.equal(tcgplayerOfferCents([500], null), 500);
  assert.equal(tcgplayerOfferCents([1], 15), 1);
  assert.equal(tcgplayerOfferCents([], null), null);
});

test("eBay rows need a reference and must sit within 0.25x-4x of it", () => {
  // Stardust Trails booster pack, 2026-10-27: no TCGplayer price, stores ~$5-12,
  // eBay rows at $74-$129 were booster boxes.
  const ref = ebayReferenceUsd(null, [12, 5.5, 6.65].map((d) => d * 100));
  assert.equal(ref, 550);
  assert.equal(ebayTrusted(8263, ref), false);
  assert.equal(ebayTrusted(700, ref), true);
  assert.equal(ebayTrusted(700, null), false);
  assert.equal(ebayReferenceUsd(15067, [100]), 15067);
});

// The prices are this site's own of 22 Dec 2026: what the shops asked (cheapest, median), TCGplayer's market, the eBay row, in cents.
const from = (cheapest: number, median: number) => [cheapest, median - 1, median, median + 1, median + 500];

test("an eBay price is held to what five or more shops ask: neither too good to be true nor far over them", () => {
  const kept = (cents: number, shops: number[], market: number | null) => { const b = ebayBand(shops, market); return cents >= b.min && cents <= b.max; };
  assert.equal(kept(15900, from(4999, 5000), 5416), false); // Archazia's Island trove "& Epcot Stitch Promo"
  assert.equal(kept(9999, from(4499, 5789), 5871), true); // Azurite Sea trove: dear, and still a price somebody pays
  assert.equal(kept(37865, from(41999, 50000), 41977), true); // The First Chapter booster box: a real discount
  assert.equal(kept(29000, from(41999, 50000), 41977), false);
  // Packs: the shops' prices are without postage, eBay's with it.
  assert.equal(kept(1700, from(499, 600), 701), true);
  assert.equal(kept(29000, from(41999, 50000).slice(1), 41977), true, "four shops are too few to judge by");
});

test("the band reads each shop once, in the market's own currency, and never a paid row", () => {
  const row = (source: string, cents: number, market = "US", inStock = true) => ({ source, market, cents, inStock });
  const five = [8000, 9500, 10000, 11000, 12000];
  const rows = [row("s0", 9000), ...five.map((c, i) => row(`s${i}`, c)), row("sold", 2000, "US", false), row("ebay", 1000), row("tcgplayer", 1100), row("amazon", 1200), row("ca", 1300, "CA")];
  assert.deepEqual(ebayBandOf(rows, "US", 9000, 1), ebayBand(five, 9000));
  assert.deepEqual(ebayBand(five, 9000), { min: 6000, max: 18300 });
  assert.deepEqual(ebayBandOf(five.map((c, i) => row(`s${i}`, c, "CA")), "CA", 9000, 1.4), { min: 6000, max: 18900 + 1120 });
  assert.deepEqual(ebayBandOf(rows, "CA", 9000, 1.4), { min: 0, max: Infinity });
  assert.deepEqual(ebayBandOf(undefined, "US", 9000, 1), { min: 0, max: Infinity });
});
