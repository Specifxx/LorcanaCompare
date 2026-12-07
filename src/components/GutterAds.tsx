"use client";
// The side rails (owner, 2026-12-06: "two TCGplayer tiles on the left and two on the right of the page, in the empty side space, blending
// into the background, with the Ad label in extremely small fine print"). Two TCGplayer tiles on the left and two on the right of a wide
// window, from the same CDN-held picks the banner and the dock read (one request a page view, shared).
//
//   • Only where it fits: from GUTTER_MIN px wide, in the empty space either side of the page (globals.css `.gutter-ads`), never over
//     the page, the side menu or the footer. Absolutely placed inside <main>, so nothing moves when it mounts (CLS 0).
//   • Browser only: nothing in the server HTML (no SEO change). No card, no border, no background, no pop-up: the tiles take the page's
//     own text colour. Labelled "Ad" in tiny print, rel sponsored, tagged gutter-tcg. TCGplayer only, never Amazon or eBay.
//   • Static: nothing animates, opens or covers anything.
import { useEffect, useState } from "react";
import { goHref } from "@/lib/affiliate";
import type { AdTile } from "@/lib/card-ads";
import type { AdPayload } from "@/lib/ad-pick";
import { money } from "@/lib/format";
import { useMarket } from "./ClientPrefs";
import { BANNER_TILES } from "./InlineAds";

/** The narrowest window the rails are mounted at (owner, 2026-12-06). Below about 1748px the empty space beside the page is under
 *  114px a side (the 15rem side menu and the 1280px page), and globals.css hides the rails there. */
export const GUTTER_MIN = 1440;
/** Tiles per side. */
export const PER_SIDE = 5;

/** The tiles after the banner's own, so a page never shows the same product twice; all of them when too few are left. Pure. */
export function pastBanner<T>(tiles: T[]): T[] {
  const rest = tiles.slice(BANNER_TILES);
  return rest.length >= PER_SIDE * 2 ? rest : tiles;
}

/** Left then right, sharing the tiles evenly (the left takes the extra one) up to PER_SIDE each, so a short pool never leaves one side empty. Pure. */
export function splitSides<T>(tiles: T[]): { left: T[]; right: T[] } {
  const left = Math.min(PER_SIDE, Math.ceil(tiles.length / 2));
  return { left: tiles.slice(0, left), right: tiles.slice(left, left + PER_SIDE) };
}

/** ON since 2026-12-06 (owner: side rails on the empty wide-screen sides of every TCG compare site). */
export const GUTTER_ADS_ON = true;

export function GutterAds() {
  if (!GUTTER_ADS_ON) return null;
  return <GutterAdsOn />;
}

function Rail({ side, tiles, us }: { side: "left" | "right"; tiles: AdTile[]; us: boolean }) {
  return (
    <div data-ad className={`gutter-ads gutter-ads-${side}`}>
      <p className="gutter-ad-label">Ad</p>
      <ul role="list" className="gutter-list">
        {tiles.map((t) => {
          const price = us ? money(t.cents, t.currency) : `US${money(t.cents, t.currency)}`;
          return (
            <li key={t.id}>
              <a href={goHref({ url: t.url, source: "tcgplayer", market: "US" }, t.id, "gutter-tcg")} rel="sponsored nofollow noopener" target="_blank" className="group block" aria-label={`${t.name}, ${price}, on TCGplayer (sponsored)`}>
                <span className="relative block aspect-[3/4] w-full overflow-hidden rounded-md">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={t.image!} alt={t.name} width={160} height={213} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain opacity-90 transition-opacity group-hover:opacity-100" />
                </span>
                <span className="mt-1 line-clamp-1 block text-[11px] leading-4 opacity-70">{t.name}</span>
                <span className="block text-xs font-semibold tabular-nums opacity-80">{price}</span>
              </a>
            </li>
          );
        })}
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
    fetch("/api/rails")
      .then((r) => (r.ok ? r.json() : null))
      .then((j: AdPayload | null) => live && setData(j))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [wide]);
  if (!wide || !data) return null;
  const tiles: AdTile[] = pastBanner(data.ads.tcgplayer.filter((t) => t.image));
  const { left, right } = splitSides(tiles);
  if (left.length < 1 || right.length < 1) return null;
  const us = market === "US";
  return (
    <>
      <Rail side="left" tiles={left} us={us} />
      <Rail side="right" tiles={right} us={us} />
    </>
  );
}
