import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { BIG_TICKET_CENTS, CASE_AD_MAX_CENTS, isCaseName } from "../src/lib/case-first";
import { casePriceIn, casesOnTop, ebayButtonOf, popularCases } from "../src/lib/case-list";
import { products, refCents, sets, summaryOf } from "../src/lib/data";
import type { Product } from "../src/lib/site-types";

// Cases with buy buttons on the home, cases and set pages (owner, 2026-12-31: "a big push for big ticket items worth $600+ like cases").
const read = (f: string) => readFileSync(f, "utf8");
const big = (p: Product) => (refCents(p.id) ?? casePriceIn(p, "US")?.cents ?? 0) >= BIG_TICKET_CENTS;

test("the popular cases are real cases someone can order today, US$600 and up first", () => {
  const list = popularCases(50);
  assert.ok(list.length >= 3, `${list.length}`);
  for (const p of list) {
    assert.ok(isCaseName(p.name) && p.image, p.name);
    assert.ok((refCents(p.id) ?? 0) <= CASE_AD_MAX_CENTS, p.name);
    assert.ok(summaryOf(p.id).best.some((o) => o.inStock && o.source !== "ebay" && o.source !== "amazon"), p.name);
    const o = casePriceIn(p, "UK");
    if (o) assert.ok(o.source === "tcgplayer" || o.market === "UK", "another market's shop never sets a price");
  }
  const flags = list.map((p) => big(p));
  assert.deepEqual(flags, [...flags].sort((a, b) => Number(b) - Number(a)));
});

test("a set's list opens with at most two of its cases and loses nothing", () => {
  for (const s of sets()) {
    const own = products().filter((p) => p.setId === s.id && p.kind === "sealed");
    const top = casesOnTop(own);
    assert.equal(top.length, own.length);
    assert.equal(new Set(top).size, own.length);
    const moved = top.findIndex((p, i) => p !== own[i]);
    if (moved >= 0) assert.ok(isCaseName(top[0].name), s.name);
  }
});

test("only a case or a US$600+ row gets eBay's button, tagged <placement>_ebay, and no store is named beside it", () => {
  for (const p of products()) if (ebayButtonOf(p)) assert.ok(isCaseName(p.name) || big(p), p.name);
  const list = read("src/components/SealedQuickBuy.tsx");
  assert.match(list, /`\$\{from\}_ebay`/);
  assert.match(list, /rel="sponsored nofollow noopener"/);
  assert.match(list, /at a store<\/>/);
  assert.match(read("src/app/sealed/[type]/page.tsx"), /h\.slug === "case" && <SealedQuickBuy [^\n]*from="big_cases"/);
  assert.match(read("src/app/sets/[slug]/page.tsx"), /casesOnTop\([\s\S]{0,600}ebay: ebayButtonOf\(p\)/);
  assert.match(read("src/app/page.tsx"), /"\/sealed(?:#cases|\/case)", label: "Cases"|\["case", "pack"\]/, "Cases under the home search");
});
