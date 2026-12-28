// The products of the home page's ads (components/HomeAds.tsx) and of "Suggested for you" (components/SuggestedForYou.tsx); owner,
// 2026-12-28. All of it is what the site already holds: the side rails' sealed products with TCGplayer's US$ market price, the import's
// own eBay listings that are still in stock (lib/card-ads.ts), and, where the site sells kits, the most stocked ones. No eBay call here.
import { adSearch, cardAds, sealedRailAds, type AdTile } from "./card-ads";
import { sets } from "./data";
import type { HomeAdData, HomeTile } from "./home-ad-pick";
import { kitAdTiles, kits, kitsOn, popular } from "./kits";
import { ADS_ON } from "./traffic-gate";
import { SITE } from "@/site.config";

/** Tiles the page itself carries, so its boxes are full from the first paint; the panel asks the route for more. */
const ON_PAGE = 14;
const POOL = 24;

const withSet = (tiles: AdTile[]): HomeTile[] => {
  const slug = new Map(sets().map((s) => [s.id, s.slug]));
  return tiles.flatMap((t) => (t.image ? [{ id: t.id, set: slug.get(t.setId ?? 0) ?? null, slug: t.slug, name: t.name, image: t.image, cents: t.cents, currency: t.currency, url: t.url }] : []));
};

function build(limit: number): Omit<HomeAdData, "ebay"> {
  const s = adSearch();
  return {
    tcg: withSet(sealedRailAds(limit).tcgplayer),
    kits: SITE.kits && kitsOn() ? kitAdTiles(popular(kits()), limit) : [],
    kitWord: SITE.kits?.searchPrefix ?? "",
    tcgUrl: s.tcgplayerUrl,
    ebayQuery: adSearch("booster box").ebayQuery,
  };
}

/** For the home page: null while the traffic gate keeps the ads off, so nothing of them is in the page. */
export const homeAdsForPage = (): HomeAdData | null => (ADS_ON ? { ...build(ON_PAGE), ebay: {} } : null);

/** For /api/home-ads: the same with more products and every market's live eBay listings. */
export function homeAdsPool(): HomeAdData {
  const ebay = cardAds({ kind: "sealed", limit: POOL }).ebay;
  return { ...build(POOL), ebay: Object.fromEntries(Object.entries(ebay).map(([m, tiles]) => [m, withSet(tiles ?? [])])) };
}
