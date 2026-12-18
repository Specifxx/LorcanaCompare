import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Owner, 2026-12-02: eBay, TCGplayer and Amazon are the first rows of the one table (no "Marketplaces" block below the stores);
// lib/price-rows.ts `display` puts the pinned rows first and the cheapest row, whichever it is, wears the Best price tag.
test("the table has no separate Marketplaces block: the marketplaces lead the one table", () => {
  const s = readFileSync(new URL("../src/components/PriceTable.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(s, /data-marketplaces/);
  assert.doesNotMatch(s, /const below = /);
  assert.match(s, /const amazonAfter = shown\.reduce\(\(at, o, i\) => \(pinned\.includes\(o\) \? i : at\), -1\);/, "Amazon sits right under the last pinned row");
  assert.match(s, /best && <BestPriceTag/, "the Best price tag goes on the cheapest row, whichever it is");
  assert.doesNotMatch(s, /btn-amazon/);
});
