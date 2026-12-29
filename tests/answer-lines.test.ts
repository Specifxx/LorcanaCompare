// The first line under a release's heading (lib/answer-lines.ts, components/AnswerLine.tsx; owner, 2026-12-22, AEO). Free ChatGPT
// answers from the title and about 200 characters from the heading on, so the price, the store, the day and our name stand there, and
// only real ones.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AnswerLine, AnswerParts } from "@/components/AnswerLine";
import { beatsAnswer, byMarket, dealAnswer, lowest, moversAnswer, newestSetAnswer, preordersAnswer, productAnswer, saleAnswer, setAnswer, wantedAnswer, withoutSet, type AnswerProduct, type SetInput, type WantedBox } from "@/lib/answer-lines";
import { partsText } from "@/lib/answer-parts";
import { movers } from "@/lib/data";
import { dealLine, homeLine, moversLine, saleDeals, saleLine } from "@/lib/home-line";
import { withGame } from "@/lib/preorders";
import { CURRENCY, type Market, type Offer, type Product } from "@/lib/site-types";
import { SITE } from "@/site.config";

(globalThis as Record<string, unknown>).React = React; // the components' JSX, under tsx's classic runtime
const DAY = "21 December 2026";
const US = SITE.name;
const SET = "Hyperia City";
const G = withGame(SET);
const o = (source: string, cents: number, market: Market = "US", extra: Partial<Offer> = {}): Offer => ({ source, market, currency: CURRENCY[market], cents, inStock: true, url: "", title: "", ...extra });
const names: Record<string, string> = { a: "Shop A ", b: "Shop B", co: "Wilson Trading Card Co.", tcgplayer: "TCGplayer", ebay: "eBay" };
const storeName = (x: Offer) => names[x.source] ?? x.source;
const p = (sealedType: string, offers: Offer[], name = `${SET} ${sealedType}`, refCents: number | null = 9999): AnswerProduct => ({ name, sealedType, refCents, offers });
const set = (products: AnswerProduct[], extra: Partial<SetInput> = {}): SetInput => ({ set: SET, upcoming: false, products, day: DAY, storeName, ...extra });
const line = (i: SetInput, market: Market = "US") => partsText(setAnswer(i, market));
/** Paid and marketplace rows, a stale one, a sold-out one and a pre-order: none may ever set a released set's price. */
const NEVER = [o("tcgplayer", 100), o("ebay", 90), o("amazon", 80), o("b", 70, "US", { stale: true }), o("b", 60, "US", { inStock: false }), o("b", 50, "US", { preorder: true })];

test("a set opens with its booster box and the next thing people ask for, each with its store, and who checked on which day", () => {
  const products = [p("Booster Pack", [o("a", 499)]), p("Starter Deck", [o("a", 1599), o("b", 1499)], `${SET} Starter Deck (Amber & Ruby)`), p("Booster Box", [...NEVER, o("a", 12999), o("b", 11999)]), p("Booster Box", [o("a", 9900)], `${SET} Collector Booster Box`)];
  assert.equal(line(set(products)), `Cheapest ${G} prices in US stores, checked by ${US} on 21 December 2026: Booster Box $119.99 at Shop B, Starter Deck (Amber & Ruby) $14.99 at Shop B.`);
  // A check day we could not read is never guessed.
  assert.match(line(set(products, { day: null })), / today: Booster Box /);
});

test("each market reads its own stores in its own currency, and one with none says where it can be had", () => {
  const products = [p("Booster Box", [o("a", 11999), o("b", 11900, "UK"), o("b", 5000, "AU", { currency: "USD" })])];
  const lines = byMarket((m) => setAnswer(set(products), m));
  assert.equal(partsText(lines.UK!), `Cheapest ${G} prices in UK stores, checked by ${US} on 21 December 2026: Booster Box £119.00 at Shop B.`);
  // An Australian row priced in US dollars is not an Australian price, and a reader abroad is told whose dollars they are.
  assert.equal(partsText(lines.AU!), `${US} found no Australian store with ${G} in stock on 21 December 2026. In the US: Booster Box US$119.99 at Shop A. TCGplayer's market price: Booster Box US$99.99.`);
  assert.equal(line(set([p("Booster Box", [], undefined, null)]), "SG"), `${US} found no Singapore store with ${G} in stock on 21 December 2026.`);
  // To an American TCGplayer's price is a US price, so it answers first.
  assert.equal(line(set([p("Booster Box", NEVER)])), `TCGplayer's market price for ${G} on 21 December 2026: Booster Box $99.99. No US store ${US} checks has any of it in stock.`);
});

test("before release every row is a pre-order, whether or not the store says so", () => {
  const box = p("Booster Box", [o("a", 14999), o("b", 14376, "US", { preorder: true })]);
  assert.equal(line(set([box], { upcoming: true })), `Cheapest ${G} pre-orders in US stores, checked by ${US} on 21 December 2026: Booster Box $143.76 at Shop B.`);
  assert.match(line(set([p("Booster Box", [])], { upcoming: true })), /^TCGplayer's market price for .* No US store .* checks has any of it open for pre-order\.$/);
  assert.match(line(set([p("Booster Box", [], undefined, null)], { upcoming: true })), /found no US store with .* open for pre-order on /);
});

test("a set whose long name the heading has just said leaves it there, so the price is not pushed out of what an index keeps", () => {
  const long = "Illumined Quest: The Very Long Title of a Boxed Adventure for Four";
  const heading = `${long} booster box & sealed prices`;
  const i = set([p("Booster Box", [o("a", 11999)], `${long} Booster Box`)], { set: long });
  assert.equal(partsText(setAnswer(i, "US", heading)), `Cheapest prices in US stores, checked by ${US} on 21 December 2026: Booster Box $119.99 at Shop A.`);
  assert.equal(partsText(setAnswer({ ...i, products: [p("Booster Box", [], `${long} Booster Box`)] }, "US", heading)), `TCGplayer's market price on 21 December 2026: Booster Box $99.99. No US store ${US} checks has any of it in stock.`);
  assert.match(line(i), new RegExp(`^Cheapest .*${long} prices in US stores`), "alone, as in the page's questions, it is named");
  const short = set([p("Booster Box", [o("a", 11999)])]);
  assert.equal(partsText(setAnswer(short, "US", `${SET} booster box & sealed prices`)), line(short), "a short name is said again");
});

const product = (offers: Offer[], market: Market = "US", extra: { upcoming?: boolean; refCents?: number | null } = {}) =>
  partsText(productAnswer({ name: `${SET} Booster Box`, upcoming: false, refCents: 5000, offers, day: DAY, storeName, ...extra }, market));
const LEAD = `Checked by ${US} on 21 December 2026: `;

test("a product page says who checked, the day, the price and the store before the name its heading has just said", () => {
  assert.equal(product([...NEVER.slice(1), o("a", 12999), o("b", 11999)]), `${LEAD}$119.99 at Shop B is the cheapest in-stock price in US stores for ${SET} Booster Box. 2 stores have it in stock.`);
  assert.equal(product([o("a", 11999)]), `${LEAD}$119.99 at Shop A is the cheapest in-stock price in US stores for ${SET} Booster Box. 1 store has it in stock.`);
  assert.equal(product([o("a", 16000, "US", { preorder: true })], "US", { upcoming: true }), `${LEAD}$160.00 at Shop A is the cheapest pre-order price in US stores for ${SET} Booster Box. 1 store has it open for pre-order.`);
});

test("TCGplayer's lower price stands beside the store's, and answers when no store here has the product; it is never a store", () => {
  assert.equal(product([o("tcgplayer", 11000), o("a", 11999)]), `${LEAD}$119.99 at Shop A ($110.00 on TCGplayer) is the cheapest in-stock price in US stores for ${SET} Booster Box. 1 store has it in stock.`);
  assert.equal(product([o("tcgplayer", 13000), o("a", 11999)]), product([o("a", 11999)]), "a dearer one is left to the table");
  assert.equal(product([o("tcgplayer", 11000), o("co", 9900, "UK")]), `${LEAD}$110.00 on TCGplayer. No US store we read has ${SET} Booster Box in stock. In the UK: £99.00 at Wilson Trading Card Co.`);
  assert.equal(product([o("a", 11999)], "UK"), `${LEAD}US$119.99 at Shop A in the US. No UK store we read has ${SET} Booster Box in stock.`);
  assert.equal(product([o("ebay", 90), o("amazon", 80)]), `${LEAD}no store we read has ${SET} Booster Box in stock. TCGplayer's market price is $50.00.`);
  assert.equal(product([], "US", { refCents: null }), `${LEAD}no store we read has ${SET} Booster Box in stock.`);
});

test("the pre-order hub names the soonest release a store here takes orders for", () => {
  const release = (name: string, offers: Offer[]): SetInput => set([p("Booster Box", offers, `${name} Booster Box`)], { set: name, upcoming: true });
  const list = [release("First Out", []), release("Second Out", [o("a", 15000)]), release("Third Out", [o("a", 9000), o("b", 11000, "UK")])];
  assert.match(partsText(preordersAnswer(list, "US")), /Second Out pre-orders in US stores, .*\$150\.00 at Shop A\.$/);
  assert.match(partsText(preordersAnswer(list, "UK")), /Third Out pre-orders in UK stores, .*£110\.00 at Shop B\.$/);
  assert.match(partsText(preordersAnswer(list, "SG")), /^\S.* found no Singapore store with .*First Out open for pre-order/);
  assert.deepEqual(preordersAnswer([], "US"), []);
});

test("a boxed game that is its own set is named once, and loose extras are never the answer", () => {
  const quest = "Illumineer's Quest: Palace Heist";
  assert.equal(line(set([p("Other", [o("a", 2699)], quest)], { set: quest })), `Cheapest ${withGame(quest)} prices in US stores, checked by ${US} on 21 December 2026: $26.99 at Shop A.`);
  // A promo card filed as "Other" and "Case File Cards" filed as cases: neither is a booster box case.
  const loose = [p("Other", [o("a", 100)], "Promo Card"), p("Case", [o("a", 200)], `${SET} Case File Cards`), p("Case", [o("a", 48000)], `${SET} Booster Box Case`)];
  assert.match(line(set(loose)), /: Booster Box Case \$480\.00 at Shop A\.$/);
});

test("a store whose own name ends in a full stop ends the sentence with it", () => {
  assert.match(line(set([p("Booster Box", [o("co", 11999)])])), /at Wilson Trading Card Co\.$/);
  assert.match(line(set([p("Booster Box", [o("co", 11999)], undefined, 9999)]), "SG"), /at Wilson Trading Card Co\. TCGplayer's market price/);
  assert.match(line(set([p("Booster Box", [o("co", 11999)]), p("Booster Pack", [o("a", 499)])])), /at Wilson Trading Card Co\., Booster Pack \$4\.99 at Shop A\.$/);
});

test("a product keeps its full name when its set's name is not a clean start", () => {
  assert.equal(withoutSet("Hyperia City Gift Box - Beast", SET), "Gift Box - Beast");
  assert.equal(withoutSet("Azurite Sea Stitch Set", SET), "Azurite Sea Stitch Set");
  assert.equal(withoutSet("Hyperia Cityscape Box", SET), "Hyperia Cityscape Box");
  assert.equal(withoutSet(SET, SET), "");
});

test("a set's booster box is the plain one, never the Collector box that costs seven times as much", async () => {
  const { boosterBox } = await import("@/lib/hubs");
  const box = (id: number, name: string, sealedType = "Booster Box") => ({ id, name, sealedType }) as unknown as Product;
  const inkdark = [box(1, "Into the Inkdark Collector Booster Display"), box(2, "Into the Inkdark Booster Box"), box(3, "Into the Inkdark Case", "Case")];
  assert.equal(boosterBox(inkdark)?.id, 2);
  assert.equal(boosterBox([inkdark[2]]), undefined);
});

const box = (label: string, offers: Offer[], of = SET): WantedBox => ({ name: `${withGame(of)} ${label}`, label, offers });
const wanted = (boxes: WantedBox[], market: Market = "US", before = "") => partsText(wantedAnswer(boxes, market, DAY, storeName, before));

test("the home page opens with the box people open most that a store here has in stock, and that store", () => {
  const boxes = [box("Collector Booster Box", [o("a", 49999)]), box("Booster Box", [...NEVER, o("b", 12999), o("a", 11999)]), box("Booster Box", [o("a", 100), o("co", 21000, "SG")], "Older Set")];
  assert.equal(wanted(boxes), `Cheapest ${G} Booster Box in US stores, checked by ${US} on 21 December 2026: $119.99 at Shop A.`);
  assert.equal(wanted(boxes, "SG"), `Cheapest ${withGame("Older Set")} Booster Box in Singapore stores, checked by ${US} on 21 December 2026: S$210.00 at Wilson Trading Card Co.`);
  assert.equal(wanted([box("Booster Box", NEVER)]), "", "a paid row, a stale one, a sold-out one and a pre-order are no store's box");
  assert.equal(wanted(boxes, "UK"), "", "a market with no box in stock says nothing, it borrows no other market's");
});

test("under a long opening the home line gives up the site's name, then the game's, never the price, the day or the store", () => {
  const boxes = [box("Booster Box", [o("a", 11999)])];
  const [whole, noSite] = [wanted(boxes), `Cheapest ${G} Booster Box in US stores on 21 December 2026: $119.99 at Shop A.`];
  const room = (line: string) => "x".repeat(199 - line.length);
  assert.equal(wanted(boxes, "US", room(whole)), whole);
  assert.equal(wanted(boxes, "US", `${room(whole)}x`), noSite);
  assert.equal(wanted(boxes, "US", room(noSite)), noSite);
  assert.equal(wanted(boxes, "US", `${room(noSite)}x`), `Cheapest ${SET} Booster Box in US stores on 21 December 2026: $119.99 at Shop A.`);
});

test("a price no other store comes near is not named, and one a second store backs goes first", () => {
  // US$104.95 with the next shop at US$190: the likeliest reading is a pack filed as the box.
  assert.equal(lowest([...NEVER, o("a", 10495), o("b", 19000)], "US"), null);
  assert.deepEqual(lowest([...NEVER, o("a", 10495), o("b", 12594)], "US"), { o: o("a", 10495), sure: true });
  assert.deepEqual(lowest([o("a", 10495), o("a", 19000)], "US"), { o: o("a", 10495), sure: false }, "a second listing of the same shop backs nothing");
  assert.equal(lowest(NEVER, "US"), null);
  const lone = box("Booster Box", [o("a", 9000)], "Alpha"), backed = box("Booster Box", [o("a", 14900), o("b", 14999)], "Beta"), odd = box("Booster Box", [o("a", 2000), o("b", 14999)], "Gamma");
  assert.match(wanted([odd, lone, backed]), /^Cheapest .*Beta Booster Box in US stores, .*: \$149\.00 at Shop A\.$/);
  assert.match(wanted([odd, lone]), /^Cheapest .*Alpha Booster Box in US stores, /);
  assert.equal(wanted([odd]), "");
});

test("the list pages open with their own first answer", () => {
  assert.equal(partsText(dealAnswer({ name: "Beta Booster Box", cents: 4099, store: "Shop A", pct: 22 }, DAY)), `Top US deal, checked by ${US} on 21 December 2026: Beta Booster Box, US$40.99 at Shop A, 22% under TCGplayer's market price.`);
  const up = { name: "Alpha Deck", cents: 9546, change: 128 }, down = { name: "Beta Pack", cents: 5473, change: -64.44 };
  assert.equal(partsText(moversAnswer(up, down, DAY)), `Biggest riser this week, checked by ${US} on 21 December 2026: Alpha Deck, up 128.0% to US$95.46; biggest faller, Beta Pack, down 64.4% to US$54.73 (TCGplayer market price).`);
  assert.match(partsText(moversAnswer(up, null, DAY)), /up 128\.0% to US\$95\.46 \(TCGplayer market price\)\.$/);
  for (const none of [dealAnswer(null, DAY), moversAnswer(null, down, DAY)]) assert.deepEqual(none, []);
  assert.equal(beatsAnswer({ compared: 84, storeCheaper: 55, medianSaving: 9.3 }), "US stores beat TCGplayer's market price on 65% of 84 sealed products, by a median of 9.3%.");
  assert.equal(beatsAnswer({ compared: 1200, storeCheaper: 0, medianSaving: null }), "US stores beat TCGplayer's market price on 0% of 1,200 sealed products.");
  assert.equal(beatsAnswer({ compared: 0, storeCheaper: 0, medianSaving: null }), "");
});

test("the set list gives its newest set's prices without saying its name again, and the site's name goes where the price would come too late", () => {
  const newest = set([p("Booster Box", [o("a", 11999), o("b", 11900, "UK")])]);
  const by = (before: string, market: Market = "US") => partsText(newestSetAnswer(newest, market, before));
  assert.equal(by("Sets in order The newest set is Hyperia City (16 October 2026)."), `Cheapest prices in US stores, checked by ${US} on 21 December 2026: Booster Box $119.99 at Shop A.`);
  assert.equal(by("x".repeat(120)), "Cheapest prices in US stores on 21 December 2026: Booster Box $119.99 at Shop A.");
  assert.equal(by("", "AU"), partsText(setAnswer(newest, "AU")), "a market with none says where it can be had");
});

test("today's own list lines hold a price and a day early, and no product says its set twice", () => {
  const week = movers(7, 300);
  const lines = [dealLine(), week.up.length ? moversLine(week) : []].map((l) => partsText(l)).filter(Boolean);
  for (const line of lines) {
    assert.match(line.slice(0, 160), /checked by .* on \d{1,2} \w+ 20\d\d: .*\S/);
    assert.match(line, /US\$\d/);
    assert.doesNotMatch(line, /(\S.{8,}\S) \1/);
  }
});

test("a sale page opens with a deal in each of its first three countries, in that country's money", () => {
  const line = partsText(saleAnswer([{ market: "AU", name: `${G} Booster Box`, cents: 17500, pct: 30 }, { market: "UK", name: "X", cents: 8250, pct: 25 }, { market: "US", name: "Y", cents: 500, pct: 20 }], DAY));
  assert.equal(line, `Top deals, checked by ${US} on 21 December 2026: in Australia, ${G} Booster Box A$175.00 (30% under the store median); in the UK, X £82.50 (25% under); in the US, Y US$5.00 (20% under).`);
  assert.deepEqual(saleAnswer([], DAY), []);
});

test("today's own lines hold a price and a day in the first 200 characters, and name no paid row as a store", () => {
  // The heading and the bold line stand before it on the home page.
  const before = `${SITE.gameShort} Booster Box Prices Compare prices on ${SITE.gameShort} booster boxes${SITE.kits ? `, decks and ${SITE.kits.label}` : " and decks"}`;
  const home = homeLine(before);
  assert.ok(home.US, "the server HTML carries the US line");
  for (const [m, parts] of Object.entries(home)) {
    assert.match(`${before} ${partsText(parts!)}`.slice(0, 200), / stores(, checked by .*)? on \d{1,2} \w+ 20\d\d: .*[$£€]\d/, m);
    assert.doesNotMatch(partsText(parts!), /TCGplayer|eBay|Amazon/);
  }
  const sale = partsText(saleLine(saleDeals(["AU", "UK", "CA", "US", "EU", "SG"])));
  if (sale) assert.match(sale, /^Top deals, checked by .* on \d{1,2} \w+ 20\d\d: in [\w ]+, .*\d% under/);
});

test("the line is plain text in the HTML, the US one first, and the longest of the six keeps its height", () => {
  const lines = byMarket((m) => setAnswer(set([p("Booster Box", [o("a", 11999), o("b", 11900, "UK")])]), m));
  const html = renderToStaticMarkup(React.createElement(AnswerLine, { lines, tail: "Out 5 February 2027." }));
  assert.match(html, /data-answer=""/);
  assert.match(html, /<strong class="tabular text-ink">\$119\.99<\/strong> at Shop A\. Out 5 February 2027\.<\/span><\/p>$/);
  assert.doesNotMatch(html, /£119/);
  assert.match(html, /data-hold="[^"]* found no [^"]* Out 5 February 2027\."/);
  assert.equal(renderToStaticMarkup(React.createElement(AnswerLine, { lines: {} })), "");
  assert.equal(renderToStaticMarkup(React.createElement(AnswerParts, { parts: ["on ", { date: DAY }] })), `on <span data-checked-date="">${DAY}</span>`);
});

test("nothing but the share button stands between the heading and the line", () => {
  for (const page of ["preorders/page", "preorders/[slug]/page", "sets/page", "sets/[slug]/page", "sealed/page", "card/[slug]/page", "price-report/page"]) {
    const src = readFileSync(`src/app/${page}.tsx`, "utf8");
    const between = src.slice(src.indexOf("</h1>") + 5, src.indexOf("<AnswerLine"));
    assert.ok(src.includes("</h1>") && between.length > 0, `${page} has both`);
    assert.doesNotMatch(between.replace(/\{\/\*[\s\S]*?\*\/\}/g, ""), /<(p|h2|ul|dl|section|Link)\b/, page);
  }
  // The pages whose line is the same in every market.
  for (const page of ["app/movers/page", "app/tools/deal-finder/page", "app/hot-100/page", "components/HolidayDealsPage", "components/SaleSeasonPage"])
    assert.match(readFileSync(`src/${page}.tsx`, "utf8"), /<\/h1>\s*(\{\/\*[^\n]*\*\/\}\s*)?(\{[\w.> 0]+ && )?<p [^>]*data-answer=""[^>]*>\s*(\{c && top \? )?<AnswerParts/, page);
});
