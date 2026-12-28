// Which product goes where in the home page's ads. Pure (tests/home-ads.test.ts), no data access: the browser imports it.
import type { KitAdTile } from "./kits";
import type { Market } from "./site-types";

export interface HomeTile {
  id: number;
  /** The set's slug, so the panel can lead with the sets this visitor opened. */
  set: string | null;
  slug: string;
  name: string;
  image: string;
  cents: number;
  currency: string;
  url: string;
}
export interface HomeAdData {
  /** TCGplayer's market price, US$, most popular first. */
  tcg: HomeTile[];
  /** The import's own eBay listings per market, with their prices. */
  ebay: Partial<Record<Market, HomeTile[]>>;
  /** Model kits (SITE.kits): eBay searches, no price of ours. */
  kits: KitAdTile[];
  kitWord: string;
  tcgUrl: string;
  ebayQuery: string;
}

export type EbayMarket = "US" | "UK" | "AU" | "CA";
export const ebayMarketOf = (m: Market): EbayMarket => (m === "UK" || m === "AU" || m === "CA" ? m : "US");

/** Under this many listings a shop's own row is not worth calling live. */
export const LIVE_MIN = 3;

/** The visitor's own eBay's listings, else eBay US's, else none. */
export function liveListings(d: HomeAdData | null, market: Market): { market: EbayMarket; tiles: HomeTile[] } {
  const own = ebayMarketOf(market);
  for (const m of [own, "US"] as const) {
    const tiles = d?.ebay[m] ?? [];
    if (tiles.length >= LIVE_MIN) return { market: m, tiles };
  }
  return { market: own, tiles: [] };
}

/** Boxes and packs before cases: nobody is met by a US$1,000 case first, and a cut-off name would hide that it is one. */
export function casesLast<T extends { name: string }>(rows: readonly T[]): T[] {
  const isCase = (r: T) => /\bcase\b/i.test(r.name);
  return [...rows.filter((r) => !isCase(r)), ...rows.filter(isCase)];
}

/** A box most people would buy, not a four-figure case: the first at 40 to 500 in its own currency, else the first that is not a case. */
export function boxToShow<T extends HomeTile>(rows: readonly T[], not?: number): T | null {
  const open = rows.filter((r) => r.id !== not);
  return open.find((r) => r.cents >= 4000 && r.cents <= 50000 && !/\bcase\b/i.test(r.name)) ?? casesLast(open)[0] ?? null;
}

/** The hero's two products, never the same one twice: a TCGplayer box, and another from eBay (`live` when the import holds one). */
export function heroPair(tcg: readonly HomeTile[], live: readonly HomeTile[]): { tcg: HomeTile | null; ebay: HomeTile | null; ebayLive: boolean } {
  const a = boxToShow(tcg);
  const b = boxToShow(live, a?.id);
  return { tcg: a, ebay: b ?? boxToShow(tcg, a?.id), ebayLive: !!b };
}

/** One of each in turn, `a` first; when one runs out the other goes on. */
export function takeTurns<T>(a: readonly T[], b: readonly T[]): T[] {
  const out: T[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (i < a.length) out.push(a[i]);
    if (i < b.length) out.push(b[i]);
  }
  return out;
}
