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
  /** The market's cheapest in-stock offer, or null: the row the table tags "Best price". Never a reference row. */
  cheapest: Offer | null;
  /**
   * What the tag adds when the two ways of comparing give two rows: "delivered" when the table ranks by item + shipping, "before shipping"
   * when the visitor ranks by item price. null when one row wins both ways, which is most products.
   */
  bestNote: "delivered" | "before shipping" | null;
  /**
   * The row the page's headline, first line and phone buy block name, when it asks less than `cheapest` before shipping and nothing on the
   * list asks less still: the table marks it "Lowest item price", so the price above the table can be found in it. "total" only.
   */
  lowestItem: Offer | null;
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
   * "always shown on top"): the pinned TCGplayer and eBay rows first, then a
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
const itemCents = (o: Offer) => o.cents;
const byItem = (a: Offer, b: Offer) => a.cents - b.cents;

/**
 * The price a row is listed at everywhere outside the table (headline, first line, phone buy block, description): a store's item price, an
 * eBay listing with its own postage. Shipping measured at a store's checkout (lib/store-shipping.ts) is only ever in the table.
 */
const listedCents = (o: Offer) => (o.shippingMeasuredAt ? o.cents : totalCents(o));
const byListed = (a: Offer, b: Offer) => listedCents(a) - listedCents(b);

/**
 * Amazon is never "the cheapest" or "Best price" (its price is licensed for 24 hours and is not in this data). An eBay listing IS the cheapest
 * when it is genuinely cheaper than every store (owner, 2026-11-18, withdrawing the 2026-11-14 rule): a stock listing, never more than 25%
 * under the cheapest store (that is a wrong product, not a deal). TCGplayer is an ordinary candidate, as it always was.
 */
export const neverCheapest = (o: Offer) => o.source === "amazon";
export const EBAY_MAX_UNDER_STORES = 0.75;

/**
 * `ranked` is in the order being compared and `value` is the price that order reads. eBay's floor is the lowest ITEM price a store asks,
 * not the price of the store that leads: the only store whose shipping we know can be a dear one, and eBay is not a wrong product for
 * asking less than that.
 */
export function cheapestOf(ranked: Offer[], value: (o: Offer) => number = totalCents): Offer | null {
  const candidates = ranked.filter((o) => !neverCheapest(o));
  const stores = candidates.filter((o) => o.source !== "ebay");
  const store = stores[0] ?? null;
  const ebay = candidates.find((o) => o.source === "ebay") ?? null;
  if (store && ebay && value(ebay) < value(store) && value(ebay) >= Math.min(...stores.map((o) => o.cents)) * EBAY_MAX_UNDER_STORES) return ebay;
  return store;
}

export function priceRows(offers: Offer[], market: Market, mode: ShipMode = "total"): PriceRows {
  const byPrice = mode === "price" ? byItem : byTotal;
  const local = offers.filter((o) => o.market === market);
  const open = local.filter((o) => o.inStock);
  const inStock = [...open].sort(byPrice);
  // Stale marketplace rows are neither live nor out of stock: they keep showing with their last price and last-checked time.
  const stale = local.filter((o) => o.stale && (o.source === "ebay" || o.source === "tcgplayer")).sort(byPrice);
  const outOfStock = local.filter((o) => !o.inStock && !o.stale).sort(byPrice);
  const refs = market === "US" ? [] : offers.filter((o) => o.market === "US" && (o.source === "tcgplayer" || o.source === "ebay")).sort(byPrice);
  // One row is usually the cheapest both ways. Where it is not, the tag says which way it won and the table marks the headline's row.
  // Each sort starts from the order the offers came in, so two rows at one price are told apart the same way here and in the headline.
  const delivered = cheapestOf([...open].sort(byTotal));
  const listed = cheapestOf([...open].sort(byListed), listedCents);
  const cheapest = mode === "price" ? cheapestOf([...open].sort(byItem), itemCents) : delivered;
  const bestNote = mode === "price" ? (cheapest !== delivered ? ("before shipping" as const) : null) : listed !== delivered ? ("delivered" as const) : null;
  const lowestItem = mode === "total" && listed && listed !== delivered && inStock.every((o) => neverCheapest(o) || o.cents >= listed.cents) ? listed : null;
  let paidAlternative: PriceRows["paidAlternative"] = null;
  if (cheapest && !isPaidSource(cheapest)) {
    // The cheaper of the two by delivered total: an eBay listing, whose postage is known, is not named over a cheaper TCGplayer price.
    const alt = inStock.filter(isPaidSource).sort((a, b) => totalCents(a) - totalCents(b))[0];
    if (alt && totalCents(alt) >= totalCents(cheapest) && totalCents(alt) <= totalCents(cheapest) * PAID_ALTERNATIVE_BAND) {
      paidAlternative = { offer: alt, pctMore: totalCents(cheapest) > 0 ? Math.round(((totalCents(alt) - totalCents(cheapest)) / totalCents(cheapest)) * 100) : 0 };
    }
  }
  const live = [...inStock, ...refs];
  const pick = (src: string) => inStock.find((o) => o.source === src) ?? refs.find((o) => o.source === src);
  const pinned = pinnedOrder(pick("ebay") ?? null, pick("tcgplayer") ?? null, market);
  // Marketplaces first (owner, 2026-12-02): the pinned TCGplayer and eBay rows lead, then a stale marketplace row (its last price, labelled),
  // then every other live row by delivered total (the cheapest store first), then out of stock. "Best price" is the cheapest row's tag.
  const staleOnly = stale.filter((o) => !live.includes(o));
  // TCGplayer above eBay even when only its last price is held (owner, 2027-01-02).
  const lead = [...pinned, ...staleOnly].sort((a, b) => Number(b.source === "tcgplayer") - Number(a.source === "tcgplayer"));
  const display = [...lead, ...live.filter((o) => !pinned.includes(o)), ...outOfStock];
  return { inStock, refs, outOfStock, stale, cheapest, bestNote, lowestItem, paidAlternative, display, pinned };
}

/**
 * The two pinned rows in display order: TCGplayer first, then eBay (owner,
 * 2027-01-02: "number 1 TCG Player, number 2 would be eBay, and then number 3
 * would be Amazon"); the price table draws Amazon right under them.
 */
export function pinnedOrder(ebay: Offer | null, tcgplayer: Offer | null, _market?: Market): Offer[] {
  return [tcgplayer, ebay].filter((o): o is Offer => o != null);
}
