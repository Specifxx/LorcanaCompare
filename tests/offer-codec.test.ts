import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeOffer, encodeOffer } from "../src/lib/offer-codec";
import type { Offer } from "../src/lib/site-types";

test("stale flag round-trips through the tuple (owner, 2026-12-02)", () => {
  const stale: Offer = { source: "ebay", market: "US", currency: "USD", cents: 1200, inStock: false, stale: true, checkedAt: "2026-11-27T10:00:00.000Z", url: "https://www.ebay.com/itm/1", title: "", shippingCents: 0 };
  const t = encodeOffer(stale);
  assert.ok(t);
  const back = decodeOffer(t!);
  assert.equal(back?.stale, true);
  assert.equal(back?.inStock, false);
  assert.equal(back?.checkedAt, "2026-11-27T10:00:00.000Z");
  const fresh: Offer = { ...stale, inStock: true, stale: undefined };
  assert.equal(decodeOffer(encodeOffer(fresh)!)?.stale, undefined, "a fresh row carries no stale flag");
  const store: Offer = { source: "tcgplayer", market: "US", currency: "USD", cents: 900, inStock: false, stale: true, url: "https://www.tcgplayer.com/product/1", title: "" };
  assert.equal(decodeOffer(encodeOffer(store)!)?.stale, true, "a stale TCGplayer row round-trips too");
});
