// The first line under a release's heading: today's answer in one sentence (owner, 2026-12-22, AEO: "we need to focus"). Free ChatGPT
// answers from its own index, which keeps a page's address, its title and about 200 characters from the heading on, and nine in ten of
// those answers open no page at all. So whatever stands here is what an assistant knows of the page. It was "23 sealed products, the
// cheapest store first"; now it is what is cheapest, where, on which day, and who checked. The set and pre-order lines of TCG Prices
// (tcgcompare #487); /sealed/<type> and /sets keep their own (lib/type-list.ts).
//
// Every number is one the page already shows. A store is a store: never TCGplayer, eBay or Amazon. A price is in its market's own
// currency, never converted. Our name stands in the line because the title does not carry it: an answer can only credit a name it was
// given. Pure (tests/answer-lines.test.ts); drawn, in the visitor's own market, by components/AnswerLine.tsx.
import { SITE } from "@/site.config";
import { partsText, type MarketLines, type Part } from "@/lib/answer-parts";
import { money } from "@/lib/format";
import { withGame } from "@/lib/preorders";
import { CURRENCY, MARKETS, type Market, type Offer } from "@/lib/site-types";

const PLACE: Record<Market, { place: string; adjective: string }> = {
  US: { place: "the US", adjective: "US" },
  UK: { place: "the UK", adjective: "UK" },
  CA: { place: "Canada", adjective: "Canadian" },
  AU: { place: "Australia", adjective: "Australian" },
  EU: { place: "Europe", adjective: "European" },
  SG: { place: "Singapore", adjective: "Singapore" },
};
const NOT_A_STORE = new Set(["ebay", "tcgplayer", "amazon"]);
const onDay = (day: string | null): Part[] => (day ? [" on ", { date: day }] : [" today"]);

export interface AnswerProduct {
  /** The product's short name, as its tile shows it. */
  name: string;
  sealedType: string | null;
  /** TCGplayer's market price, US cents. */
  refCents: number | null;
  offers: readonly Offer[];
}
export interface SetInput {
  set: string;
  upcoming: boolean;
  products: readonly AnswerProduct[];
  /** "22 December 2026", the day the prices were read (lib/type-list.ts checkedDay); null is never guessed. */
  day: string | null;
}

/** What people ask for first; a type not named here comes after them. */
const ASKED_FOR = ["Booster Box", "Illumineer's Trove", "Starter Deck", "Structure Deck", "Deck", "Special Edition", "Tin", "Booster Pack", "Starter Deck Display", "Collection", "Prerelease", "Sleeved Pack", "Case"];
const rank = (type: string): number => ASKED_FOR.indexOf(type) + 1 || ASKED_FOR.length + 1;
/** The product people mean by a type: the booster box and pack, not the Collector one or the art bundle filed beside it. */
const PLAIN = /^booster (?:box|display|pack)$/i;

interface Row { type: string; label: string; cents: number }

/** One row per type, what people ask for first: the plain product when the set has it open, else the cheapest. */
export function askedFirst<T extends Pick<Row, "type" | "label" | "cents">>(rows: readonly T[], n = 2): T[] {
  const best = [...new Set(rows.map((x) => x.type))].map((type) => {
    const of = rows.filter((x) => x.type === type);
    const plain = of.filter((x) => PLAIN.test(x.label));
    return [...(plain.length ? plain : of)].sort((a, b) => a.cents - b.cents)[0];
  });
  return best.sort((a, b) => rank(a.type) - rank(b.type) || a.cents - b.cents).slice(0, n);
}

/** A product's name without its set: "Hyperia City Gift Box - Beast" in Hyperia City -> "Gift Box - Beast"; "" when it is the set itself. */
export function withoutSet(name: string, set: string): string {
  if (name.toLowerCase() === set.toLowerCase()) return "";
  const rest = name.toLowerCase().startsWith(set.toLowerCase()) ? name.slice(set.length) : "";
  const label = rest.replace(/^[\s:–—-]+/, "").trim();
  return label && /^[\s:–—-]/.test(rest) ? label : name;
}

/** What the set sells, each with the words that name it inside a line about the set. Loose extras (a promo card filed as "Other", the
 *  "Case File Cards" filed as cases) are left out; a boxed game that is its own set is not. */
function products(i: SetInput) {
  const sold = i.products.flatMap((p) => {
    const own = withoutSet(p.name, i.set) === "";
    return !p.sealedType || (p.sealedType === "Other" && !own) || (p.sealedType === "Case" && !/\bcase$/i.test(p.name)) ? [] : [{ ...p, type: p.sealedType, own }];
  });
  return sold.map((p) => {
    const short = withoutSet(p.name, i.set);
    // A name the set's cannot be taken from ("Starter Deck: The Heist - Beta") gives way to its type, unless the set has two of it.
    return { ...p, label: short === p.name && sold.filter((x) => x.type === p.type).length === 1 ? p.type : short };
  });
}

/** A row a visitor can take today at a store in their market. Before release every row is a pre-order; after it, one is not in stock. */
const openIn = (market: Market, upcoming: boolean) => (o: Offer): boolean =>
  o.market === market && o.currency === CURRENCY[market] && o.inStock && !o.stale && o.cents > 0 && (upcoming || !o.preorder) && !NOT_A_STORE.has(o.source);
/** Cheapest first; two stores at one price stand in the page's own order. */
const openRows = (offers: readonly Offer[], market: Market, upcoming: boolean): Offer[] => offers.filter(openIn(market, upcoming)).sort((a, b) => a.cents - b.cents);

/** The next store asks at most a fifth more: a price far under every other store's is the likeliest to be a misread listing. */
const BACKED = 1.2;
/** The market's cheapest store row in stock and whether a second store asks about the same; null when it stands far below the next one. */
export function lowest(offers: readonly Offer[], market: Market): { o: Offer; sure: boolean } | null {
  const [o, next] = openRows(offers, market, false).filter((x, k, all) => all.findIndex((y) => y.source === x.source) === k);
  return !o || (next && next.cents > o.cents * BACKED) ? null : { o, sure: !!next };
}

/** The market's cheapest open store for each product, what people ask for first. */
function cheapest(i: SetInput, market: Market, n?: number): Row[] {
  return askedFirst(
    products(i).flatMap((p): Row[] => {
      const o = openRows(p.offers, market, i.upcoming)[0];
      return o ? [{ type: p.type, label: p.label, cents: o.cents }] : [];
    }),
    n,
  );
}
/** "$119.99" to an American; everyone else is told whose dollars they are. */
const price = (cents: number, of: Market, reader: Market): Part => ({ price: `${of === "US" && reader !== "US" ? "US" : ""}${money(cents, CURRENCY[of])}` });
const say = (r: Row, of: Market, reader: Market): Part[] => [r.label ? `${r.label} ` : "", price(r.cents, of, reader)];
const sayAll = (rows: Row[], market: Market): Part[] => [...rows.flatMap((r, k) => [k ? ", " : "", ...say(r, market, market)]), "."];

/** What an assistant's index keeps of a page, counted from its heading (the note at the top). */
const KEPT = 200;
/** A line under `heading` names its set again, to be quotable alone. Where the name said twice pushes the first price past what an index
 *  keeps, `bare` starts the line instead: the heading right above has said it. */
function underHeading(heading: string, named: string, bare: string, rest: Part[]): Part[] {
  const toPrice = rest.slice(0, rest.findIndex((x) => typeof x !== "string" && "price" in x) + 1);
  return [`${heading} ${named}${partsText(toPrice)}`.length <= KEPT ? named : bare, ...rest];
}

/** /sets/<set> and /preorders/<set>: the cheapest booster box and the next thing people ask for, never the store that has it. `heading`
 *  is the one the line stands under; where it stands alone (the page's questions) there is none, and the set is always named. */
export function setAnswer(i: SetInput, market: Market, heading = ""): Part[] {
  const m = PLACE[market];
  const phrase = withGame(i.set);
  const what = i.upcoming ? "pre-orders" : "prices";
  const state = i.upcoming ? "open for pre-order" : "in stock";
  const start = (named: string, bare: string, rest: Part[]) => (heading ? underHeading(heading, named, bare, rest) : [named, ...rest]);
  const top = cheapest(i, market);
  if (top.length) return start(`Cheapest ${phrase} ${what}`, `Cheapest ${what}`, [` in ${m.adjective} stores, checked by ${SITE.name}`, ...onDay(i.day), ": ", ...sayAll(top, market)]);;
  // No store here has it. To an American TCGplayer's price answers first, because it is a US price; everyone else reads who has it.
  const other = MARKETS.filter((x) => x !== market).flatMap((x) => cheapest(i, x, 1).map((r) => ({ r, x })))[0];
  const ref = askedFirst(products(i).flatMap((p) => (p.refCents ? [{ type: p.type, label: p.label, cents: p.refCents }] : [])), 1)[0];
  const abroad: Part[] = other ? [` In ${PLACE[other.x].place}: `, ...say(other.r, other.x, market), "."] : [];
  const sold = "TCGplayer's market price";
  if (ref && market === "US") return start(`${sold} for ${phrase}`, sold, [...onDay(i.day), `: ${ref.label ? `${ref.label} ` : ""}`, price(ref.cents, "US", market), `. No US store ${SITE.name} checks has any of it ${state}.`, ...abroad]);
  return [
    `${SITE.name} found no ${m.adjective} store with ${phrase} ${state}`,
    ...onDay(i.day),
    ".",
    ...abroad,
    ...(ref ? [` TCGplayer's market price: ${ref.label ? `${ref.label} ` : ""}`, price(ref.cents, "US", market), "."] : []),
  ];
}

/** /sets, right after a sentence that names its newest set (`before`, heading included): that set's cheapest prices in the market, its name not
 *  said again. The site's name goes where the first price would still come after what an index keeps. */
export function newestSetAnswer(i: SetInput, market: Market, before: string): Part[] {
  const top = cheapest(i, market);
  if (!top.length) return setAnswer(i, market);
  const cheap = `Cheapest prices in ${PLACE[market].adjective} stores`;
  return underHeading(before, `${cheap}, checked by ${SITE.name}`, cheap, [...onDay(i.day), ": ", ...sayAll(top, market)]);
}

/** /preorders: the next release a store in this market takes orders for, else the next one. Soonest first, as the page lists them. */
export function preordersAnswer(releases: readonly SetInput[], market: Market): Part[] {
  const next = releases.find((r) => cheapest(r, market, 1).length) ?? releases[0];
  return next ? setAnswer(next, market) : [];
}

export interface ProductInput {
  name: string;
  upcoming: boolean;
  /** TCGplayer's market price, US cents. */
  refCents: number | null;
  offers: readonly Offer[];
  day: string | null;
}

/**
 * /card/<product>: who checked, the day, the price and the store, and only then the name. The heading right above has just said it, and said
 * twice before the price it pushed that past what an index keeps. TCGplayer's price stands beside the store's when it is lower, because the
 * big price under the heading is then TCGplayer's, and it answers when no store here has the product. It is a marketplace: "on TCGplayer".
 */
export function productAnswer(i: ProductInput, market: Market): Part[] {
  const m = PLACE[market];
  const lead: Part[] = [`Checked by ${SITE.name}`, ...onDay(i.day), ": "];
  const state = i.upcoming ? "open for pre-order" : "in stock";
  const rows = openRows(i.offers, market, i.upcoming);
  const tcg = i.offers.find((o) => o.source === "tcgplayer" && o.market === market && o.currency === CURRENCY[market] && o.inStock && !o.stale && o.cents > 0);
  if (rows.length) {
    const n = new Set(rows.map((o) => o.source)).size;
    const under: Part[] = tcg && tcg.cents < rows[0].cents ? [" (", price(tcg.cents, market, market), " on TCGplayer)"] : [];
    return [...lead, price(rows[0].cents, market, market), ...under, ` is the cheapest ${i.upcoming ? "pre-order" : "in-stock"} price in ${m.adjective} stores for ${i.name}. ${n} store${n === 1 ? " has" : "s have"} it ${state}.`];
  }
  const other = MARKETS.flatMap((x) => openRows(i.offers, x, i.upcoming).slice(0, 1).map((o) => ({ o, x })))[0];
  const abroad: Part[] = other ? [price(other.o.cents, other.x, market)] : [];
  const none = ` No ${m.adjective} store we read has ${i.name} ${state}.`;
  if (tcg) return [...lead, price(tcg.cents, market, market), " on TCGplayer.", none, ...(other ? [` In ${PLACE[other.x].place}: `, ...abroad, "."] : [])];
  if (other) return [...lead, ...abroad, ` in ${PLACE[other.x].place}.`, none];
  return [...lead, `no store we read has ${i.name} ${state}.`, ...(i.refCents ? [" TCGplayer's market price is ", price(i.refCents, "US", market), "."] : [])];
}

/** One box as the home page and /sealed speak of it: "Lorcana Hyperia City Booster Box". `label` is what is left without the set. */
export interface WantedBox { name: string; label: string; offers: readonly Offer[] }

/**
 * The home page, /sealed and /price-report: the booster box people open most that a store in the market has in stock, never the store's name. Of the
 * three they open most the plain one speaks for the game, and one that a second store backs goes before one a single store has. Never "the
 * cheapest box": that is often a listing filed as the wrong product.
 * `before` is what the reader has read by then, heading included: where the whole sentence would not fit in what an index keeps, the
 * site's name goes, then the game's. The title and the heading have said both.
 */
export function wantedAnswer(boxes: readonly WantedBox[], market: Market, day: string | null, before = ""): Part[] {
  const open = boxes.flatMap((b) => {
    const low = lowest(b.offers, market);
    return low ? [{ ...b, sure: low.sure, cents: low.o.cents }] : [];
  });
  const sure = open.filter((b) => b.sure);
  const first = (sure.length ? sure : open).slice(0, 3);
  const box = first.find((b) => PLAIN.test(b.label)) ?? first[0];
  if (!box) return [];
  const say = (name: string, by: string): Part[] => [`Cheapest ${name} in ${PLACE[market].adjective} stores${by}`, ...onDay(day), ": ", price(box.cents, market, market), "."];
  const game = `${SITE.gameShort} `;
  const shortest = say(box.name.startsWith(game) ? box.name.slice(game.length) : box.name, "");
  return [say(box.name, `, checked by ${SITE.name}`), say(box.name, "")].find((line) => `${before} ${partsText(line)}`.length <= KEPT) ?? shortest;
}

export interface SaleDeal { market: Market; name: string; cents: number; pct: number }
/** /boxing-day, /january-sales and /lunar-new-year: the deal people want most in each of the page's first three countries, in the page's
 *  order. One line for every reader, so a dollar always says whose it is. */
export function saleAnswer(deals: readonly SaleDeal[], day: string | null): Part[] {
  if (!deals.length) return [];
  const each = deals.map((d, k): Part[] => [`${k ? "; " : ""}in ${PLACE[d.market].place}, ${d.name} `, { price: `${d.market === "US" ? "US" : ""}${money(d.cents, CURRENCY[d.market])}` }, ` (${d.pct}% under${k ? "" : " the store median"})`]);
  return [`Top deals, checked by ${SITE.name}`, ...onDay(day), ": ", ...each.flat(), "."];
}

/** A dollar in a line that is the same for every reader. */
const usd = (cents: number): Part => ({ price: `US${money(cents)}` });

/** /tools/deal-finder: the US store deal people want most, under TCGplayer's market price like every row of the tool. */
export function dealAnswer(d: { name: string; cents: number; pct: number } | null, day: string | null): Part[] {
  return d ? [`Top US deal, checked by ${SITE.name}`, ...onDay(day), `: ${d.name}, `, usd(d.cents), `, ${d.pct}% under TCGplayer's market price.`] : [];
}

export interface Moved { name: string; cents: number; change: number }
const moved = (m: Moved): Part[] => [`${m.name}, ${m.change < 0 ? "down" : "up"} ${Math.abs(m.change).toFixed(1)}% to `, usd(m.cents)];
/** /movers and /hot-100: what TCGplayer's market price rose and fell most in seven days, as the page's first rows show it. */
export function moversAnswer(up: Moved | null, down: Moved | null, day: string | null): Part[] {
  if (!up) return [];
  return [`Biggest riser this week, checked by ${SITE.name}`, ...onDay(day), ": ", ...moved(up), ...(down ? ["; biggest faller, ", ...moved(down)] : []), " (TCGplayer market price)."];
}

/** /price-report, after the box people want most: how often a US store beats TCGplayer. */
export function beatsAnswer(b: { compared: number; storeCheaper: number; medianSaving: number | null }): string {
  if (!b.compared) return "";
  return `US stores beat TCGplayer's market price on ${Math.round((b.storeCheaper / b.compared) * 100)}% of ${b.compared.toLocaleString("en-US")} sealed products${b.medianSaving == null ? "" : `, by a median of ${b.medianSaving}%`}.`;
}

/** One line per market, for components/AnswerLine.tsx to pick from. A market with nothing to say is left out. */
export function byMarket(line: (market: Market) => Part[]): MarketLines {
  return Object.fromEntries(MARKETS.map((m) => [m, line(m)] as const).filter(([, parts]) => parts.length > 0));
}

/** The first line of /market: how many products the shops have and what the week did to their prices (lib/market-board.ts). */
export function marketAnswer(v: { inStock: number; tracked: number; tally: { compared: number; cheaper: number; dearer: number } | null }, m: Market, day: string | null): Part[] {
  const { place } = PLACE[m];
  const start = [`${SITE.name} found `, ...(v.inStock ? [`${v.inStock} of ${v.tracked} sealed ${SITE.gameShort} products in stock at shops in ${place}`] : [`no sealed ${SITE.gameShort} product in stock at the shops it checks in ${place}`]), ...onDay(day)];
  return v.tally ? [...start, `: ${v.tally.cheaper} cost less than a week ago and ${v.tally.dearer} cost more.`] : [...start, "."];
}
