// An eBay row opens every price table, so its listing must be THIS sealed product: whole, undamaged, the right set and design
// (lib/import/ebay-title.ts, 2026-12-23). Every title below is a real eBay title this site had saved on 22 Dec 2026, on the
// product it stood for: the wrong ones were on the site.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Product, SetInfo } from "@/lib/site-types";
import { listingMatches, pickBest, searchFilter, searchParams, useListingNames, useSetEditions, type ItemSummary } from "@/lib/import/ebay";
import { refusedTitle } from "@/lib/import/ebay-title";

/** A set, its code, and the products of it the titles below are about or could be taken for. */
const CATALOGUE: [string, string, ...string[]][] = [
  ["Winterspell", "11", "Disney Lorcana: Winterspell Booster Box", "Disney Lorcana: Winterspell Gift Box - Scrooge McDuck"],
  ["Rise of the Floodborn", "2", "Disney Lorcana: Rise of the Floodborn Starter Deck (Amber & Sapphire)", "Disney Lorcana: Rise of the Floodborn Starter Deck [Set of 2]", "Disney Lorcana: Rise of the Floodborn Starter Deck Display", "Disney Lorcana: Rise of the Floodborn Booster Box", "Disney Lorcana: Rise of the Floodborn Sleeved Booster Pack"],
  ["Shimmering Skies", "5", "Disney Lorcana: Shimmering Skies Booster Box", "Disney Lorcana: Shimmering Skies Sleeved Booster Pack"],
  ["Azurite Sea", "6", "Disney Lorcana: Azurite Sea Starter Deck (Amber & Ruby)", "Disney Lorcana: Azurite Sea Illumineer's Trove", "Disney Lorcana: Azurite Sea Starter Deck Display"],
  ["Fabled", "9", "Disney Lorcana: Fabled Booster Box", "Disney Lorcana: Fabled Booster Pack"],
  ["Reign of Jafar", "8", "Disney Lorcana: Reign of Jafar Illumineer's Trove", "Disney Lorcana: Reign of Jafar Starter Deck [Set of 2]", "Disney Lorcana: Reign of Jafar Starter Deck (Amber & Amethyst)", "Disney Lorcana: Reign of Jafar Booster Box"],
  ["Wilds Unknown", "12", "Disney Lorcana: Wilds Unknown Booster Box", "Disney Lorcana: Wilds Unknown Booster Pack"],
  ["Into the Inkdark", "15", "Disney Lorcana: Into the Inkdark Booster Pack", "Disney Lorcana: Into the Inkdark Booster Box"],
  ["Ursula's Return", "4", "Disney Lorcana: Ursula's Return Booster Box", "Disney Lorcana: Ursula's Return Starter Deck [Set of 2]"],
  ["Attack of the Vine!", "13", "Disney Lorcana: Attack of the Vine! Prerelease Box Case"],
];
const sets: SetInfo[] = CATALOGUE.map(([name, code], i) => ({ id: i + 1, name, code, slug: String(i + 1), releasedOn: null, productCount: 1, upcoming: false }));
const products: Product[] = CATALOGUE.flatMap(([, , ...names], i) => names.map((name) => ({ setId: i + 1, name }))).map((p, i) => ({ id: i + 1, slug: "", kind: "sealed", number: null, rarity: null, attrs: {}, sealedType: "x", image: null, tcgUrl: "", printings: [], ...p }));
const named = (name: string) => products.find((p) => p.name === name) ?? assert.fail(`no product ${name}`);
useSetEditions(sets);
const names = useListingNames(products, sets);

const RIGHT: [string, string][] = [
  ["Disney Lorcana: Rise of the Floodborn Starter Deck Display", "Disney Lorcana - Set 2 EN - Rise of the Floodborn - Starter Deck Display"],
  ["Disney Lorcana: Reign of Jafar Starter Deck [Set of 2]", "Disney Lorcana: Reign of Jafar - 2 Set Starter Decks - New Sealed!"],
  ["Disney Lorcana: Ursula's Return Starter Deck [Set of 2]", "Disney Lorcana: Ursula's Return Starter Deck New Set of Two (2)"],
];

/** A product, a title that is not it, and what gives the title away. */
const WRONG: [string, string, string][] = [
  ["Disney Lorcana: Winterspell Booster Box", "Disney Lorcana Winterspell Booster Box | Brand New | UNSEALED| In Hand", "opened"],
  ["Disney Lorcana: Rise of the Floodborn Starter Deck (Amber & Sapphire)", "Lorcana Sealed Rise of the Floodborn Starter Deck Amber/Sapphire 60 Cards ONLY", "part"],
  ["Disney Lorcana: Shimmering Skies Booster Box", "Disney Lorcana | Shimmering Skies | Half Booster Box (12 Packs) | Open Box", "part"],
  ["Disney Lorcana: Azurite Sea Starter Deck (Amber & Ruby)", "Disney Lorcana Azurite Sea Starter Deck Amber Ruby NEW Minimal Pack", "read"],
  ["Disney Lorcana: Fabled Booster Box", "Disney Lorcana Fabled Booster Box 24 Sealed Booster Packs Brazil Version", "listingMatches"],
  ["Disney Lorcana: Fabled Booster Box", "🇦🇺 Minty Fresh ✨ Disney Lorcana Fabled Booster Box (Sealed) (Dent)", "damaged"],
  ["Disney Lorcana: Reign of Jafar Illumineer's Trove", "Disney Lorcana Reign of Jafar Sealed Illumineers Trove Quest & 2 Starter Decks", "several"],
  ["Disney Lorcana: Reign of Jafar Starter Deck [Set of 2]", "Lorcana TCG - Reign of Jafar Starter Deck Amber/Amethyst", "Disney Lorcana: Reign of Jafar Starter Deck (Amber & Amethyst) (missing 2of)"],
  ["Disney Lorcana: Shimmering Skies Sleeved Booster Pack", "2 Packs Disney Lorcana TCG Shimmering Skies Sleeved Booster POSTED FREE TODAY", "several"],
  ["Disney Lorcana: Wilds Unknown Booster Box", "24 Pack x Disney Lorcana TCG Wilds Unknown same as Booster Box Packs New Sealed", "part"],
  ["Disney Lorcana: Azurite Sea Illumineer's Trove", "Lorcana Azurite sea Illumineers trove * 3 ( See description )", "read"],
  ["Disney Lorcana: Into the Inkdark Booster Pack", "Disney Lorcana TCG - Set 15 Into the Inkdark - Booster Pack (24 Count) *PREORDER", "several"],
  ["Disney Lorcana: Winterspell Gift Box - Scrooge McDuck", "Lorcana - Scrooge McDuck Foil Gift Box w/ Dividers & 66 common Winterspell cards", "part"],
  ["Disney Lorcana: Ursula's Return Booster Box", "Disney Lorcana: Ursula's Return Pack Rush Demo Booster Box TCG Ravensburger", "part"],
  ["Disney Lorcana: Rise of the Floodborn Starter Deck [Set of 2]", "Lorcana Set 2 Rise of the Floodborn Starter Deck Amber & Sapphire", "Disney Lorcana: Rise of the Floodborn Starter Deck (Amber & Sapphire) (missing 2of)"],
  // Read on 24 Dec: US$699.99 for a case whose seal had gone.
  ["Disney Lorcana: Attack of the Vine! Prerelease Box Case", "Disney Lorcana Attack Of The Vine Pre-release Kit CASE Top Seal Tape Broke", "damaged"],
];

test("a right listing keeps its row, however its seller words it", () => {
  for (const [name, title] of RIGHT) {
    assert.equal(refusedTitle(named(name), title, names), null, `${name} ← ${title}`);
    assert.equal(listingMatches(named(name), title), true, `${name} ← ${title}`);
  }
});

test("a part of it, an opened or damaged one, several, or another product never opens a price table", () => {
  for (const [name, title, why] of WRONG) {
    assert.equal(listingMatches(named(name), title), false, `${name} ← ${title}`);
    assert.ok((refusedTitle(named(name), title, names) ?? "listingMatches").startsWith(why), `${why}: ${name} ← ${title}: ${refusedTitle(named(name), title, names)}`);
  }
});

test("no product's own name is refused, and none is taken for another product's", () => {
  for (const p of products) {
    assert.equal(refusedTitle(p, p.name, names), null, p.name);
    for (const q of products) if (q !== p) assert.equal(listingMatches(p, q.name), false, `${p.name} ← ${q.name}`);
  }
});

const box = named("Disney Lorcana: Winterspell Booster Box");
const good = "Disney Lorcana Winterspell Booster Box Factory Sealed";

test("damage, parts and warnings are read in the title; a seller's praise is not", () => {
  assert.equal(refusedTitle(box, good, names), null);
  for (const said of ["Small Tear", "BOX ONLY", "- please read", "SEE DESCRIPTION", "(READ)", "crushed corner", "Dented", "missing shrink", "opened box", "AS IS", "break spot", "resealed", "pre owned", "with minor damage", "Half", "MP", "bulk"])
    assert.notEqual(refusedTitle(box, `${good} ${said}`, names), null, said);
  for (const fine of ["NM", "Ships from USA box in box", "24 Packs", "Free Shipping", "In Hand", "US Seller", "unopened", "x1", "with protector"]) assert.equal(refusedTitle(box, `${good} ${fine}`, names), null, fine);
  // Without the catalogue's names the title's own words are still read.
  assert.equal(refusedTitle(box, good, null), null);
  assert.match(refusedTitle(box, `${good} NO PACKS`, null) ?? "", /^part/);
});

test("a listing eBay itself files as used, opened or graded is passed over for the next one, and so is one outside the shops' band", () => {
  const it = (price: string, condition?: string): ItemSummary => ({
    title: good, price: { value: price, currency: "USD" }, condition,
    itemLocation: { country: "US" }, shippingOptions: [{ shippingCost: { value: "0.00", currency: "USD" } }], itemWebUrl: `https://www.ebay.com/itm/${price}`,
  });
  assert.equal(pickBest(box, "US", [it("200.00", "Used"), it("210.00", "Ungraded"), it("220.00", "Open box"), it("230.00", "Graded"), it("300.00", "New/Factory Sealed")])?.cents, 30000);
  assert.equal(pickBest(box, "US", [it("300.00", "Brand New")])?.cents, 30000);
  assert.equal(pickBest(box, "US", [it("300.00")])?.cents, 30000, "a seller who set no condition is read by the title");
  // The fake at the bottom is passed over, not the product (sanity.ts ebayBand).
  assert.equal(pickBest(box, "US", [it("220.00", "New"), it("289.00", "New")], { min: 25875, max: 65000 })?.cents, 28900);
  assert.equal(pickBest(box, "US", [it("649.99", "New")], { min: 0, max: 46800 }), null);
});

test("one call reads the 50 cheapest listings of the category, in any language its seller filed", () => {
  const p = searchParams(box, "US", 100);
  assert.equal(p.get("limit"), "50");
  assert.equal(p.get("category_ids"), "2536");
  assert.equal(p.has("aspect_filter"), false);
  assert.equal(p.get("filter"), searchFilter("US", 100));
});
