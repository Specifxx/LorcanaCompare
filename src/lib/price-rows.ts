// The order of a product's price rows for one market, shared by the price
// table, the phone buy block and the sticky buy bar so they can never disagree
// about which row is "cheapest" (RiftCompare's computeMarket, same rule).
//
//   1. the market's own in-stock offers, cheapest delivered total first
//   2. outside the US, TCGplayer and eBay US as the reference ("≈" converted)
//   3. the market's out-of-stock offers, cheapest first (the table folds them)
//
// Delivered total (item + postage where the postage is known): the table shows
// the total as the main price, so the order a buyer reads is the order the
// prices go up in (mobile test BUG-05, 2026-12-02). Where postage is unknown
// the row shows the item price with "+ postage".
import type { Market, Offer } from "./site-types";

export interface PriceRows {
  inStock: Offer[];
  refs: Offer[];
  outOfStock: Offer[];
  /** The market's cheapest in-stock offer, or null. Never a reference row. */
  cheapest: Offer | null;
  /**
   * When `cheapest` is a store (whose link pays nothing), the market's cheapest
   * in-stock eBay or TCGplayer offer if it is within PAID_ALTERNATIVE_BAND of
   * it, with how much more it costs; else null. The phone buy block names it on
   * a second line (2026-10-27, owner: more eBay and TCGplayer clicks), or an eBay
   * search when there is none (2026-10-28). A real
   * row at its real price, never called cheaper, never reordered.
   */
  paidAlternative: { offer: Offer; pctMore: number } | null;
  /** Stale marketplace rows (eBay/TCGplayer past their age bound): the last price with its last-checked time, never the best price (owner, 2026-12-02). */
  stale: Offer[];
  /**
   * The table's display order (owner, 2026-12-02: eBay and TCGplayer are
   * "always shown on top"): the pinned eBay and TCGplayer rows first, then a
   * stale marketplace row, then every other live row by delivered total (in
   * stock, then references), then out of stock. `cheapest` wears the Best
   * price tag whichever row it is.
   */
  display: Offer[];
  pinned: Offer[];
}

/** At most 50% above the cheapest in-stock item price (20% until 2026-10-28, when the owner asked for eBay to be pushed harder). */
export const PAID_ALTERNATIVE_BAND = 1.5;

const isPaidSource = (o: Offer) => o.source === "ebay" || o.source === "tcgplayer";

/** The delivered total: item + postage where the postage is known, else the item price (shown with "shipping unknown"). */
export const totalCents = (o: Offer) => o.cents + (o.shippingCents ?? 0);

/** How the table ranks: "total" = item + known shipping (the default), "price" = item price alone (the visitor's choice). */
export type ShipMode = "price" | "total";

/**
 * "total": the rows whose shipping is known by item + shipping, then the rows whose shipping is unknown by item price (Reddit feedback,
 * 2026-12-21: an unknown shipping cost is never ranked as if it were free; until then a $95 store with unknown postage ranked ahead of
 * a $105 one shipped free). "price": item price.
 */
const byTotal = (a: Offer, b: Offer) => {
  const ka = a.shippingCents != null;
  const kb = b.shippingCents != null;
  if (ka && kb) return totalCents(a) - totalCents(b);
  if (ka !== kb) return ka ? -1 : 1;
  return a.cents - b.cents;
};
const byItem = (a: Offer, b: Offer) => a.cents - b.cents;

/**
 * Amazon is never "the cheapest" or "Best price" (its price is licensed for 24 hours and is not in this data). An eBay listing IS the cheapest
 * when it is genuinely cheaper than every store (owner, 2026-11-18, withdrawing the 2026-11-14 rule): a stock listing, never more than 25%
 * under the cheapest store (that is a wrong product, not a deal). TCGplayer is an ordinary candidate, as it always was.
 */
export const neverCheapest = (o: Offer) => o.source === "amazon";
export const EBAY_MAX_UNDER_STORES = 0.75;
export function cheapestOf(inStock: Offer[]): Offer | null {
  const candidates = inStock.filter((o) => !neverCheapest(o));
  const store = candidates.find((o) => o.source !== "ebay") ?? null;
  const ebay = candidates.find((o) => o.source === "ebay") ?? null;
  if (store && ebay && totalCents(ebay) < totalCents(store) && totalCents(ebay) >= totalCents(store) * EBAY_MAX_UNDER_STORES) return ebay;
  return store;
}

export function priceRows(offers: Offer[], market: Market, mode: ShipMode = "total"): PriceRows {
  const byPrice = mode === "price" ? byItem : byTotal;
  const local = offers.filter((o) => o.market === market);
  const inStock = local.filter((o) => o.inStock).sort(byPrice);
  // Stale marketplace rows are neither live nor out of stock: they keep showing with their last price and last-checked time.
  const stale = local.filter((o) => o.stale && (o.source === "ebay" || o.source === "tcgplayer")).sort(byPrice);
  const outOfStock = local.filter((o) => !o.inStock && !o.stale).sort(byPrice);
  const refs = market === "US" ? [] : offers.filter((o) => o.market === "US" && (o.source === "tcgplayer" || o.source === "ebay")).sort(byPrice);
  const cheapest = cheapestOf(inStock);
  let paidAlternative: PriceRows["paidAlternative"] = null;
  if (cheapest && !isPaidSource(cheapest)) {
    const alt = inStock.find(isPaidSource);
    if (alt && totalCents(alt) >= totalCents(cheapest) && totalCents(alt) <= totalCents(cheapest) * PAID_ALTERNATIVE_BAND) {
      paidAlternative = { offer: alt, pctMore: totalCents(cheapest) > 0 ? Math.round(((totalCents(alt) - totalCents(cheapest)) / totalCents(cheapest)) * 100) : 0 };
    }
  }
  const live = [...inStock, ...refs];
  const pick = (src: string) => inStock.find((o) => o.source === src) ?? refs.find((o) => o.source === src);
  const pinned = pinnedOrder(pick("ebay") ?? null, pick("tcgplayer") ?? null, market);
  // Marketplaces first (owner, 2026-12-02): the pinned eBay and TCGplayer rows lead, then a stale marketplace row (its last price, labelled),
  // then every other live row by delivered total (the cheapest store first), then out of stock. "Best price" is the cheapest row's tag.
  const staleOnly = stale.filter((o) => !live.includes(o));
  const display = [...pinned, ...staleOnly, ...live.filter((o) => !pinned.includes(o)), ...outOfStock];
  return { inStock, refs, outOfStock, stale, cheapest, paidAlternative, display, pinned };
}

/**
 * The two pinned rows in display order: eBay always first, then TCGplayer
 * (owner, 2026-11-06: eBay and Amazon "sit on the very top", eBay first and
 * Amazon second; the price table draws Amazon right under eBay). From
 * 2026-10-27 to 2026-11-06 the cheaper of the two led, TCGplayer on a tie.
 */
export function pinnedOrder(ebay: Offer | null, tcgplayer: Offer | null, _market?: Market): Offer[] {
  return [ebay, tcgplayer].filter((o): o is Offer => o != null);
}
