import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isCheckoutLink, shopifyCartUrl } from "../src/lib/checkout-link";
import { goHref, tagged } from "../src/lib/affiliate";

// Mobile test BUG-01 (2026-12-02): "View deal" goes to the store's product page, never straight to its checkout. The cart
// feature (tagged with checkout: true, CartAddButton) is a different control and keeps working.
const URL_V = "https://www.example-store.com/products/booster-box?variant=44123456789012";

test("a buy button's /go link never asks for checkout, for any in-stock row", () => {
  const q = (o: Parameters<typeof goHref>[0]) => new URL(goHref(o, 1, "card"), "https://x.test").searchParams.get("c");
  assert.equal(q({ url: URL_V, source: "store1", market: "US", inStock: true }), null);
  assert.equal(q({ url: URL_V, source: "store1", market: "US", inStock: false }), null);
  assert.equal(q({ url: "https://www.example-store.com/products/booster-box", source: "store1", market: "US", inStock: true }), null);
  assert.equal(q({ url: "https://www.ebay.com/itm/1", source: "ebay", market: "US", inStock: true }), null);
  assert.equal(q({ url: "https://www.tcgplayer.com/product/1?variant=44123456789012", source: "tcgplayer", market: "US", inStock: true }), null);
});

test("tagged opens the cart only when asked, keeping the referral tags", () => {
  const out = tagged(URL_V, "us-card-1", { checkout: true });
  const u = new URL(out);
  assert.equal(u.pathname, "/cart/44123456789012:1");
  assert.ok(u.searchParams.get("utm_source"));
  assert.equal(u.searchParams.get("utm_content"), "checkout");
  assert.ok(isCheckoutLink(out));
  assert.equal(new URL(tagged(URL_V, "us-card-1")).pathname, "/products/booster-box");
  assert.equal(shopifyCartUrl("https://www.example-store.com/products/x"), null);
});

test("Awin wins over the cart link, and /go ignores the old c flag", () => {
  const src = readFileSync(new URL("../src/lib/affiliate.ts", import.meta.url), "utf8");
  const body = src.slice(src.indexOf("export function tagged("));
  assert.ok(body.indexOf("if (awin) return awin;") > 0 && body.indexOf("shopifyCartUrl(plain)") > body.indexOf("if (awin) return awin;"));
  const href = src.slice(src.indexOf("export function goHref("));
  assert.doesNotMatch(href, /q\.set\("c"/, "goHref never sets c");
  const go = readFileSync(new URL("../src/app/go/route.ts", import.meta.url), "utf8");
  assert.doesNotMatch(go, /checkout: u\.searchParams\.get\("c"\)/, "/go never converts to the cart");
});
