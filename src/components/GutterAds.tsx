"use client";
import { ADS_ON } from "@/lib/traffic-gate";
// The side rails (owner, 2026-12-06: "two TCGplayer tiles on the left and two on the right of the page, in the empty side space, blending
// into the background, with the Ad label in extremely small fine print"). eBay on the left and TCGplayer on the right of
// a wide window (owner, 2026-12-30: "get more eBay ads more attention"), from the same CDN-held picks the banner and the dock read (one request a page view, shared).
//
//   • Only where it fits: from GUTTER_MIN px wide, in the empty space either side of the page (globals.css `.gutter-ads`), never over
//     the page, the side menu or the footer. Absolutely placed inside <main>, so nothing moves when it mounts (CLS 0).
//   • Browser only: nothing in the server HTML (no SEO change). No card, no border, no background, no pop-up: the tiles take the page's
//     own text colour. Labelled "Ad" in tiny print, rel sponsored, tagged gutter-ebay and gutter-tcg. Never Amazon.
//   • Static: nothing animates, opens or covers anything.
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { goHref } from "@/lib/affiliate";
import type { AdPayload } from "@/lib/ad-pick";
import { tcgAdPrice, TCG_USD_NOTE } from "@/lib/ad-price";
import { dealPairs } from "@/lib/ebay-turn";
import { useRailTop } from "@/lib/use-rail-top";
import { CaseTag } from "./CaseTag";
import { ebayTurnLink } from "./ebay-turn-link";
import { useMarket } from "./ClientPrefs";

/** The narrowest window the rails are mounted at (owner, 2026-12-06). Below about 1680px the empty space beside the page is under
 *  144px a side of the 1392px content, and globals.css hides the rails there. */
export const GUTTER_MIN = 1440;
/** The narrowest window the rails are actually DRAWN at: globals.css hides `.gutter-ads` up to GUTTER_SHOWN - 1 px (the space beside the
 *  page is too thin). The phone TCGplayer strip (InlineAds.tsx) shows below this width, so no window is left without a TCGplayer ad:
 *  from 1440 to 1679px neither showed (2026-12-09). tests/phone-tcg-ads.test.ts pins it to the stylesheet. */
export const GUTTER_SHOWN = 1680;
/** Tiles per side. */
export const PER_SIDE = 5;


/**
 * Most popular first at the top of BOTH rails (owner, 2026-12-08): the tiles come ranked (lib/card-ads.ts `sealedRailAds`, through
 * /api/rails) and are dealt alternately, the best top left, the second top right, the third second left, and so on, up to PER_SIDE
 * each. The banners are off, so no tile is held back for them. Pure, for the tests.
 */
export function splitSides<T>(tiles: T[]): { left: T[]; right: T[] } {
  const left: T[] = [];
  const right: T[] = [];
  tiles.forEach((t, i) => {
    const side = i % 2 === 0 ? left : right;
    if (side.length < PER_SIDE) side.push(t);
  });
  return { left, right };
}

// One /api/rails request a page view, shared by the rails and the phone TCGplayer strip (InlineAds.tsx).
let railsInflight: Promise<AdPayload | null> | null = null;
export function loadRails(): Promise<AdPayload | null> {
  if (!railsInflight) {
    railsInflight = fetch("/api/rails")
      .then((r) => (r.ok ? (r.json() as Promise<AdPayload>) : null))
      .catch(() => null);
  }
  return railsInflight;
}

/** ON since 2026-12-06 (owner: side rails on the empty wide-screen sides of every TCG compare site). */
// OFF 21 to 30 Dec 2026 ("too much of us, repels people"); ON again (owner, 2026-12-30: "Why are the TCGPlayer ads listings at the bottom of every
// page. They should be higher up or on the sides"; "for pages like the homepage … put it on the sides").
export const GUTTER_ADS_ON = (false) && ADS_ON; // off (owner, 1 Jan 2027: 4 clicks of ~720 on five sites); traffic gate (owner, 19 Dec 2026)

export function GutterAds() {
  if (!GUTTER_ADS_ON) return null;
  return <GutterAdsOn />;
}

type RailTile = { id: number; href: string; image: string; name: string; price: string | null };

function Rail({ side, shop, tiles, note, top }: { side: "left" | "right"; shop: "eBay" | "TCGplayer"; tiles: RailTile[]; note?: string; top: number }) {
  return (
    <div className={`gutter-ads gutter-ads-${side}`} data-ad style={top ? { top } : undefined}>
      <p className="gutter-ad-label" title={note}>Ad · {shop}</p>
      <ul role="list" className="gutter-list">
        {tiles.map((t) => (
          <li key={t.id}>
            <a href={t.href} rel="sponsored nofollow noopener" target="_blank" className="group block" aria-label={`${t.name}${t.price ? `, ${t.price}` : ""}, on ${shop} (sponsored)`}>
              <span className="relative block aspect-[3/4] w-full overflow-hidden rounded-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.image} alt={t.name} width={160} height={213} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain opacity-90 transition-opacity group-hover:opacity-100" />
                <CaseTag name={t.name} />
              </span>
              <span className="mt-1 line-clamp-1 block text-[11px] leading-4 opacity-70">{t.name}</span>
              {t.price && <span className="block text-xs font-semibold tabular-nums opacity-80">{t.price}</span>}
              {shop === "eBay" && <span className="mt-1 block rounded bg-[#0064d2] py-0.5 text-center text-[10px] font-bold leading-4 text-white">View on eBay</span>}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function GutterAdsOn() {
  const { market } = useMarket();
  const [wide, setWide] = useState(false);
  const [data, setData] = useState<AdPayload | null>(null);
  useEffect(() => {
    if (document.documentElement.matches(".capacitor-native")) return;
    const mq = window.matchMedia(`(min-width: ${GUTTER_MIN}px)`);
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (!wide) return;
    let live = true;
    loadRails().then((j) => live && setData(j));
    return () => {
      live = false;
    };
  }, [wide]);
  const top = useRailTop(wide, usePathname() || "/");
  if (!wide || !data || top === null) return null;
  // The products are dealt between the two, so none shows twice: eBay takes the left rail, TCGplayer the right.
  const now = Date.now();
  const { left, right } = splitSides(dealPairs(data.ads.tcgplayer.filter((t) => t.image).slice(0, PER_SIDE * 2), market, now));
  if (left.length < 1 || right.length < 1) return null;
  const ebay = left.map((t): RailTile => ({ id: t.id, image: t.image!, name: t.name, ...ebayTurnLink(t, market, now, "gutter-ebay") }));
  const tcg = right.map((t): RailTile => ({ id: t.id, image: t.image!, name: t.name, price: tcgAdPrice(t.cents, market), href: goHref({ url: t.url, source: "tcgplayer", market: "US" }, t.id, "gutter-tcg") }));
  return (
    <>
      <Rail side="left" shop="eBay" tiles={ebay} top={top} />
      <Rail side="right" shop="TCGplayer" tiles={tcg} note={market === "US" ? undefined : TCG_USD_NOTE} top={top} />
    </>
  );
}
