// What the home page, /sealed, the sale pages, the Deal Finder, /movers and /hot-100 open with (2026-12-22, AEO; DECISIONS.md, "The home page
// opens with a price" and "The list pages open with their answer"). Across our sites ChatGPT's readers open the home page more than any
// other page, about 570 times in the day we counted, and it said how many stores we read and never a price.
// The words are lib/answer-lines.ts's; this picks the products from today's data, the most opened first.
import { byMarket, dealAnswer, lowest, moversAnswer, saleAnswer, wantedAnswer, withoutSet, type Moved, type SaleDeal, type WantedBox } from "@/lib/answer-lines";
import type { MarketLines, Part } from "@/lib/answer-parts";
import { deals, priceOf, products, setById, storeDealsIn, worthFeaturing, type Deal, type Mover } from "@/lib/data";
import { rankBy, rankProducts } from "@/lib/home-demand";
import { shortName } from "@/lib/names";
import { withGame } from "@/lib/preorders";
import type { Market, Offer, Product } from "@/lib/site-types";
import { sourceNameServer } from "@/lib/sources";
import { checkedDay } from "@/lib/type-list";

/** "Lorcana Hyperia City Booster Box": the game, the set, then the product without its set. A name the set's cannot be taken from
 *  ("Starter Deck: The Heist - Retail") stands as it is, so no set is said twice. */
function named(p: Product, game = withGame): Pick<WantedBox, "name" | "label"> {
  const short = shortName(p.name);
  const set = setById(p.setId)?.name ?? "";
  const label = set ? withoutSet(short, set) : short;
  return { name: label === short ? game(short) : `${game(set)} ${label}`.trim(), label };
}

const spoken = (p: Product): string => named(p).name;
/** Its name without the game, for the next product of a sentence that has said the game once. */
const again = (p: Product): string => named(p, (name) => name).name;

/** The home page, /sealed and /price-report, `before` being each one's heading and whatever stands between it and this line. Twelve boxes, so a market
 *  where the first ones are sold out still has one. */
export function homeLine(before: string): MarketLines {
  const boxes = products().filter((p) => p.kind === "sealed" && p.sealedType === "Booster Box" && worthFeaturing(p.id) && !setById(p.setId)?.upcoming);
  const wanted = rankProducts(boxes).slice(0, 12).map((p): WantedBox => ({ ...named(p), offers: priceOf(p.id).offers }));
  const day = checkedDay();
  return byMarket((m) => wantedAnswer(wanted, m, day, sourceNameServer, before));
}

/** The middle of a few stores moves with one wrong listing; of five or more it does not. */
const SURE_STORES = 5;

/** A deal the page's first line may name: its product's cheapest store, a second store asks about the same, and TCGplayer's own row, in the
 *  same table, does not ask less. */
function worthNaming(d: { p: Product; offer: Offer }, market: Market): boolean {
  const { offers } = priceOf(d.p.id);
  const low = lowest(offers, market);
  return !!low?.sure && low.o.cents === d.offer.cents && !offers.some((o) => o.source === "tcgplayer" && o.market === market && o.inStock && o.currency === low.o.currency && o.cents < low.o.cents);
}

/** The deals a sale page opens with, whose countries stand in the order its day matters in: what people want most, never the widest gap. A
 *  product is named once, so three countries say three things. `key` is the deal's row on the page ("US:706154"). */
export function saleDeals(markets: readonly Market[]): (SaleDeal & { key: string })[] {
  const said = new Set<number>();
  return markets.flatMap((market) => {
    if (said.size >= 3) return [];
    const wanted = rankBy(storeDealsIn(market, 400, "sealed"), (d) => d.p).filter((d) => !said.has(d.p.id) && worthNaming(d, market));
    const d = wanted.find((x) => x.stores >= SURE_STORES) ?? wanted[0];
    if (!d) return [];
    const name = said.size ? again(d.p) : spoken(d.p);
    said.add(d.p.id);
    return [{ key: `${market}:${d.p.id}`, market, name, cents: d.offer.cents, pct: d.saving }];
  });
}
export const saleLine = (top: readonly SaleDeal[]): Part[] => saleAnswer(top, checkedDay());

/** Past 45% under, a listing is far likelier the wrong product than a deal (lib/data.ts storeDealsIn). */
const MOST_UNDER = 45;
/** The US store deal under TCGplayer's market price that people want most. */
export function topDeal(): Deal | undefined {
  const open = deals(400).filter((d) => d.offer.market === "US" && d.saving <= MOST_UNDER && !setById(d.p.setId)?.upcoming);
  return rankBy(open, (x) => x.p).find((x) => worthNaming(x, "US"));
}
/** The Deal Finder. */
export const dealLine = (d = topDeal()): Part[] => dealAnswer(d ? { name: spoken(d.p), cents: d.offer.cents, store: sourceNameServer(d.offer).trim(), pct: d.saving } : null, checkedDay());

const asMoved = (m: Pick<Mover, "p" | "cents" | "change"> | undefined, name = spoken): Moved | null => (m ? { name: name(m.p), cents: m.cents, change: m.change } : null);
/** /movers: the week's first riser and first faller, as its lists show them. */
export const moversLine = (w: { up: readonly Mover[]; down: readonly Mover[] }): Part[] => moversAnswer(asMoved(w.up[0]), asMoved(w.down[0], w.up.length ? again : spoken), checkedDay());
type Hot = { item: Product; cents: number; change: number };
/** /hot-100: the first of its chart and of its drops, on the chart's own day. */
export const hotLine = (top: Hot, fall: Hot | undefined, day: string): Part[] => moversAnswer(asMoved({ ...top, p: top.item }), asMoved(fall && { ...fall, p: fall.item }, again), day);
