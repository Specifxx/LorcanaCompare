// The card ad strips (owner, 2026-10-28: "more TCGplayer ads and more eBay
// ads", like the eBay banner of real cards that earns on Rift Compare). Each
// tile is a real product with its own photo and a real price from today's
// import: the cheapest live eBay Buy It Now in a market, or TCGplayer's market
// price. No extra eBay calls (the listings are the import's own results, kept
// in summary.json's `e`), no hosted creatives, nothing that can expire.
//
// Ads, not price claims: a tile never feeds a "cheapest" line, a sort or
// structured data, and the strips sit below the price comparison, never
// between a visitor and the price rows.
import { readFileSync } from "node:fs";
import path from "node:path";
import { ebayQueryOf, tcgplayerSlugOf } from "@/lib/lines";
import { amazonItemUrl } from "./affiliate";
import { SITE } from "@/site.config";
import type { Market, Offer, Product, SetInfo } from "./site-types";
import { products, refCents, sets, summaryOf } from "./data";
import { imageAt } from "./image";
import { shortName } from "./names";
import { heldEbay, type HeldEbay } from "./ebay-turn";
import { HOME_DEMAND, productFacts } from "./home-demand";
import { CLICK_WEIGHT, demandOf, rankItems } from "./home-rank";
import { orderSealed } from "./sealed-rank";

export interface AdTile {
  id: number;
  /** The set it belongs to, so a set's own page can lead with its own products. */
  setId?: number;
  slug: string;
  name: string;
  image: string | null;
  cents: number;
  currency: string;
  url: string;
  /** TCGplayer's market price (USD cents), the tile's "Market" line. */
  ref: number | null;
  /** A sealed product's type ("Case", "Booster Box"…), so the takeover can put cases first (lib/sealed-tier.ts). */
  type?: string | null;
  /** The same product on eBay, for eBay's turn in the side rails and the strip under the title (lib/ebay-turn.ts). */
  eb?: HeldEbay;
}

export interface CardAds {
  /** Per eBay market; the strip falls back to eBay US where a market is thin. */
  ebay: Partial<Record<Market, AdTile[]>>;
  tcgplayer: AdTile[];
  /** Products with a real ASIN on amazon.com (data/amazon/asins-US.json), only when the scope asks (the card page). No price: Amazon's licence. */
  amazon?: AdTile[];
}

export interface AdScope {
  setId?: number;
  kind?: "card" | "sealed";
  /** The product the page is about (its own listings are above already). */
  exclude?: number;
  limit?: number;
  /** Also pick the Amazon strip (card page only: never the quick view or the rails). */
  amazon?: boolean;
  /** Top a thin set up with the newest sets' cards, so a small set still gets a full strip. */
  fill?: boolean;
  /** Multi-game sites (SITE.lines): only this game's products; a set's top-up stays in its game. */
  line?: string;
  /** Only these sets (filled from `line` by cardAds). */
  setIds?: number[];
}

export interface AdRow {
  p: Product;
  ref: number | null;
  ebay: Offer[];
  tcgplayer: Offer | null;
  /** The product's amazon.com ASIN when the daily import found one. */
  asin?: string | null;
  /** Position among released sets, newest first (0–2 lead the site-wide strips). */
  setRank: number;
}

/** eBay item links keep only the item path; /go re-tags them (customid, campid). */
export function cleanEbayUrl(url: string): string {
  try {
    const u = new URL(url);
    const m = u.pathname.match(/^\/itm\/(?:[^/]+\/)?(\d+)/);
    return m ? `${u.origin}/itm/${m[1]}` : url;
  } catch {
    return url;
  }
}

const tile = (p: Product, o: Offer, ref: number | null, url = o.url): AdTile => ({
  id: p.id,
  setId: p.setId,
  slug: p.slug,
  name: shortName(p.name),
  image: imageAt(p.image, "200w"),
  cents: o.cents,
  currency: o.currency,
  url,
  ref,
  ...(p.kind === "sealed" ? { type: p.sealedType } : {}),
});

/** Pure selection (tests/card-ads.test.ts): newest sets first, then value. */
export function selectCardAds(rows: AdRow[], scope: AdScope = {}): CardAds {
  const limit = scope.limit ?? 10;
  const pool = rows
    .filter((r) => r.p.image && r.p.id !== scope.exclude && (!scope.kind || r.p.kind === scope.kind) && (scope.setId == null || r.p.setId === scope.setId) && (scope.setIds == null || scope.setIds.includes(r.p.setId)))
    .filter((r) => r.p.sealedType !== "Insert")
    .sort((a, b) => (scope.setId == null ? Number(a.setRank > 2) - Number(b.setRank > 2) : 0) || (b.ref ?? 0) - (a.ref ?? 0));
  const ebay: Partial<Record<Market, AdTile[]>> = {};
  for (const r of pool) {
    for (const o of r.ebay) {
      const list = (ebay[o.market] ??= []);
      if (list.length < limit) list.push(tile(r.p, o, r.ref, cleanEbayUrl(o.url)));
    }
  }
  const tcgplayer = pool
    .filter((r) => r.tcgplayer && (r.ref ?? 0) >= 100)
    .slice(0, limit)
    .map((r) => ({ ...tile(r.p, { ...r.tcgplayer!, cents: r.ref ?? r.tcgplayer!.cents }, r.ref), eb: heldEbay(r.ebay) }));
  const amazon = scope.amazon
    ? pool
        .filter((r) => r.asin && amazonItemUrl(r.asin, "US"))
        .slice(0, limit)
        .map((r) => ({ id: r.p.id, slug: r.p.slug, name: shortName(r.p.name), image: imageAt(r.p.image, "200w"), cents: 0, currency: "USD", url: amazonItemUrl(r.asin!, "US")!, ref: r.ref }))
    : undefined;
  return amazon ? { ebay, tcgplayer, amazon } : { ebay, tcgplayer };
}

/** Each list of `a`, filled to `limit` from `b` (no product twice). */
export function topUp(a: CardAds, b: CardAds, limit: number): CardAds {
  const fill = (x: AdTile[] = [], y: AdTile[] = []) => [...x, ...y.filter((t) => !x.some((s) => s.id === t.id))].slice(0, limit);
  const ebay: Partial<Record<Market, AdTile[]>> = {};
  for (const m of new Set([...Object.keys(a.ebay), ...Object.keys(b.ebay)]) as Set<Market>) ebay[m] = fill(a.ebay[m], b.ebay[m]);
  return a.amazon || b.amazon ? { ebay, tcgplayer: fill(a.tcgplayer, b.tcgplayer), amazon: fill(a.amazon, b.amazon) } : { ebay, tcgplayer: fill(a.tcgplayer, b.tcgplayer) };
}

let usAsins: Record<string, { asin: string | null }> | null = null;
function usAsin(id: number): string | null {
  if (!usAsins) {
    try {
      usAsins = JSON.parse(readFileSync(path.join(process.cwd(), "data", "amazon", "asins-US.json"), "utf8"));
    } catch {
      usAsins = {};
    }
  }
  return usAsins?.[String(id)]?.asin ?? null;
}

let rowsMemo: AdRow[] | null = null;
function rows(): AdRow[] {
  if (rowsMemo) return rowsMemo;
  const withProducts = new Set(products().map((p) => p.setId));
  const rank = new Map(sets().filter((s) => !s.upcoming && withProducts.has(s.id)).map((s, i) => [s.id, i]));
  rowsMemo = products().map((p) => {
    const s = summaryOf(p.id);
    return {
      p,
      ref: refCents(p.id),
      ebay: s.ebay.filter((o) => o.inStock),
      tcgplayer: s.best.find((o) => o.source === "tcgplayer" && o.inStock) ?? null,
      asin: usAsin(p.id),
      setRank: rank.get(p.setId) ?? 99,
    };
  });
  return rowsMemo;
}

const memo = new Map<string, CardAds>();
/** The strips' tiles for a page (memoised per scope for the server instance). */
export function cardAds(scope: AdScope = {}): CardAds {
  const key = JSON.stringify(scope);
  const hit = memo.get(key);
  if (hit) return hit;
  // A set's strip on a multi-game site tops up from its own game only.
  const line = scope.line ?? (scope.setId != null ? sets().find((s) => s.id === scope.setId)?.line : undefined);
  if (line && !scope.setIds) scope = { ...scope, line, setIds: sets().filter((s) => s.line === line).map((s) => s.id) };
  let ads = selectCardAds(rows(), scope);
  if (scope.fill && scope.setId != null) ads = topUp(ads, selectCardAds(rows(), { kind: scope.kind, exclude: scope.exclude, limit: scope.limit, setIds: scope.setIds, amazon: scope.amazon }), scope.limit ?? 10);
  memo.set(key, ads);
  return ads;
}

/** `own` (this product's listings) first, then `rest`; each TCGplayer tile at its lowest listing, the price its row in the table shows. Pure. */
export function quickTiles(own: CardAds, rest: CardAds, lowest: (id: number) => number | undefined, limit: number): CardAds {
  const all = topUp(own, rest, limit);
  return { ebay: all.ebay, tcgplayer: all.tcgplayer.map((t) => ({ ...t, cents: lowest(t.id) ?? t.cents })) };
}

/** The quick view's listings (owner, 2026-12-28): the product's own eBay and TCGplayer listings, then its set's, then the newest sets'. */
export function quickViewAds(p: Pick<Product, "id" | "setId" | "kind">, limit = 8): CardAds {
  const own = selectCardAds(rows().filter((r) => r.p.id === p.id), { limit });
  const rest = cardAds({ setId: p.setId, kind: p.kind, exclude: p.id, fill: true, limit });
  lowMemo ??= new Map(rows().flatMap((r) => (r.tcgplayer ? [[r.p.id, r.tcgplayer.cents] as const] : [])));
  return quickTiles(own, rest, (id) => lowMemo!.get(id), limit);
}
let lowMemo: Map<number, number> | null = null;

/**
 * The TCGplayer side rails (owner, 2026-12-08: "for the TCGplayer banner ads … all be sealed products instead of cards, and most
 * popular first at the top for both sides"): sealed products only (no inserts), each with TCGplayer's own in-stock row and market
 * price and a photo, ordered by lib/home-rank.ts (its page's views and buy clicks from data/demand.json, times what a click can earn)
 * with exploration off, so the order is plain popularity. Same tiles and links as the strips; memoised for the server instance.
 */
let railMemo: AdTile[] | null = null;
export function sealedRailAds(limit = 10): CardAds {
  // Strict popularity (owner, 2026-12-08: "most popular first"): page views + buy clicks × CLICK_WEIGHT, highest first; the value
  // order (price, stock, newness) only breaks ties and orders products nobody has viewed yet. A stable sort keeps it.
  const pop = (r: AdRow) => {
    const [views, clicks] = demandOf(productFacts(r.p), HOME_DEMAND);
    return views + clicks * CLICK_WEIGHT;
  };
  railMemo ??= orderSealed(
    rankItems(
      rows().filter((r) => r.p.kind === "sealed" && r.p.image && r.p.sealedType !== "Insert" && r.tcgplayer && (r.ref ?? 0) >= 100),
      (r) => productFacts(r.p),
      HOME_DEMAND,
      { explore: false },
    )
      .map((r) => ({ r, p: pop(r) }))
      .sort((a, b) => b.p - a.p),
    // Boxes and cases everywhere (owner, 2026-12-18; lib/sealed-rank.ts): the popular SET first, then its case, box, bundle; the
    // rest only to fill. Replaces strict popularity (2026-12-08) on the rails only; the takeover keeps its own order.
    (x) => ({ set: String(x.r.p.setId), type: `${x.r.p.sealedType ?? ""} ${x.r.p.name}`, pop: x.p, live: true }),
    { limit: 60, min: 60 },
  ).map(({ r }) => ({ ...tile(r.p, { ...r.tcgplayer!, cents: r.ref ?? r.tcgplayer!.cents }, r.ref), eb: heldEbay(r.ebay) }));
  return { ebay: {}, tcgplayer: railMemo.slice(0, limit) };
}

/** "See all" destinations: the game (or one set) on eBay and on TCGplayer.
 *  On a multi-game site, a set's own game ("set" given) or one game ("line"). */
export function adSearch(setName?: string | null, set?: Pick<SetInfo, "line"> | null): { ebayQuery: string; tcgplayerUrl: string } {
  const slug = tcgplayerSlugOf(set);
  return {
    ebayQuery: `${ebayQueryOf(set)} ${setName ?? "card"}`.trim(),
    tcgplayerUrl: setName
      ? `https://www.tcgplayer.com/search/${slug}/product?productLineName=${slug}&q=${encodeURIComponent(setName)}&view=grid`
      : `https://www.tcgplayer.com/search/${slug}/product?productLineName=${slug}&view=grid`,
  };
}
