// Owner, 2027-01-02: "EVEN IF THERE ISNT A PRICE - THE TOP THREE ROWS SHOULD BE 1. TCGPLAYER, 2. EBAY, 3. AMAZON - AND IF THERE IS NO PRICE JUST MAKE THE
// BUTTON SAY "CHECK ON XXX""; "ALL OTHER VIEW DEALS SHOULD BE GREY - BUT THE EBAY AND TCG PLAYER AND AMAZON ONES ARE GREEN".
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { DEAL_LABEL, buyButtonClass, checkButtonLabel } from "../src/lib/buy-button";

const read = (f: string) => readFileSync(f, "utf8");
const table = read("src/components/PriceTable.tsx");

test("one set of words and two colours for every buy button", () => {
  assert.equal(DEAL_LABEL, "View deal");
  assert.deepEqual(["tcgplayer", "ebay", "amazon"].map((s) => [buyButtonClass(s), checkButtonLabel(s)]), [
    ["btn-buy", "Check on TCGplayer"],
    ["btn-buy", "Check on eBay"],
    ["btn-buy", "Check on Amazon"],
  ]);
  assert.equal(buyButtonClass("some-store"), "btn-store");
  const css = read("src/app/globals.css");
  assert.match(css, /\.btn-buy \{\s*@apply btn border border-transparent bg-\[#15803d\]/);
  assert.match(css, /\.btn-store \{\s*@apply btn border border-transparent bg-ink\/15/);
  assert.match(table, /buyButtonClass\(o\.source\)/);
});

test("the table opens with TCGplayer, eBay and Amazon, also with no store price", () => {
  assert.match(table, /<tbody>\{tcgSearchRow\}\{ebaySearchRow\}\{amazonSearchRow\}<\/tbody>/);
  const at = ["{tcgSearchRow}\n", "{tcgAt < 0 && ebaySearchRow}", "{amazonAfter < 0 && amazonRow}", "{i === tcgAt && ebaySearchRow}", "{i === amazonAfter && amazonRow}"].map((x) => table.lastIndexOf(x));
  assert.ok(at.every((x) => x > 0), String(at));
  assert.deepEqual([...at].sort((a, b) => a - b), at);
  const check = table.slice(table.indexOf("const checkRow"), table.indexOf("const tcgSearchRow"));
  assert.match(check, /checkButtonLabel\(source\)/);
  assert.doesNotMatch(check, /money\(|cents/, "a row with no price never shows a number");
});

test("every price table is given what its three rows need", () => {
  for (const f of ["src/app/card/[slug]/page.tsx", "src/app/preorders/[slug]/page.tsx", "src/components/QuickView.tsx"]) {
    const call = /<PriceTable [^\n]*/.exec(read(f))?.[0] ?? "";
    for (const prop of ["ebayQuery=", "tcgUrl=", "amazon="]) assert.ok(call.includes(prop), `${f} ${prop}`);
  }
  const kit = "src/app/kit/[slug]/page.tsx";
  if (existsSync(kit) && /<PriceTable /.test(read(kit))) assert.match(read(kit), /<PriceTable [^\n]*ebayQuery=[^\n]*amazon=/, "kits: eBay, then Amazon (TCGplayer sells none)");
});

test("eBay's block never goes empty: tagged searches with no price and no eBay call", () => {
  const q = read("src/components/QuickListings.tsx");
  const block = q.slice(q.indexOf("data-ebay-search"), q.indexOf("export function QuickTcgListings"));
  assert.match(block, /checkButtonLabel\("ebay"\)/);
  assert.match(block, /ebaySearchUrl\(t\.query, site\)/);
  assert.doesNotMatch(block, /price|cents|money\(/);
});

test("no old button words or brand-coloured buy buttons are left", () => {
  for (const f of ["PriceTable", "QuickListings", "GutterAds", "EbayCallout", "SealedQuickBuy", "TitleAds", "CaseBuy"])
    assert.doesNotMatch(read(`src/components/${f}.tsx`).replace(/hover:border-\[#\w+\]\S*/g, "").replace(/text-\[#\w+\]/g, ""), />\s*(Buy on|View on|Buy now|Check eBay)|bg-\[#(0064d2|1f6fe5)\]/, f);
});
