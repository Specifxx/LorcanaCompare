// What the home page, /sealed and the sale pages open with (2026-12-22, AEO; DECISIONS.md, "The home page opens with a price"). Across our
// sites ChatGPT's readers open the home page more than any other page, about 570 times in the day we counted, and it said how many stores
// we read and never a price. The words are lib/answer-lines.ts's; this picks the products from today's data, the most opened first.
import { byMarket, saleAnswer, wantedAnswer, withoutSet, type SaleDeal, type WantedBox } from "@/lib/answer-lines";
import type { MarketLines, Part } from "@/lib/answer-parts";
import { priceOf, products, setById, storeDealsIn, worthFeaturing } from "@/lib/data";
import { rankBy, rankProducts } from "@/lib/home-demand";
import { shortName } from "@/lib/names";
import { withGame } from "@/lib/preorders";
import type { Market, Product } from "@/lib/site-types";
import { sourceNameServer } from "@/lib/sources";
import { checkedDay } from "@/lib/type-list";

/** "Lorcana Hyperia City Booster Box": the game, the set, then the product without its set. A name the set's cannot be taken from
 *  ("Starter Deck: The Heist - Retail") stands as it is, so no set is said twice. */
function named(p: Product): Pick<WantedBox, "name" | "label"> {
  const short = shortName(p.name);
  const set = setById(p.setId)?.name ?? "";
  const label = set ? withoutSet(short, set) : short;
  return { name: label === short ? withGame(short) : `${withGame(set)} ${label}`.trim(), label };
}

/** The home page and /sealed, `before` being each one's heading and whatever stands between it and this line. Twelve boxes, so a market
 *  where the first ones are sold out still has one. */
export function homeLine(before: string): MarketLines {
  const boxes = products().filter((p) => p.kind === "sealed" && p.sealedType === "Booster Box" && worthFeaturing(p.id) && !setById(p.setId)?.upcoming);
  const wanted = rankProducts(boxes).slice(0, 12).map((p): WantedBox => ({ ...named(p), offers: priceOf(p.id).offers }));
  const day = checkedDay();
  return byMarket((m) => wantedAnswer(wanted, m, day, sourceNameServer, before));
}

/** The middle of a few stores moves with one wrong listing; of five or more it does not. */
const SURE_STORES = 5;

/** A sale page, whose countries stand in the order its day matters in. A product is named once, so three countries say three things. */
export function saleLine(markets: readonly Market[]): Part[] {
  const said = new Set<number>();
  const deals = markets.flatMap((market): SaleDeal[] => {
    if (said.size >= 3) return [];
    const wanted = rankBy(storeDealsIn(market, 400, "sealed"), (d) => d.p).filter((d) => !d.offer.stale && !said.has(d.p.id));
    const d = wanted.find((x) => x.stores >= SURE_STORES) ?? wanted[0];
    if (!d) return [];
    said.add(d.p.id);
    return [{ market, name: named(d.p).name, cents: d.offer.cents, pct: d.saving }];
  });
  return saleAnswer(deals, checkedDay());
}
