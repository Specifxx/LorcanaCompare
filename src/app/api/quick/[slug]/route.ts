// The quick view's prices for one card or sealed product (components/QuickView.tsx):
// the offers the card page's table draws and the day's exchange rates. A sealed product's Amazon row carries the card
// page's own tagged link (owner, 2026-11-06: a visitor-opened view of this one product is the Associates policy's
// "pop-up windows in conjunction with your Site promoting Products closely associated with the materials on your
// Site"), but never Amazon's price: that stays on the card page (24-hour licence). A function response kept by Vercel's CDN for six hours,
// like the pages (DECISIONS.md "Vercel cost"); the data only changes with a release.
import { isPreorder } from "@/lib/preorders";
import { productOffers } from "@/lib/stock-words";
import { shippedOffers } from "@/lib/store-shipping";
import { caseBuyFor } from "@/lib/case-buy";
import { NextResponse } from "next/server";
import { historyOf, meta, priceOf, productBySlug, setById, storeLowsOf, historyThrough } from "@/lib/data";
import { windowPoints } from "@/lib/history-access";
import { freeLows, recordedByMarket } from "@/lib/history-chart";
import { imageAt } from "@/lib/image";
import { shortName } from "@/lib/names";
import { adSearch, quickViewAds } from "@/lib/card-ads";
import { ebayQueryOf } from "@/lib/lines";
import { amazonSearchUrls } from "@/lib/affiliate";
import { amazonCarries, amazonCells } from "@/lib/amazon-live";
import { fetchRowsFor } from "@/lib/fetchtcg";
import { SITE } from "@/site.config";

/** The card page's Amazon links (the item's own page where the ASIN is known, else the tagged search), without a price. */
function amazonLinks(id: number, name: string): Record<string, string> | null {
  const cells = amazonCells(id, amazonSearchUrls(`${SITE.game} ${name}`));
  return cells ? Object.fromEntries(Object.entries(cells).flatMap(([m, c]) => (c ? [[m, c.url]] : []))) : null;
}

export const dynamic = "force-dynamic";

export function GET(_req: Request, { params }: { params: { slug: string } }) {
  const p = productBySlug(params.slug);
  if (!p) return NextResponse.json({ error: "not found" }, { status: 404, headers: { "Cache-Control": "public, s-maxage=21600" } });
  const set = setById(p.setId);
  return NextResponse.json(
    {
      id: p.id,
      // Its set's sealed case, advertised above the rows (owner, 2026-12-31; components/CaseBuy.tsx).
      kase: caseBuyFor(p),
      // Store rows carry their measured shipping (lib/store-shipping.ts), as on the card page; before release every row is a pre-order (lib/stock-words.ts).
      ...shippedOffers(productOffers(priceOf(p.id).offers, !!set && isPreorder(set))),
      fx: meta()?.fx ?? { USD: 1 },
      // When the prices were last checked (Meta.updatedAt): the quick view's rows show "In stock as of …" from it (BUG-08).
      checkedAt: meta()?.updatedAt ?? null,
      // The price history chart above the rows: the card page's own series.
      // The free 7 days only: this answer is one copy for everybody (lib/history-access.ts). A member's browser asks /api/price-history.
      history: windowPoints(historyOf(p), historyThrough()),
      // The chart's local line (cheapest store price per market) and its right edge (2026-11-19).
      lows: freeLows(storeLowsOf(p), historyThrough()),
      recorded: recordedByMarket(storeLowsOf(p), historyThrough()),
      through: historyThrough(),
      // Fetch TCG's own AU listing, the rows the card page draws (owner, 2026-11-16: the quick view must list what the page lists).
      fetchTcg: p.kind === "card" ? fetchRowsFor({ name: p.name, number: p.number, setName: set?.name ?? null }) : null,
      amazon: p.kind === "sealed" && amazonCarries(p) ? amazonLinks(p.id, shortName(p.name)) : null,
      // As the tile sends them (ProductTile.tsx), for a quick view opened from a plain link.
      name: shortName(p.name),
      sub: [set?.name, p.number].filter(Boolean).join(" · "),
      img: p.image ? imageAt(p.image, "400w") : null,
      // The eBay and TCGplayer listings at the top of the quick view (owner, 2026-12-28): this product's own first, then its set's.
      ads: quickViewAds(p),
      // "Search eBay" looks for this product; TCGplayer's "See all" opens its set.
      adSearch: { ...adSearch(set?.name, set), ebayQuery: `${ebayQueryOf(set)} ${shortName(p.name)}`.trim() },
    },
    { headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" } },
  );
}
