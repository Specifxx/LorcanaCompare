// The products of the home page's ads and of "Suggested for you" (lib/home-ad-tiles.ts), for every market. Asked by the browser only while
// the traffic gate lets those ads show; one answer held by Vercel's CDN for six hours, like the pages. No eBay call: the import's listings.
import { NextResponse } from "next/server";
import { homeAdsPool } from "@/lib/home-ad-tiles";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(homeAdsPool(), { headers: { "X-Robots-Tag": "noindex", "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" } });
}
