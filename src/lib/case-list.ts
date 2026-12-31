// The cases someone can order today, for the pages that push them (owner, 2026-12-31: "Cases first as well. Big ticket items"; "a big push
// for big ticket items worth $600+ like cases"): the home page's Cases board, the cases page's buy list and the top of a set's buy list.
// US$600 and up first, then the cheaper ones, the most opened first in each. Only what this site already holds: no eBay call, no guess.
import { BIG_TICKET_CENTS, CASE_AD_MAX_CENTS, isCaseName } from "./case-first";
import { products, refCents, summaryOf } from "./data";
import { heldEbay, type HeldEbay } from "./ebay-turn";
import { HOME_DEMAND, productFacts } from "./home-demand";
import { CLICK_WEIGHT, demandOf } from "./home-rank";
import type { Market, Offer, Product } from "./site-types";

const NOT_A_SHOP = new Set(["ebay", "tcgplayer", "amazon"]);
const live = (o: Offer) => o.inStock && o.cents > 0;
const buyable = (p: Product) => summaryOf(p.id).best.some((o) => live(o) && o.source !== "ebay" && o.source !== "amazon");
const isCase = (p: Product) => p.kind === "sealed" && isCaseName(p.name);

/** What a case is worth: TCGplayer's market price, else what it is listed at in the US today. */
const worth = (p: Product): number => refCents(p.id) ?? casePriceIn(p, "US")?.cents ?? 0;
/** 0 = US$600 and up, 1 = a cheaper case, 2 = out of print and past what an ad may show. */
const tier = (p: Product): number => {
  const c = worth(p);
  return c > CASE_AD_MAX_CENTS ? 2 : c >= BIG_TICKET_CENTS ? 0 : 1;
};
const opened = (p: Product) => {
  const [views, clicks] = demandOf(productFacts(p), HOME_DEMAND);
  return views + clicks * CLICK_WEIGHT;
};

export function popularCases(limit: number): Product[] {
  return products()
    .filter((p) => isCase(p) && !!p.image && buyable(p) && tier(p) < 2)
    .map((p) => ({ p, t: tier(p), n: opened(p), c: worth(p) }))
    .sort((a, b) => a.t - b.t || b.n - a.n || b.c - a.c || a.p.id - b.p.id)
    .slice(0, limit)
    .map((x) => x.p);
}

/** A set's own list with up to two of its cases first, the big ones before the cheaper; the rest keep their order. */
export function casesOnTop<T extends Product>(sealed: readonly T[]): T[] {
  const lead = sealed.filter((p) => isCase(p) && buyable(p)).sort((a, b) => (tier(a) === 1 ? 1 : 0) - (tier(b) === 1 ? 1 : 0)).slice(0, 2);
  return [...lead, ...sealed.filter((p) => !lead.includes(p))];
}

/** eBay's own button beside the other one on a case or a US$600+ row (components/SealedQuickBuy.tsx): its held listing, else a search. */
export const ebayButtonOf = (p: Product): { held?: HeldEbay } | null =>
  isCase(p) || (p.kind === "sealed" && (refCents(p.id) ?? 0) >= BIG_TICKET_CENTS) ? { held: heldEbay(summaryOf(p.id).ebay) } : null;

/** What a case costs in a market today: its cheapest shop there, or TCGplayer in US$ where no shop has it or TCGplayer asks less. */
export function casePriceIn(p: Product, market: Market): Offer | null {
  const best = summaryOf(p.id).best.filter(live);
  const shop = best.filter((o) => o.market === market && !NOT_A_SHOP.has(o.source)).sort((a, b) => a.cents - b.cents)[0] ?? null;
  const tcg = best.find((o) => o.source === "tcgplayer") ?? null;
  return shop && !(tcg && tcg.currency === shop.currency && tcg.cents < shop.cents) ? shop : tcg;
}
