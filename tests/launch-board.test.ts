// The launch board on a phone (components/LaunchBoard.tsx). As a table 480 px wide its last columns, the cheapest price among them, lay beyond the
// edge of a 390 px screen: a phone shows the product with its stock line, and the price beside it.
import assert from "node:assert/strict";
import test from "node:test";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { LaunchBoard, stockLine } from "../src/components/LaunchBoard";
import type { LaunchRow } from "../src/lib/launch";

(globalThis as unknown as { React: typeof React }).React = React;

const router = { push() {}, replace() {}, refresh() {}, prefetch() {}, back() {}, forward() {} };
const box: LaunchRow = { slug: "box", name: "Booster Box", inStock: 5, soldOut: 2, lowestCents: 11995, box: true };
const deck: LaunchRow = { slug: "deck", name: "Starter Deck", inStock: 0, soldOut: 3, lowestCents: null, box: false };
const board = (msrp: number | null) =>
  renderToStaticMarkup(
    React.createElement(
      AppRouterContext.Provider,
      { value: router as never },
      React.createElement(LaunchBoard, { setName: "New Set", rows: { US: [box, deck] }, msrp: msrp == null ? {} : { US: msrp }, checked: null, publisher: "The publisher" }),
    ),
  );
/** What a phone draws: without the cells and headings that only appear from `sm` up. */
const phone = (html: string) => html.replace(/<(t[hd]) class="[^"]*\bhidden\b[^"]*sm:table-cell[^"]*">[\s\S]*?<\/\1>/g, "");
const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

test("stock in words", () => {
  assert.equal(stockLine({ inStock: 5, soldOut: 2 }), "In stock at 5 stores · 2 sold out");
  assert.equal(stockLine({ inStock: 1, soldOut: 0 }), "In stock at 1 store");
  assert.equal(stockLine({ inStock: 0, soldOut: 3 }), "Sold out at all 3 stores");
  assert.equal(stockLine({ inStock: 0, soldOut: 1 }), "Sold out at the one store that lists it");
});

test("a phone shows two columns, the product and its price, and nothing sets a width", () => {
  for (const msrp of [null, 11999]) {
    const html = board(msrp);
    assert.doesNotMatch(html, /min-w-\[/);
    const small = phone(html);
    assert.equal((small.match(/<th /g) ?? []).length, 2);
    for (const row of small.match(/<tr class="border-b border-white\/5">[\s\S]*?<\/tr>/g) ?? []) assert.equal((row.match(/<td /g) ?? []).length, 2);
    const said = words(small);
    for (const part of ["Booster Box", "In stock at 5 stores · 2 sold out", "$119.95", "Sold out at all 3 stores"]) assert.ok(said.includes(part), `"${part}" in "${said}"`);
    assert.equal(said.includes("At or under MSRP ($119.99)"), msrp != null, "the MSRP line only where an MSRP is published");
  }
});
