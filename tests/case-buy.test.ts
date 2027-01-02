import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { caseBuyFor } from "../src/lib/case-buy";
import { products } from "../src/lib/data";
import { caseCount } from "../src/lib/sealed-rank";

// "Buy the case" (owner, 2026-12-31) above a box's price rows, on its page and in its quick view.
const read = (f: string) => readFileSync(f, "utf8");

test("today's boxes with a case in their set get the block, and it says only what we hold", () => {
  const rows = products().flatMap((p) => { const c = caseBuyFor(p); return c ? [{ p, c }] : []; });
  assert.ok(rows.length >= 3, `${rows.length} products`);
  for (const { p, c } of rows) {
    assert.notEqual(c.id, p.id);
    assert.doesNotMatch(p.name, /\bcase\b/i);
    assert.match(c.name, /\bcase\b/i);
    if (c.tcg) assert.ok(c.tcg.cents > 0 && /^https:/.test(c.tcg.url));
    if (c.perBox) assert.ok(c.tcg && caseCount(c.name), `${c.name}: a price a box needs the count in the title`);
  }
});

test("on the page and in the quick view, above the rows and under the history; TCGplayer first; a tagged ad for everyone", () => {
  const page = read("src/app/card/[slug]/page.tsx"), quick = read("src/components/QuickView.tsx"), block = read("src/components/CaseBuy.tsx");
  assert.ok(page.indexOf('id="history"') < page.indexOf("<CaseBuy ") && page.indexOf("<CaseBuy ") < page.indexOf("<PriceTable "));
  assert.ok(quick.indexOf("<PriceHistory ") < quick.indexOf("<CaseBuy ") && quick.indexOf("<CaseBuy ") < quick.indexOf("<PriceTable "));
  assert.match(read("src/app/api/quick/[slug]/route.ts"), /kase: caseBuyFor\(p\)/);
  assert.match(block, /data-ad="case-buy" data-tier="case"/);
  assert.match(block, /sponsored nofollow noopener/);
  assert.ok(block.indexOf("data.tcg.url") < block.indexOf("ebay.href"));
  assert.doesNotMatch(block, /bx-only|amazon|className="[^"]*fixed/i);
});

test("the import writes when each eBay price was read: without it no ad may show the price", () => {
  assert.match(readFileSync("scripts/import-all.ts", "utf8"), /offers\.push\(\{ \.\.\.e\.offer, market, checkedAt: e\.at/);
});
