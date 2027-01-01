// A buy click says whether it was for a case, a box or a bundle (lib/buy-tier.ts, 2027-01-01): the product number in the link never could.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buyTier, type BuyContext } from "../src/lib/buy-tier";

const at = (c: Partial<BuyContext>): BuyContext => ({ ad: null, tile: [], path: "/", ...c });

test("a price row counts as the page's product", () => {
  assert.equal(buyTier(at({ path: "/card/some-set-booster-box" })), "box");
  assert.equal(buyTier(at({ path: "/card/some-set-booster-box-case" })), "case");
  assert.equal(buyTier(at({ path: "/card/some-set-booster-pack" })), "other");
});

test("a list row counts as the one product it links to", () => {
  assert.equal(buyTier(at({ path: "/sealed", tile: ["/card/some-set-booster-box", "/card/some-set-booster-box"] })), "box");
  assert.equal(buyTier(at({ path: "/card/some-set-booster-pack", tile: ["/card/some-set-booster-box-case"] })), "case");
  assert.equal(buyTier(at({ path: "/sealed", tile: ["/card/some-set-booster-box", "/card/some-set-booster-pack"] })), undefined);
});

test("an ad counts as what it names, never as the page it sits on", () => {
  assert.equal(buyTier(at({ path: "/card/some-set-booster-pack", ad: "Some Set Booster Box Case, US$600, on eBay" })), "case");
  assert.equal(buyTier(at({ path: "/card/some-set-booster-box", ad: "Some Set Booster Pack" })), "other");
  assert.equal(buyTier(at({ path: "/card/some-set-booster-box", ad: "Search eBay →" })), undefined);
});

test("nothing that names a product: no kind is claimed", () => {
  assert.equal(buyTier(at({ path: "/kit/hg-1-144-something" })), undefined);
  assert.equal(buyTier(at({ path: "/" })), undefined);
});

test("the click tracker reads it, never the product number", () => {
  const src = readFileSync("src/components/BuyClickTracker.tsx", "utf8");
  assert.match(src, /buyTier\(buyContext\(a, location\.pathname\)\)/);
  assert.doesNotMatch(src, /tierName/);
});
