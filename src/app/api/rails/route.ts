// The tiles of the in-page ad block (components/InlineAds.tsx) and the phone dock (PhoneDock.tsx): the site's ten leading products on eBay (per market) and TCGplayer, the same
// selection as the card ad pair (lib/card-ads.ts: newest sets first, then value) for eBay; TCGplayer's are sealed products, most
// popular first (owner, 2026-12-08: the side rails, `sealedRailAds`). Asked by the browser only once the block nears
// the screen, never in the server HTML. A function response held by Vercel's CDN for six hours, like the pages;
// the data only changes with a release.
import { NextResponse } from "next/server";
import { adSearch, cardAds, sealedRailAds } from "@/lib/card-ads";

export const dynamic = "force-dynamic";

/** Tiles per rail (owner, 2026-11-06: "scrollable … up to 10 products"). */
const RAIL_TILES = 10;

export function GET() {
  const ads = cardAds({ limit: RAIL_TILES });
  return NextResponse.json({ ads: { ...ads, tcgplayer: sealedRailAds(RAIL_TILES).tcgplayer }, adSearch: adSearch() }, { headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" } });
}
