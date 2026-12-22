// Price sanity for the rows the import builds itself (TCGplayer and eBay).
// Store rows are checked as they match (scripts/import-all.ts, step 1); these
// two were trusted as they came, and showed a US$1.00 TCGplayer "low" on a
// US$150 booster box and a booster-box listing as a booster pack on eBay.

/** TCGplayer's "low" is its single cheapest listing, junk included. Under half
 *  the market price it is a mislisting or a damaged copy, not a price anyone
 *  can count on: show the market price instead. Below US$3 (the store rule's
 *  floor) a cent-level low is normal and stays. */
export function tcgplayerOfferCents(lows: number[], ref: number | null | undefined): number | null {
  const low = lows.length ? Math.min(...lows) : null;
  if (low == null) return ref ?? null;
  if (ref != null && ref >= 300 && low < ref * 0.5) return ref;
  return low;
}

/** The USD price an eBay row is judged against: TCGplayer's reference, or for a
 *  product TCGplayer doesn't price yet (a launch-week pack) the cheapest
 *  in-stock store price. Null means nothing to judge by. */
export function ebayReferenceUsd(ref: number | null | undefined, storeUsd: number[]): number | null {
  if (ref != null) return ref;
  return storeUsd.length ? Math.min(...storeUsd) : null;
}

/** An eBay row is shown only against a reference, and only within a quarter to
 *  four times it (the store rule): outside that it is another product. */
export function ebayTrusted(usd: number, reference: number | null): boolean {
  return reference != null && usd >= reference * 0.25 && usd <= reference * 4;
}

/** The right product at the wrong price (TCG Prices' rule of 2026-12-22, here since 2026-12-23). The eBay row opens the price
 *  table, so where five or more shops have the product in stock it is held to what they ask, in their own market and currency:
 *   - under three quarters of the cheapest of them AND of TCGplayer's market, postage included, is too good to be true: the
 *     price of a fake or of a part, not of a bargain;
 *   - over 1.75 times their median AND over 1.5 times TCGplayer's market is not eBay's price for it, only the cheapest listing
 *     one search happened to read. The shops' prices are without postage and eBay's often include it, so a parcel's worth
 *     (US$8) comes on top: a US$10 pack is right beside US$5.
 *  With fewer shops there is nothing to hold it to but ebayTrusted, and a dear row is kept: it may be the only listing there
 *  is. No row left means the tagged search. */
export interface EbayBand {
  min: number;
  max: number;
}
export const EBAY_BAND = { shops: 5, floor: 0.75, median: 1.75, market: 1.5, postageUsd: 800 };

/** The band for one product in one market, in that market's cents. `shops`: the cheapest in-stock price of each shop;
 *  `marketCents`: TCGplayer's market in the same currency; `rate`: that currency per US dollar. */
export function ebayBand(shops: readonly number[], marketCents: number | null | undefined, rate = 1): EbayBand {
  const s = shops.filter((c) => c > 0).sort((a, b) => a - b);
  if (s.length < EBAY_BAND.shops) return { min: 0, max: Infinity };
  const median = s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
  return {
    min: Math.min(s[0], marketCents || Infinity) * EBAY_BAND.floor,
    max: Math.max(median * EBAY_BAND.median, (marketCents || 0) * EBAY_BAND.market) + EBAY_BAND.postageUsd * rate,
  };
}

/** The band from a product's own offers: its in-stock store rows in the market, one price a shop. `usdMarket`: TCGplayer's
 *  market in US cents. */
export function ebayBandOf(offers: readonly { source: string; market: string; cents: number; inStock: boolean }[] | undefined, market: string, usdMarket: number | null | undefined, rate: number): EbayBand {
  const cheapest = new Map<string, number>();
  for (const o of offers ?? []) {
    if (!o.inStock || o.market !== market || /^(ebay|tcgplayer|amazon)/.test(o.source)) continue;
    cheapest.set(o.source, Math.min(o.cents, cheapest.get(o.source) ?? Infinity));
  }
  return ebayBand([...cheapest.values()], usdMarket == null ? null : usdMarket * rate, rate);
}

const words = (s: string): string[] => s.toLowerCase().match(/[a-z0-9]+/g) ?? [];

/** The single decks a display is made of: TCGplayer names the display like the deck plus "Display" ("Starter Deck 09:
 *  Destiny Ignition Display"), or like the decks without what stands in their brackets ("… Starter Deck (Amber &
 *  Emerald)"). Display id -> the decks' ids; a display with no such sibling is left out. */
export function displayUnits(products: { id: number; setId: number; name: string; kind: string }[]): Map<number, number[]> {
  const byName = new Map<string, number[]>();
  const add = (key: string, id: number) => byName.set(key, [...(byName.get(key) ?? []), id]);
  const sealed = products.filter((p) => p.kind === "sealed");
  for (const p of sealed) {
    const full = words(p.name).join(" ");
    const plain = words(p.name.replace(/\([^)]*\)/g, " ")).join(" ");
    add(`${p.setId}|${full}`, p.id);
    if (plain !== full) add(`${p.setId}|${plain}`, p.id);
  }
  const out = new Map<number, number[]>();
  for (const p of sealed) {
    const all = words(p.name);
    if (!all.includes("display") || all.includes("case")) continue;
    const units = byName.get(`${p.setId}|${all.filter((w) => w !== "display").join(" ")}`)?.filter((id) => id !== p.id);
    if (units?.length) out.set(p.id, units);
  }
  return out;
}

/** "Gundam TCG | Starter Deck Display ST 09 Destiny Ignition" at EUR 39.90 is one deck: a display holds six or more. A price
 *  at most 1.5 times the dearest of its decks, and under half the display's own market price where it has one, is one
 *  deck's (YGO Compare's rule of 2026-11-28, here since 2026-12-22). It can only refuse. */
export function pricedAsOneUnit(usd: number, displayRef: number | null | undefined, unitRefs: (number | null | undefined)[]): boolean {
  const unit = Math.max(0, ...unitRefs.map((r) => r ?? 0));
  return unit > 0 && usd <= unit * 1.5 && (displayRef == null || usd < displayRef * 0.5);
}
