// Launch fortnight (owner, 2026-12-21): a new set's launch alert and launch board.
//
// - The alert (components/LaunchAlert) is a back-in-stock watch on RiftCompare's shared alert service for the feed item
//   launchAlertId(set). lib/alert-feed.ts publishes that item ONLY after the street date, for LAUNCH_WINDOW_DAYS: the cheapest
//   in-stock booster box of the set (a store or TCGplayer, never eBay, never a pre-order row) per market. So a pre-order never
//   fires it. Where a box MSRP is published (LAUNCH_BOX_MSRP, sourced; none yet) the alert is a price alert at that MSRP instead.
//   Never an invented MSRP.
// - The board (components/LaunchBoard) is the pre-order page's released state for the same window: in stock / sold out /
//   cheapest per product and market, from the last price run.
import type { Market, Offer, Product, SetInfo } from "./site-types";
import { MARKETS } from "./site-types";
import { isPreorder, todayIso } from "./preorders";

export const LAUNCH_WINDOW_DAYS = 45;
const DAY = 86_400_000;

/** A set's published booster box MSRP per market, in cents, with its source in a comment. Empty: none is published. */
export const LAUNCH_BOX_MSRP: Record<string, Partial<Record<Market, number>>> = {};

export const launchAlertId = (s: Pick<SetInfo, "slug">) => `launch:${s.slug}`;

/** Released, and within LAUNCH_WINDOW_DAYS of the street date. Pure. */
export function inLaunchWindow(s: Pick<SetInfo, "upcoming" | "releasedOn">, today = todayIso()): boolean {
  if (isPreorder(s, today) || !s.releasedOn) return false;
  const age = (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${s.releasedOn}T00:00:00Z`)) / DAY;
  return age >= 0 && age < LAUNCH_WINDOW_DAYS;
}

/** The launch alert can be signed up for: upcoming, or inside the launch window. Pure. */
export const launchSignupOpen = (s: Pick<SetInfo, "upcoming" | "releasedOn">, today = todayIso()) => isPreorder(s, today) || inLaunchWindow(s, today);

/** The home page names a release this many days ahead. */
export const HOME_ROW_DAYS = 45;

/** The set a launch sign-up row may offer: still to come, and on the home page only when close. Null from release day on. Pure. */
export function launchRowSet<T extends Pick<SetInfo, "upcoming" | "releasedOn">>(s: T | null | undefined, place: "home" | "guide" | "set", today = todayIso()): T | null {
  if (!s || !s.releasedOn || !isPreorder(s, today)) return null;
  const days = (Date.parse(`${s.releasedOn}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000;
  return place === "home" && days > HOME_ROW_DAYS ? null : s;
}

/** The coming set a guide is about: the one its title names. Pure. */
export const guideLaunchSet = <T extends Pick<SetInfo, "name" | "upcoming" | "releasedOn">>(title: string, sets: readonly T[], today = todayIso()): T | null =>
  sets.find((s) => isPreorder(s, today) && title.toLowerCase().includes(s.name.toLowerCase())) ?? null;

const isStore = (o: Offer) => o.source !== "ebay" && o.source !== "tcgplayer" && o.source !== "amazon";

/** The launch feed item's prices: the cheapest in-stock, non-pre-order booster box offer per market (stores and TCGplayer). Pure. */
export function launchPrices(boxes: { offers: Offer[] }[]): Partial<Record<Market, number>> {
  const out: Partial<Record<Market, number>> = {};
  for (const b of boxes) {
    for (const o of b.offers) {
      if (!o.inStock || o.preorder || o.stale || o.source === "ebay" || o.source === "amazon" || !(o.cents > 0)) continue;
      if (out[o.market] == null || o.cents < out[o.market]!) out[o.market] = o.cents;
    }
  }
  return out;
}

export interface LaunchRow {
  slug: string;
  name: string;
  inStock: number;
  soldOut: number;
  lowestCents: number | null;
  /** The set's booster box: the one row an MSRP is compared with. */
  box: boolean;
}

/** Board rows per market: stores counted (never eBay, TCGplayer or Amazon), the cheapest in-stock store price. Pure. */
export function launchBoardRows(products: { slug: string; name: string; offers: Offer[]; box?: boolean }[]): Partial<Record<Market, LaunchRow[]>> {
  const out: Partial<Record<Market, LaunchRow[]>> = {};
  for (const m of MARKETS) {
    const rows: LaunchRow[] = [];
    for (const p of products) {
      const mine = p.offers.filter((o) => o.market === m && isStore(o) && !o.stale);
      const open = mine.filter((o) => o.inStock && !o.preorder);
      const soldOut = mine.filter((o) => !o.inStock).length;
      if (!open.length && !soldOut) continue;
      rows.push({ slug: p.slug, name: p.name, inStock: new Set(open.map((o) => o.source)).size, soldOut, lowestCents: open.length ? Math.min(...open.map((o) => o.cents)) : null, box: !!p.box });
    }
    if (rows.length) out[m] = rows;
  }
  return out;
}

export type { Product };
