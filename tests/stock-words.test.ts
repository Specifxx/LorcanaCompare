// A pre-order is not "in stock" (lib/stock-words.ts; 2026-12-22).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { priceOf, productById, sets } from "../src/lib/data";
import { sealedInSet } from "../src/lib/hubs";
import { isPreorder } from "../src/lib/preorders";
import { listingWords, markupOffers, productOffers, storeCounts } from "../src/lib/stock-words";
import type { Offer } from "../src/lib/site-types";

const offer = (o: Partial<Offer>): Offer => ({ source: "a", market: "US", currency: "USD", cents: 10000, inStock: true, url: "https://x.example", title: "x", ...o });

test("stores that have it and stores that only take pre-orders are counted apart, each store once", () => {
  const rows = [offer({}), offer({ preorder: true }), offer({ source: "b", preorder: true }), offer({ source: "b", preorder: true }), offer({ source: "c", inStock: false }), offer({ source: "d", stale: true }), offer({ source: "tcgplayer" }), offer({ source: "ebay" })];
  assert.deepEqual(storeCounts(rows), { available: 1, preorders: 1 });
  assert.deepEqual(storeCounts([]), { available: 0, preorders: 0 });
});

test("the listings line names both kinds", () => {
  assert.equal(listingWords([offer({}), offer({}), offer({ preorder: true }), offer({ inStock: false })]), "2 in-stock listings and 1 pre-order listing worldwide");
  assert.equal(listingWords([offer({})]), "1 in-stock listing worldwide");
  assert.equal(listingWords([offer({ preorder: true }), offer({ preorder: true })]), "2 pre-order listings worldwide");
  assert.equal(listingWords([offer({ inStock: false })]), "No in-stock listings right now");
});

test("the markup says PreOrder only when nothing ships, and a cheaper pre-order never sets an in-stock price", () => {
  const live = offer({ cents: 9000 });
  const pre = offer({ source: "b", cents: 7000, preorder: true });
  const abroad = offer({ source: "c", market: "UK", currency: "GBP", cents: 100 });
  assert.deepEqual(markupOffers([pre, live, abroad]), { offers: [live], availability: "https://schema.org/InStock" });
  assert.deepEqual(markupOffers([pre, abroad]), { offers: [pre], availability: "https://schema.org/PreOrder" });
  assert.deepEqual(markupOffers([abroad]).offers, []);
});

test("before release every row is a pre-order, a marketplace's too, and nothing else about it changes", () => {
  const rows = [offer({ source: "tcgplayer" }), offer({ source: "b", inStock: false }), offer({ preorder: true })];
  assert.deepEqual(productOffers(rows, true), [{ ...rows[0], preorder: true }, rows[1], rows[2]]);
  assert.equal(productOffers(rows, false), rows);
  const next = sets().filter((s) => isPreorder(s)).flatMap((s) => sealedInSet(s.id));
  for (const p of next) {
    const shown = productOffers(priceOf(p.id).offers, true);
    assert.equal(storeCounts(shown).available, 0, productById(p.id)!.name);
    assert.equal(markupOffers(shown).availability, "https://schema.org/PreOrder");
  }
});

test("the price table, the phone's buy block, the quick view and the pre-order page all use the rule", () => {
  const read = (f: string) => readFileSync(f, "utf8");
  assert.match(read("src/components/PriceTable.tsx"), /storeCounts\(inStock\)/);
  assert.match(read("src/components/PriceTable.tsx"), /<StockAge [^>]*preorder=\{o\.preorder\}/);
  assert.match(read("src/components/CardBuy.tsx"), /<StockAge [^>]*preorder=\{best\.preorder\}/);
  for (const f of ["src/app/card/[slug]/page.tsx", "src/app/api/quick/[slug]/route.ts", "src/app/preorders/[slug]/page.tsx"]) assert.match(read(f), /productOffers\(/, f);
  assert.doesNotMatch(read("src/app/card/[slug]/page.tsx"), /schema\.org\/InStock/);
});
