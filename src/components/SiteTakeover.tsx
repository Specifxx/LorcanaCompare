"use client";
import { POPUPS_ON } from "@/lib/traffic-gate";
// The takeover pop-up on the card engine's sites (owner, 2026-12-16: "apply the optimal recommendation to all our other sites too",
// "All sites should have popups"; these sites have TCGplayer and eBay). The rules are lib/takeover-kit.ts, shared with the other
// sites. Each browser gets TCGplayer or eBay, 50/50, kept. Game-agnostic: names come from SITE.
//   • TCGplayer arm: the side rails' sealed products (/api/rails, most popular first), US$ shown ≈ in the visitor's currency; through
//     /go (from=takeover-tcg).
//   • eBay arm: the same sealed products (owner, 2026-12-18: boxes and cases, never cards), each with the import's own eBay listing
//     for the visitor's market where it has one (the same /api/rails answer, no new eBay call), else a tagged eBay search for it;
//     through /go (from=takeover-ebay). Cases first, then boxes, then collections (lib/sealed-tier.ts).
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
import { casesFirst } from "@/lib/sealed-tier";
import { SITE } from "@/site.config";

// Off since 19 Dec 2026 (owner: "Tone it down"; the pop-up retention read found weak tile clicks here). Kit k3.
export const SITE_TAKEOVER_ON = (false) && POPUPS_ON; // traffic gate (owner, 19 Dec 2026)

type EbayMarket = "US" | "UK" | "AU" | "CA";
const ebayMarketOf = (m: Market): EbayMarket => (m === "UK" || m === "AU" || m === "CA" ? m : "US");

/** Boxes, cases and collections only, cases first: never a single card (owner, 2026-12-18; lib/sealed-tier.ts). */
export function engineTakeoverTiles(d: AdPayload | null, store: KitStore, market: Market, fx: Record<string, number> | undefined): KitTile[] {
  if (!d) return [];
  const sealed = casesFirst(d.ads.tcgplayer.filter((t) => t.image && t.url));
  if (store === "tcgplayer") {
    return sealed.map((t) => ({ key: String(t.id), href: goHref({ url: t.url, source: "tcgplayer", market: "US" }, t.id, "takeover-tcg"), image: t.image, name: t.name, price: tcgAdPrice(t.cents, market, fx) }));
  }
  // eBay: the import's own live listing of that sealed product where it has one, else a tagged search for it.
  const em = ebayMarketOf(market);
  const live = new Map((em === market ? d.ads.ebay[em] ?? [] : []).filter((t) => t.url).map((t) => [t.id, t]));
  return sealed.map((t) => {
    const l = live.get(t.id);
    return l
      ? { key: String(t.id), href: goHref({ url: l.url, source: "ebay", market: em }, t.id, "takeover-ebay"), image: t.image, name: t.name, price: money(l.cents, l.currency) }
      : { key: String(t.id), href: goHref({ url: ebaySearchUrl(t.name, em), source: "ebay", market: em }, t.id, "takeover-ebay"), image: t.image, name: t.name, price: null };
  });
}

function EngineTakeover() {
  const { market, fx } = useMarket();
  const em = ebayMarketOf(market);
  const cfg: KitConfig = {
    on: SITE_TAKEOVER_ON,
    quiet: CORE_QUIET,
    // TCGplayer only from 19 Dec 2026 (owner, 18 Dec: "the pop-up ads should be more focused around TCG player"). Takeover tags
    // 12-18 Dec across the network: TCGplayer tiles A$191.56 (14 orders) against eBay tiles A$29.98 (4); clicks per browser shown
    // 16-18 Dec: Rift 3.5% against 1.4%, OP 3.2% against 2.6%. The 10% holdout stays; a browser that kept "ebay" is dealt again.
    stores: ["tcgplayer"],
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
