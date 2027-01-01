import test from "node:test";
import assert from "node:assert/strict";
import { sealedHubs } from "../src/lib/hubs";
import { cheapestUsStore, typeAnswer, typeFaq, typeNoun, typeRows, typeTitle } from "../src/lib/type-list";
import type { Offer } from "../src/lib/site-types";

const offer = (o: Partial<Offer>): Offer => ({ source: "shop", market: "US", currency: "USD", cents: 5000, inStock: true, url: "https://x.example", title: "x", ...o });

test("the cheapest store is a US store in stock, never eBay, Amazon, TCGplayer or a stale row", () => {
  const best = [offer({ source: "ebay", cents: 1 }), offer({ source: "amazon", cents: 2 }), offer({ source: "tcgplayer", cents: 3 }), offer({ cents: 4, stale: true }), offer({ cents: 5, inStock: false }), offer({ market: "UK", currency: "GBP", cents: 6 }), offer({ source: "b", cents: 900 }), offer({ source: "a", cents: 800 })];
  assert.equal(cheapestUsStore(best)?.source, "a");
  assert.equal(cheapestUsStore([]), null);
});

test("a product's own name keeps its capitals", () => {
  assert.equal(typeNoun("Booster boxes"), "booster boxes");
  assert.equal(typeNoun("Illumineer's Troves"), "Illumineer's Troves");
});

test("every type page lists its products oldest first and only claims a count when each set has one product", () => {
  for (const h of sealedHubs()) {
    const rows = typeRows(h.items, "2026-12-22");
    assert.deepEqual(rows.map((r) => r.releasedOn), rows.map((r) => r.releasedOn).slice().sort(), h.slug);
    assert.doesNotMatch(typeAnswer(h, rows, "22 December 2026"), /undefined|NaN|\$0/, h.slug);
    const out = rows.filter((r) => !r.upcoming);
    const counted = typeFaq(h, rows, null).some((f) => /^How many/.test(f.q));
    if (counted) assert.equal(new Set(out.map((r) => r.set)).size, out.length, h.slug);
    for (const f of typeFaq(h, rows, null)) assert.doesNotMatch(f.a, /undefined|NaN|eBay|Amazon/, h.slug);
  }
});

test("a type with a published MSRP says so in its title, and the title fits", () => {
  const troves = typeTitle({ slug: "illumineers-trove", label: "Illumineer's Troves" });
  assert.equal(troves, "Lorcana Illumineer's Troves in order: MSRP and prices");
  assert.ok(troves.length <= 60);
  assert.equal(typeTitle({ slug: "booster-box", label: "Booster boxes" }), "Lorcana booster boxes — prices for every set");
});
