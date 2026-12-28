// The quick view's two listing blocks (components/QuickListings.tsx), pure and safe for the browser: types only from card-ads.ts.
import type { AdTile, CardAds } from "./card-ads";
import type { Market } from "./site-types";

/** eBay tiles in the row; about four are in view on a computer. */
export const QUICK_EBAY_MAX = 8;
/** TCGplayer rows under the photo. */
export const QUICK_TCG_MAX = 5;
/** A market's own eBay listings stand alone from this many; fewer, and eBay US's follow them. */
export const QUICK_EBAY_OWN = 4;

export interface QuickEbayTile {
  t: AdTile;
  /** The eBay site the listing is on (its link and its currency). */
  market: Market;
}

/** The eBay listings a visitor sees: this product's own first (the route puts it there), their own market's, then eBay US's when those are few. */
export function quickEbayTiles(ads: CardAds | null | undefined, market: Market): QuickEbayTile[] {
  const own = (ads?.ebay?.[market] ?? []).filter((t) => t.image).map((t) => ({ t, market }));
  if (market === "US" || own.length >= QUICK_EBAY_OWN) return own.slice(0, QUICK_EBAY_MAX);
  const us = (ads?.ebay?.US ?? []).filter((t) => t.image && !own.some((o) => o.t.id === t.id)).map((t) => ({ t, market: "US" as Market }));
  return [...own, ...us].slice(0, QUICK_EBAY_MAX);
}

export const quickTcgTiles = (ads: CardAds | null | undefined): AdTile[] => (ads?.tcgplayer ?? []).filter((t) => t.image).slice(0, QUICK_TCG_MAX);
