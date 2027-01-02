import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// The product pages in the quick view's order (owner, 2026-12-30: "I want that structure for our item pages as well ... Right now we
// have the best price on the item page. I don't like that."). Left: photo and name, TCGplayer's listings. Right: eBay's, history, prices.
const PAGES: [string, string[]][] = [
  ["src/app/card/[slug]/page.tsx", ["data-item=\"head\"", "<QuickTcgListings page", "data-item=\"main\"", "<QuickEbayListings page", "<PriceHistory", "<PriceTable"]],
];

test("photo and name, TCGplayer's listings, then eBay's, the price history and the price rows", () => {
  for (const [f, parts] of PAGES) {
    const s = readFileSync(f, "utf8");
    let at = -1;
    for (const k of parts) {
      const i = s.indexOf(k, at + 1);
      assert.ok(i > at, `${f}: ${k}`);
      at = i;
    }
  }
});

test("a phone reads the same order in one column", () => {
  for (const [f] of PAGES) {
    const s = readFileSync(f, "utf8");
    for (const [k, part] of [[1, 'data-item="head"'], [2, 'data-item="tcg"'], [3, 'data-item="ebay"'], [5, 'data-item="actions"']] as const) assert.match(s, new RegExp(`order-${k} [^\n]*${part}`), f);
    assert.match(s, /id="history" className="order-4 /);
    assert.match(s, /id="prices" className="order-6 /);
  }
});

test("no best-price box on a product page", () => {
  for (const [f] of PAGES) assert.doesNotMatch(readFileSync(f, "utf8"), /CardTopBuy|BestNow|JumpLinks|cheapest at \{sourceNameServer/, f);
});
