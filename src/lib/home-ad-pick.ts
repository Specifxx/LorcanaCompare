// Which product goes where in the home page's ads. Pure (tests/home-ads.test.ts), no data access: the browser imports it.
import { casesFirst, isCaseName, leadCase } from "./case-first";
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

/** Cases first, a box between each (owner, 2026-12-31; lib/case-first.ts). */
export const caseTiles = <T extends { name: string; cents: number }>(rows: readonly T[]): T[] => casesFirst(rows, (r) => r.name, (r) => r.cents);

/** A box most people would buy: the first at 40 to 500 in its own currency, else the first that is not a case, else the first. */
export function boxToShow<T extends HomeTile>(rows: readonly T[], not?: number): T | null {
  const open = rows.filter((r) => r.id !== not);
  return open.find((r) => r.cents >= 4000 && r.cents <= 50000 && !isCaseName(r.name)) ?? open.find((r) => !isCaseName(r.name)) ?? open[0] ?? null;
}

const caseToShow = <T extends HomeTile>(rows: readonly T[]): T | null => leadCase(rows, (r) => r.name, (r) => r.cents);

/**
 * The hero's two products, never the same one twice: one sealed case and one box (owner, 2026-12-31: "Cases first … Big ticket items").
 * The case is eBay's where the import holds a live listing of one, else TCGplayer's. `ebayLive`: a real listing, not a search.
 */
export function heroPair(tcg: readonly HomeTile[], live: readonly HomeTile[]): { tcg: HomeTile | null; ebay: HomeTile | null; ebayLive: boolean } {
  const kase = caseToShow(live);
  const a = kase ? boxToShow(tcg, kase.id) : caseToShow(tcg) ?? boxToShow(tcg);
  const b = kase ?? boxToShow(live, a?.id);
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
