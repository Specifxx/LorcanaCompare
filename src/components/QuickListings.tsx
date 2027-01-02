"use client";
// The quick view's listings (owner, 2026-12-28: "they should be at the very, very top of the quick view"): eBay's live listings first on
// the right, TCGplayer's under the photo on the left. Real listings from the day's import (no eBay call of their own), each in the
// currency its seller charges (the product pages draw them too since 2026-12-30: `page`, its own click tag), through /go with rel sponsored and a small "Ad" label. 
// Each tile ends in a green "View deal" (owner, 2027-01-02). With no eBay listing held the block shows tagged searches, "Check on eBay", with
// no price and no API call ("WE SHOULD STILL HAVE SOME EBAY ADS … JUST NOT USING THE API"); an empty TCGplayer block is not drawn.
import { ebaySearchUrl, goHref } from "@/lib/affiliate";
import { DEAL_LABEL, checkButtonLabel } from "@/lib/buy-button";
import { tcgAdPrice } from "@/lib/ad-price";
import type { CardAds } from "@/lib/card-ads";
import { money } from "@/lib/format";
import { priceRows, totalCents } from "@/lib/price-rows";
import { quickEbayTiles, quickTcgTiles } from "@/lib/quick-listings";
import { useShipMode } from "@/lib/ship-mode";
import type { Market, Offer } from "@/lib/site-types";
import { SITE } from "@/site.config";
import { CaseTag } from "./CaseTag";
import { useMarket } from "./ClientPrefs";

const REL = "sponsored nofollow noopener";
const LABEL = "text-xs font-semibold text-muted";
const ALL = "-my-2 ml-auto inline-flex min-h-9 shrink-0 items-center whitespace-nowrap text-xs font-semibold text-muted underline-offset-2 hover:text-ink hover:underline";
const EBAY_SITES: readonly Market[] = ["US", "UK", "AU", "CA"];

/** A US$ price beside another market's prices says so. */
const priceOf = (cents: number, currency: string, market: Market) => (currency === "USD" ? tcgAdPrice(cents, market) : money(cents, currency));

export function QuickEbayListings({ ads, query, productId, page = false, className = "" }: { ads: CardAds | null | undefined; query: string; productId: number; page?: boolean; className?: string }) {
  const { market } = useMarket();
  const tiles = quickEbayTiles(ads, market);
  const tag = page ? "item-ebay" : "quickview-ebay";
  // This product first, then its set's others (their photos are TCGplayer's): searches, never a price.
  const searches = [{ key: "own", id: productId, name: query, query, image: null as string | null }, ...quickTcgTiles(ads).map((t) => ({ key: String(t.id), id: t.id, name: t.name, query: `${SITE.gameShort} ${t.name}`, image: t.image }))];
  const own = searches.findIndex((t, i) => i > 0 && t.id === productId);
  if (own > 0) searches[0] = { ...searches[own]!, query };
  if (own > 0) searches.splice(own, 1);
  const site = (EBAY_SITES.includes(market) ? market : "US") as "US" | "UK" | "AU" | "CA";
  return (
    <div data-ad="" data-qv-ebay="" role="group" aria-label="Ad: eBay" className={`min-w-0 ${className}`}>
      <div className={`mb-2 flex items-center gap-2 ${page ? "" : "lg:pr-11"}`}>
        <span className="text-base font-extrabold leading-none tracking-tight" aria-label="eBay">
          <span className="text-[#e53238]">e</span><span className="text-[#0064d2]">b</span><span className="text-[#f5af02]">a</span><span className="text-[#86b817]">y</span>
        </span>
        <span className={LABEL}>{tiles.length ? "Ad · live listings" : "Ad"}</span>
        <a href={goHref({ url: ebaySearchUrl(query, site), source: "ebay", market: site }, productId, tag)} rel={REL} target="_blank" className={ALL}>
          Search eBay →
        </a>
      </div>
      <ul role="list" className="no-scrollbar flex gap-2 overflow-x-auto overscroll-x-contain">
        {tiles.map(({ t, market: on }) => {
          const price = priceOf(t.cents, t.currency, market);
          return (
            <li key={`${on}-${t.id}`} className="w-[7.75rem] shrink-0 lg:w-[calc((100%-1.75rem)/4.15)]">
              <a href={goHref({ url: t.url, source: "ebay", market: on }, t.id, tag)} rel={REL} target="_blank" title={`${t.name} · ${price}`} className="flex h-full flex-col rounded-lg border border-line bg-surface p-2 transition-colors hover:border-[#0064d2]/60">
                <span className="relative block h-24 w-full overflow-hidden rounded bg-white lg:h-28">
                  <img src={t.image!} alt={t.name} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain p-1" />
                  <CaseTag name={t.name} />
                </span>
                <span className="mt-1.5 line-clamp-2 h-8 text-xs leading-4 text-muted">{t.name}</span>
                <span className="mt-0.5 whitespace-nowrap text-sm font-extrabold tabular-nums text-ink">{price}</span>
                <span className="mt-1.5 flex h-8 items-center justify-center whitespace-nowrap rounded-md bg-[#15803d] text-xs font-bold text-[#ffffff]">{DEAL_LABEL}</span>
              </a>
            </li>
          );
        })}
        {!tiles.length &&
          searches.map((t) => (
            <li key={`s-${t.key}`} data-ebay-search="" className="w-[7.75rem] shrink-0 lg:w-[calc((100%-1.75rem)/4.15)]">
              <a href={goHref({ url: ebaySearchUrl(t.query, site), source: "ebay", market: site }, t.id, tag)} rel={REL} target="_blank" title={`${t.name} on eBay`} className="flex h-full flex-col rounded-lg border border-line bg-surface p-2 transition-colors hover:border-[#0064d2]/60">
                {t.image && (
                  <span className="relative block h-24 w-full overflow-hidden rounded bg-white lg:h-28">
                    <img src={t.image} alt={t.name} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain p-1" />
                  </span>
                )}
                <span className="mt-1.5 line-clamp-2 min-h-8 text-xs leading-4 text-muted">{t.name}</span>
                <span className="mt-auto flex h-8 items-center justify-center whitespace-nowrap rounded-md bg-[#15803d] text-xs font-bold text-[#ffffff]">{checkButtonLabel("ebay")}</span>
              </a>
            </li>
          ))}
      </ul>
    </div>
  );
}

/** This product's own TCGplayer listing first, then its set's: rows under the photo on a computer, one sideways row on a phone. */
export function QuickTcgListings({ ads, searchUrl, page = false, className = "" }: { ads: CardAds | null | undefined; searchUrl?: string; page?: boolean; className?: string }) {
  const { market } = useMarket();
  const tiles = quickTcgTiles(ads);
  const tag = page ? "item-tcgplayer" : "quickview-tcgplayer";
  if (!tiles.length) return null;
  return (
    <div data-ad="" data-qv-tcg="" role="group" aria-label="Ad: TCGplayer" className={`min-w-0 ${className}`}>
      <div className="mb-2 flex items-center gap-2">
        <span className="text-sm font-black leading-none tracking-tight text-ink">
          TCG<span className="text-[#1f6fe5]">player</span>
        </span>
        <span className={LABEL}>Ad · live listings</span>
        {searchUrl && (
          <a href={goHref({ url: searchUrl, source: "tcgplayer", market: "US" }, undefined, tag)} rel={REL} target="_blank" className={ALL}>
            See all →
          </a>
        )}
      </div>
      <ul role="list" className="no-scrollbar flex gap-2 overflow-x-auto overscroll-x-contain lg:flex-col lg:overflow-visible">
        {tiles.map((t) => {
          const price = tcgAdPrice(t.cents, market);
          return (
            <li key={t.id} className="w-56 shrink-0 lg:w-full">
              <a href={goHref({ url: t.url, source: "tcgplayer", market: "US" }, t.id, tag)} rel={REL} target="_blank" title={`${t.name} · ${price}`} className="flex h-full items-center gap-2.5 rounded-lg border border-line bg-surface p-1.5 pr-2.5 transition-colors hover:border-[#1f6fe5]/60">
                <span className="relative block h-12 w-12 shrink-0 overflow-hidden rounded bg-white">
                  <img src={t.image!} alt={t.name} loading="lazy" decoding="async" className="h-full w-full object-contain p-0.5" />
                  <CaseTag name={t.name} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-xs leading-4 text-muted">{t.name}</span>
                  <span className="block whitespace-nowrap text-sm font-extrabold tabular-nums text-ink">{price}</span>
                </span>
                <span className="shrink-0 whitespace-nowrap rounded-md bg-[#15803d] px-2.5 py-1.5 text-xs font-bold text-[#ffffff]" aria-hidden="true">
                  {DEAL_LABEL}
                </span>
                <span className="sr-only">, on TCGplayer</span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** "Cheapest price $X Store" beside the name: the row the table below crowns (lib/price-rows.ts `cheapest`: this market's own offers only). */
export function QuickCheapest({ offers }: { offers: Offer[] }) {
  const { market } = useMarket();
  const mode = useShipMode();
  const { cheapest } = priceRows(offers, market, mode);
  if (!cheapest) return null;
  const delivered = mode === "total" && cheapest.shippingCents != null && (cheapest.shippingMaxCents ?? cheapest.shippingCents) > 0;
  return (
    <p className="mt-1 flex flex-wrap items-baseline gap-x-1.5" data-qv-cheapest="">
      <span className="text-xs text-muted">From</span>
      <b className="text-lg font-extrabold leading-6 tabular-nums text-ink">{money(mode === "price" ? cheapest.cents : totalCents(cheapest), cheapest.currency)}</b>
      {delivered && <span className="text-xs text-muted">with shipping</span>}
    </p>
  );
}
