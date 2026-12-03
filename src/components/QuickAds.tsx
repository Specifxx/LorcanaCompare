"use client";
// The quick view's ad pair (owner, 2026-11-18: "ads can show in the quick view"): a slim box of real eBay Buy It Now
// listings (the visitor's market, else eBay US) and TCGplayer market prices from the product's own set, above the
// quick view's price rows, at the point of decision (2026-12-02). The quick view opens only when a visitor clicks a product, so this is shown after they
// engage and is never in a page's crawled HTML. Labelled "Ad", every link rel sponsored through /go under
// `quickview-mini-ebay` / `quickview-mini-tcg` (and `-all`). Never Amazon, never a price row, never "the cheapest".
import { SITE } from "@/site.config";
import type { AdTile } from "@/lib/card-ads";
import { ebayTilesFor, searchMarketOf, type AdPayload } from "@/lib/ad-pick";
import { ebaySearchUrl, goHref } from "@/lib/affiliate";
import { money } from "@/lib/format";
import { useMarket } from "./ClientPrefs";

/** A row shows from this many tiles; fewer, and that retailer's row is left out. */
const MIN_TILES = 3;
const LIMIT = 8;

// Each card is 136px wide (148px from sm) since 2026-12-03 (owner: "the quick view ad pairs should be bigger and better, right now
// each card is small"): a 112px photo, the product's name on two lines and its price in large type beside an arrow in the
// retailer's colour; the whole card is the link. The brand and "See all" sit on a line above, so the cards get the whole width.
// Every height is fixed (CLS 0).
function Row({ brand, accent, all, tiles, tileHref, sub }: { brand: string; accent: string; all: string; tiles: AdTile[]; tileHref: (t: AdTile) => string; sub: string }) {
  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex items-center justify-between gap-2 px-0.5">
        <span className="flex items-baseline gap-2">
          <span className="text-base font-black leading-none tracking-tight" style={{ color: accent }}>{brand}</span>
          <span className="text-xs font-semibold text-muted">{sub}</span>
        </span>
        <a href={all} rel="sponsored nofollow noopener" target="_blank" className="text-sm font-bold underline-offset-2 hover:underline" style={{ color: accent }} aria-label={`See all on ${brand}`}>
          See all →
        </a>
      </div>
      <div className="flex min-w-0 snap-x gap-2.5 overflow-x-auto overscroll-x-contain pb-1.5">
        {tiles.map((t) => (
          <a
            key={t.id}
            href={tileHref(t)}
            rel="sponsored nofollow noopener"
            target="_blank"
            title={`${t.name} · ${money(t.cents, t.currency)} · ${brand} ${sub}`}
            aria-label={`${t.name}, ${money(t.cents, t.currency)}, ${brand} ${sub}`}
            className="group flex h-[204px] w-[136px] shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-ink-700 transition hover:border-[var(--ad-accent)] sm:w-[148px]"
            style={{ ["--ad-accent" as string]: accent }}
          >
            <span className="relative block h-[112px] shrink-0 overflow-hidden bg-white">
              {t.image && <img src={t.image} alt={t.name} loading="lazy" decoding="async" className="h-full w-full object-contain p-1.5" />}
            </span>
            <span className="mt-1.5 line-clamp-2 h-8 shrink-0 px-2 text-xs font-medium leading-4 text-muted group-hover:text-fg">{t.name}</span>
            <span className="mt-auto flex items-center justify-between gap-1 px-2 pb-2">
              <span className="truncate text-[15px] font-black tabular-nums leading-6">{money(t.cents, t.currency)}</span>
              <span aria-hidden="true" className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs font-bold text-white" style={{ background: accent }}>
                →
              </span>
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}

export function QuickAds({ ads, adSearch }: AdPayload) {
  const { market } = useMarket();
  const eb = ebayTilesFor(ads, market);
  const ebay = eb.tiles.slice(0, LIMIT);
  const tcg = ads.tcgplayer.slice(0, LIMIT);
  const showEbay = ebay.length >= MIN_TILES;
  const showTcg = tcg.length >= MIN_TILES;
  if (!showEbay && !showTcg) return null;
  const sm = searchMarketOf(market);
  return (
    <aside data-ad aria-label="Sponsored listings on eBay and TCGplayer" className="grid gap-3 rounded-xl border border-ink-700/60 p-3">
      {showEbay && (
        <Row
          brand="eBay"
          accent="#0064d2"
          all={goHref({ url: ebaySearchUrl(adSearch.ebayQuery, sm), source: "ebay", market: sm }, undefined, "quickview-mini-ebay-all")}
          tiles={ebay}
          tileHref={(t) => goHref({ url: t.url, source: "ebay", market: eb.market }, t.id, "quickview-mini-ebay")}
          sub="Buy It Now"
        />
      )}
      {showTcg && (
        <Row
          brand="TCGplayer"
          accent="#1f6fe5"
          all={goHref({ url: adSearch.tcgplayerUrl, source: "tcgplayer", market: "US" }, undefined, "quickview-mini-tcg-all")}
          tiles={tcg}
          tileHref={(t) => goHref({ url: t.url, source: "tcgplayer", market: "US" }, t.id, "quickview-mini-tcg")}
          sub="Market price"
        />
      )}
      <p className="flex items-center gap-2 text-[11px] leading-tight text-muted">
        <span className="rounded border border-ink-700 px-1 font-bold">Ad</span>
        <span>
          {SITE.name} may earn a commission from eBay and TCGplayer purchases, at no cost to you.
          {showEbay && eb.market !== market ? " eBay tiles from eBay US." : ""}
          {showTcg && market !== "US" ? " TCGplayer prices in US$." : ""}
        </span>
      </p>
    </aside>
  );
}
