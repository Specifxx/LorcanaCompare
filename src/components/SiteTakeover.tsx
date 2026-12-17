"use client";
// The takeover pop-up on the card engine's sites (owner, 2026-12-16: "apply the optimal recommendation to all our other sites too",
// "All sites should have popups"; these sites have TCGplayer and eBay). The rules are lib/takeover-kit.ts, shared with the other
// sites. Each browser gets TCGplayer or eBay, 50/50, kept. Game-agnostic: names come from SITE.
//   • TCGplayer arm: the side rails' sealed products (/api/rails, most popular first), US$ shown ≈ in the visitor's currency; through
//     /go (from=takeover-tcg).
//   • eBay arm: the import's own eBay listings for the visitor's market (the same /api/rails answer, no new eBay call), else a
//     tagged eBay search for each sealed product; through /go (from=takeover-ebay).
import { useMarket } from "./ClientPrefs";
import { NoPopupsForPremium } from "./premium/NoPopupsForPremium";
import { TakeoverKit, type KitConfig, type KitTile } from "./TakeoverKit";
import { trackPremium } from "@/lib/premium-member";
import { loadRails } from "./GutterAds";
import { CORE_QUIET } from "@/lib/core-quiet";
import { ebaySearchUrl, goHref } from "@/lib/affiliate";
import { tcgAdPrice } from "@/lib/ad-price";
import { money } from "@/lib/format";
import type { AdPayload } from "@/lib/ad-pick";
import type { Market } from "@/lib/site-types";
import type { KitStore } from "@/lib/takeover-kit";
import { SITE } from "@/site.config";

export const SITE_TAKEOVER_ON = true;

type EbayMarket = "US" | "UK" | "AU" | "CA";
const ebayMarketOf = (m: Market): EbayMarket => (m === "UK" || m === "AU" || m === "CA" ? m : "US");

export function engineTakeoverTiles(d: AdPayload | null, store: KitStore, market: Market, fx: Record<string, number> | undefined): KitTile[] {
  if (!d) return [];
  const sealed = d.ads.tcgplayer.filter((t) => t.image && t.url);
  if (store === "tcgplayer") {
    return sealed.map((t) => ({ key: String(t.id), href: goHref({ url: t.url, source: "tcgplayer", market: "US" }, t.id, "takeover-tcg"), image: t.image, name: t.name, price: tcgAdPrice(t.cents, market, fx) }));
  }
  const em = ebayMarketOf(market);
  const live = em === market ? (d.ads.ebay[em] ?? []).filter((t) => t.image && t.url) : [];
  if (live.length >= 4) {
    return live.map((t) => ({ key: String(t.id), href: goHref({ url: t.url, source: "ebay", market: em }, t.id, "takeover-ebay"), image: t.image, name: t.name, price: money(t.cents, t.currency) }));
  }
  return sealed.map((t) => ({ key: String(t.id), href: goHref({ url: ebaySearchUrl(t.name, em), source: "ebay", market: em }, t.id, "takeover-ebay"), image: t.image, name: t.name, price: null }));
}

function EngineTakeover() {
  const { market, fx } = useMarket();
  const em = ebayMarketOf(market);
  const cfg: KitConfig = {
    on: SITE_TAKEOVER_ON,
    quiet: CORE_QUIET,
    stores: ["tcgplayer", "ebay"],
    holdout: 0,
    siteName: SITE.name,
    what: `sealed ${SITE.game}`,
    converted: market !== "US",
    allHref: (s) =>
      s === "ebay"
        ? goHref({ url: ebaySearchUrl(`${SITE.game} booster box`, em), source: "ebay", market: em }, undefined, "takeover-ebay")
        : goHref({ url: `${(loadedSearch ?? "https://www.tcgplayer.com/search/all/product?view=grid")}`, source: "tcgplayer", market: "US" }, undefined, "takeover-tcg"),
    // One RiftCompare Premium covers every site of the network (owner, 2026-12-17; lib/popup-upsell.ts).
    premium: { href: "/premium", onClick: () => trackPremium("premium_cta", { surface: "popup-upsell" }) },
  };
  return (
    <TakeoverKit
      cfg={cfg}
      load={(s) =>
        loadRails().then((d) => {
          loadedSearch = d?.adSearch?.tcgplayerUrl ?? loadedSearch;
          return engineTakeoverTiles(d, s, market, fx);
        })
      }
    />
  );
}
let loadedSearch: string | null = null;

/** Never for Premium members (owner, 2026-12-13). */
export function SiteTakeover() {
  return (
    <NoPopupsForPremium>
      <EngineTakeover />
    </NoPopupsForPremium>
  );
}
