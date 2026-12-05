import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { awinProgrammeFor, awinUrl, AWIN_PUBLISHER_ID } from "../src/lib/awin";

const JOINED = [{ id: 1599, name: "Example", domains: ["example-store.co.uk"] }];

test("a joined advertiser's link becomes a tracked Awin deep link to the same page", () => {
  const url = "https://www.example-store.co.uk/p/1?utm_source=x";
  const u = new URL(awinUrl(url, "row", JOINED)!);
  assert.equal(u.hostname, "www.awin1.com");
  assert.equal(u.searchParams.get("awinmid"), "1599");
  assert.equal(u.searchParams.get("awinaffid"), String(AWIN_PUBLISHER_ID));
  assert.equal(u.searchParams.get("ued"), url);
});

test("other stores, look-alikes, eBay and Amazon are left alone", () => {
  assert.equal(awinUrl("https://other.example/p", "row", JOINED), null);
  assert.equal(awinUrl("https://example-store.co.uk.evil.example/p", "row", JOINED), null);
  assert.equal(awinProgrammeFor("https://www.ebay.com/itm/1", [{ id: 2, name: "x", domains: ["ebay.com"] }]), null);
  assert.equal(awinProgrammeFor("https://www.amazon.com/dp/B0", [{ id: 2, name: "x", domains: ["amazon.com"] }]), null);
});

test("the committed Awin list is an empty, public-only default and the build fetches the real one first", () => {
  const f = JSON.parse(readFileSync("src/lib/awin-programmes.json", "utf8"));
  assert.equal(f.publisherId, AWIN_PUBLISHER_ID);
  assert.ok(Array.isArray(f.joined));
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  assert.match(pkg.scripts.build, /tsx scripts\/fetch-awin\.ts \|\| true/);
});

test("the /go redirect sends a store that accepted us on Awin through its deep link", () => {
  const src = readFileSync("src/lib/affiliate.ts", "utf8");
  // Awin is asked first; only a store it does not cover can go straight to checkout.
  assert.match(src, /const awin = awinUrl\(plain, clickref\(SITE\.key, sub\)\);\n  if \(awin\) return awin;/);
});

test("a direct referral programme adds its code to its own store only (fixture list, not any site's)", async () => {
  const { directReferralUrl } = await import("../src/lib/awin");
  const list = [{ name: "Fixture Shop", domains: ["fixture-shop.test"], param: "ref", code: "abc123" }];
  assert.equal(directReferralUrl("https://fixture-shop.test/products/box?utm_source=x", list), "https://fixture-shop.test/products/box?utm_source=x&ref=abc123");
  assert.equal(directReferralUrl("https://www.fixture-shop.test/products/box", list), "https://www.fixture-shop.test/products/box?ref=abc123");
  assert.equal(directReferralUrl("https://fixture-shop.test/?ref=other", list), "https://fixture-shop.test/?ref=other", "an existing ref is kept");
  assert.equal(directReferralUrl("https://notfixture-shop.test/products/box", list), null);
  assert.equal(directReferralUrl("https://fixture-shop.test.evil.example/x", list), null);
});

test("every direct referral a site lists has a store, a domain, a parameter and a code", async () => {
  const { SITE } = await import("../src/site.config");
  for (const r of SITE.directReferrals ?? []) {
    assert.ok(r.name && r.param && r.code && r.domains.length > 0, r.name);
  }
});
