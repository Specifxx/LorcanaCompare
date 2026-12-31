"use client";
import { useEffect, useState } from "react";
import { useMarket } from "./ClientPrefs";
import { BrowseAdsView, HeroAdView, type AdLink, type AdTile } from "./HomeAdsKit";
import { SITE } from "@/site.config";
import { tcgAdPrice } from "@/lib/ad-price";
import { ebaySearchUrl, goHref } from "@/lib/affiliate";
import { CORE_QUIET } from "@/lib/core-quiet";
import { money } from "@/lib/format";
import { caseTiles, ebayMarketOf, heroPair, liveListings, LIVE_MIN, takeTurns, type HomeAdData, type HomeTile } from "@/lib/home-ad-pick";
import { loadHomeAds } from "@/lib/home-ads-load";
import { BROWSE_MAX } from "@/lib/home-ads";
import type { KitAdTile } from "@/lib/kits";
import type { Market } from "@/lib/site-types";
import { ADS_ON } from "@/lib/traffic-gate";

// This site's half of the home ads (HomeAdsKit.tsx draws them; owner, 2026-12-28: "the ad positions to the very, very top"). TCGplayer's
// products come with the page; eBay's are the listings the daily import already holds, and until they arrive (or with too few) the same
// products as plain eBay searches with no price. A kit is always a search. TCGplayer prices stay in US$. Never Amazon, never a store row,
// a best price or a deal. Off while the traffic gate keeps this site's ads off (lib/traffic-gate.ts). Links go through /go: from=
// home-browse-tcg, home-browse-ebay, home-browse-kit, home-hero-tcg, home-hero-ebay.

const cash = (t: HomeTile, market: Market) => (t.currency === "USD" ? tcgAdPrice(t.cents, market) : money(t.cents, t.currency));

const tcgTile = (t: HomeTile, market: Market, from: string): AdTile => ({ key: `t${t.id}`, href: goHref({ url: t.url, source: "tcgplayer", market: "US" }, t.id, from), img: t.image, name: t.name, price: cash(t, market) });
const liveTile = (t: HomeTile, on: string, market: Market, from: string): AdTile => ({ key: `e${t.id}`, href: goHref({ url: t.url, source: "ebay", market: on }, t.id, from), img: t.image, name: t.name, price: cash(t, market) });
const searchTile = (t: HomeTile, market: Market, from: string): AdTile => {
  const on = ebayMarketOf(market);
  return { key: `s${t.id}`, href: goHref({ url: ebaySearchUrl(`${SITE.gameShort} ${t.name}`, on), source: "ebay", market: on }, t.id, from), img: t.image, name: t.name, price: null };
};
const kitTile = (k: KitAdTile, word: string, market: Market): AdTile => {
  const on = ebayMarketOf(market);
  return { key: `k${k.jan}`, href: goHref({ url: ebaySearchUrl(`${word} ${k.name}`.trim(), on), source: "ebay", market: on }, undefined, "home-browse-kit"), img: k.image, name: k.name, price: null };
};

const A: AdLink = ({ href, className, label, children }) => (
  <a href={href} target="_blank" rel="sponsored nofollow noopener" className={className} aria-label={label}>
    {children}
  </a>
);

/** The live listings, once the browser has them; `ready` false until the answer (or its failure) is in. */
function useLive(on: boolean) {
  const [got, setGot] = useState<{ d: HomeAdData | null } | null>(null);
  useEffect(() => {
    if (!on) return;
    let here = true;
    void loadHomeAds().then((d) => here && setGot({ d }));
    return () => {
      here = false;
    };
  }, [on]);
  return { ready: !!got, d: got?.d ?? null };
}

/** Right under the hero. */
export function BrowseAds({ data }: { data: HomeAdData | null }) {
  const { market } = useMarket();
  const on = ADS_ON && !CORE_QUIET && !!data;
  const { d } = useLive(on);
  if (!on || !data) return null;
  const game = SITE.gameShort;
  const live = liveListings(d, market);
  const hero = heroPair(data.tcg, live.tiles);
  // The hero has the first one already.
  const rest = caseTiles(live.tiles.filter((t) => t.id !== hero.ebay?.id));
  const isLive = rest.length >= LIVE_MIN;
  const boxes = isLive ? rest.map((t) => liveTile(t, live.market, market, "home-browse-ebay")) : caseTiles(data.tcg.filter((t) => t.id !== hero.ebay?.id)).map((t) => searchTile(t, market, "home-browse-ebay"));
  const kits = data.kits.map((k) => kitTile(k, data.kitWord, market));
  const all = ebayMarketOf(market);
  return (
    <BrowseAdsView
      A={A}
      tcg={{
        title: `Browse ${game} on TCGplayer`,
        sub: market === "US" ? "Market prices today" : "Prices in US$",
        cta: "Shop TCGplayer",
        href: goHref({ url: data.tcgUrl, source: "tcgplayer", market: "US" }, undefined, "home-browse-tcg"),
        tiles: caseTiles(data.tcg.filter((t) => t.id !== hero.tcg?.id)).slice(0, BROWSE_MAX).map((t) => tcgTile(t, market, "home-browse-tcg")),
      }}
      ebay={{
        title: isLive ? `Live ${game} listings on eBay` : `${game} on eBay`,
        sub: kits.length ? `Boxes, packs and ${SITE.kits?.label ?? "kits"}` : isLive ? "Buy It Now prices" : "Sealed boxes, packs and more",
        cta: "Shop eBay",
        href: goHref({ url: ebaySearchUrl(data.ebayQuery, all), source: "ebay", market: all }, undefined, "home-browse-ebay"),
        tiles: kits.length ? takeTurns(boxes, kits) : boxes,
      }}
    />
  );
}

/** Inside the hero: a lit case each side on a wide window, one slim strip on a phone. */
export function HeroAd({ data }: { data: HomeAdData | null }) {
  const { market } = useMarket();
  const on = ADS_ON && !CORE_QUIET && !!data;
  const { ready, d } = useLive(on);
  if (!on || !data) return null;
  const live = liveListings(d, market);
  const pair = heroPair(data.tcg, live.tiles);
  return (
    <HeroAdView
      A={A}
      tcg={pair.tcg && tcgTile(pair.tcg, market, "home-hero-tcg")}
      ebay={!ready || !pair.ebay ? null : pair.ebayLive ? liveTile(pair.ebay, live.market, market, "home-hero-ebay") : searchTile(pair.ebay, market, "home-hero-ebay")}
    />
  );
}
