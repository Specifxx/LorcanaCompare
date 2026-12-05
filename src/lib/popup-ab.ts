"use client";
// THE POP-UP ADVERTISER TEST (owner, 2026-12-03: "change the pop up ad from TCGplayer to eBay listings across all sites and see if
// that gives us more revenue"; an explicit one-off override of the standing "no eBay in pop-ups" rule, for this test only).
//
// A clean 50/50 by visitor, sticky in localStorage `pop-arm` (lib/popup-arm.ts), for the corner card (components/TcgSalePopup.tsx):
//   "tcg"  today's card: TCGplayer's offer and gift ideas.
//   "ebay" the same slot and rules (once a visit, never while typing, the visit's one prompt), but live eBay listings from the site's
//          own day-old import (the /api/rails answer the inline block reads: no new eBay call).
//          Labelled Ad, rel sponsored, through /go with from=ebay_popup (so the EPN custom id and the buy_click `page` say so; the
//          document listener in BuyClickTracker sends the buy_click). Never Amazon.
// A market with fewer than two listings shows the TCGplayer card and is recorded "ebay_empty".
// Events: `popup_shown {arm, site, market}`, `popup_click {arm, site, kind}` (3 properties each). Earnings per arm: EPN custom id
// containing `ebay_popup` is the eBay arm; Impact `bf_popup` / `gift_popup` the TCGplayer arm. Window 3-10 Dec in code (POPUP_TEST).
import { track } from "@vercel/analytics";
import { useMarket } from "@/components/ClientPrefs";
import { goHref } from "@/lib/affiliate";
import { ebayTilesFor, type AdPayload } from "@/lib/ad-pick";
import { money } from "@/lib/format";
import { type PopupTile } from "@/lib/popup-arm";
import { SITE } from "@/site.config";

/** This site's name in the pop-up test events (SITE.popupSite; the site key when none is set). */
const POPUP_SITE = SITE.popupSite ?? SITE.key;

export { MIN_TILES, POPUP_ARM_KEY, POPUP_TEST, popupArm, popupTestOn, type PopupArm, type PopupTile } from "@/lib/popup-arm";

export function usePopupMarket(): string {
  return useMarket().market;
}

/** The site's live eBay listings for a market, from /api/rails (CDN-cached six hours, the inline block's own answer). */
export async function loadPopupEbay(market: string): Promise<PopupTile[]> {
  try {
    const r = await fetch("/api/rails");
    if (!r.ok) return [];
    const d = (await r.json()) as AdPayload;
    const { tiles, market: ebayMarket } = ebayTilesFor(d.ads, market as Parameters<typeof ebayTilesFor>[1]);
    return tiles
      .filter((t) => t.image)
      .slice(0, 4)
      .map((t) => ({
        key: String(t.id),
        href: goHref({ url: t.url, source: "ebay", market: ebayMarket }, t.id, "ebay_popup"),
        image: t.image as string,
        name: t.name,
        price: money(t.cents, t.currency),
        cents: t.cents,
      }));
  } catch {
    return [];
  }
}

function send(name: string, props: Record<string, string>): void {
  try {
    track(name, props);
  } catch {
    /* analytics never gets in the way */
  }
}

export function popupShown(arm: string, market: string): void {
  send("popup_shown", { arm, site: POPUP_SITE, market });
}

/** A click anywhere in the card, either arm. The buy_click itself comes from BuyClickTracker (every link goes through /go). */
export function popupClick(arm: string, a: HTMLAnchorElement | null, _market: string): void {
  const href = a?.getAttribute("href") ?? "";
  const kind = /[?&]s=ebay\b/.test(href) ? "ebay" : /[?&]s=tcgplayer\b/.test(href) ? "tcgplayer" : href.startsWith("/go?") ? "store" : "other";
  send("popup_click", { arm, site: POPUP_SITE, kind });
}
