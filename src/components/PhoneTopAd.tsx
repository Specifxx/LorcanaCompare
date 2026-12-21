"use client";
import { ADS_ON } from "@/lib/traffic-gate";
// The phone top strip (owner, 2026-12-10: "Mobile phone ads for our websites must be near the top … not near the bottom … should appear
// without having to scroll"). Below md (768px) the phone TCGplayer strip of 2026-12-08 (InlineAds PhoneTcgAds) sat under each page's
// content, so a phone saw it only after scrolling past everything. The layout now puts this compact row at the top of every page:
//
//   • The same picks: the rails' sealed TCGplayer tiles (/api/rails through loadRails, one shared request), most popular first, up to
//     PHONE_TCG_MAX, each a small photo, name and price, scrolling sideways. 116px tall, so the page's own heading still starts in the
//     first screen.
//   • Small "Ad" label; rel sponsored through /go under `<page>-phone-tcg-top` (and `-all`), read on their own.
//   • Not a pop-up, nothing floats, no prompt, TCGplayer only, shown to every visitor alike. Its height is reserved in the server HTML (an
//     empty aria-hidden box: no content, no SEO change) and hidden from md up by CSS, so nothing moves when it draws (CLS 0). The lower
//     strip now starts at md, so a phone sees one TCGplayer block, not two. Never in the app (.capacitor-native).
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { goHref } from "@/lib/affiliate";
import type { AdPayload } from "@/lib/ad-pick";
import { money } from "@/lib/format";
import { tcgAdPrice, TCG_FX_NOTE } from "@/lib/ad-price";
import { useMarket } from "./ClientPrefs";
import { loadRails } from "./GutterAds";
import { PHONE_TCG_ON, phoneTcgTiles } from "./InlineAds";

/** OFF for good (owner, 2026-12-21: "The top banner ad … adds nothing … we probably should just get rid of it completely"; a visitor's
 *  phone showed a search bar and 21 things to tap before any product). Not moved: phones keep the price rows' paid links. */
export const PHONE_TOP_ON: boolean = false && ADS_ON; // traffic gate (owner, 19 Dec 2026)
/** The strip's height: padding 16 + head 20 + gap 6 + row 74. */
export const PHONE_TOP_H = 116;

/** The /go tag's page part: the path's first segment ("home" for /). Pure. */
export function topPage(path: string): string {
  const first = path.split("/")[1] || "";
  return first ? first.replace(/[^a-z0-9-]/gi, "").slice(0, 32) || "page" : "home";
}

export function PhoneTopAd() {
  const { market, fx } = useMarket();
  const path = usePathname() || "/";
  const [phone, setPhone] = useState<boolean | null>(null);
  const [data, setData] = useState<AdPayload | null | undefined>(undefined);
  useEffect(() => {
    if (document.documentElement.matches(".capacitor-native")) return setPhone(false);
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setPhone(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (!phone) return;
    let live = true;
    loadRails().then((j) => live && setData(j));
    return () => {
      live = false;
    };
  }, [phone]);
  const tiles = data ? phoneTcgTiles(data) : [];
  // Never on /premium (owner, 2026-12-11: the plan, its price and the price-rise note are "at the very top so people can see it
  // without scrolling"): on a phone this strip pushed the plan card's price and button off the first screen.
  if (!PHONE_TOP_ON || !PHONE_TCG_ON || phone === false || data === null || (data && tiles.length === 0) || /^\/premium(\/|$)/.test(path)) return null;
  const box = "phone-tcg-top mb-4 md:hidden";
  if (!data) return <div className={box} style={{ height: PHONE_TOP_H }} aria-hidden="true" />;
  const us = market === "US";
  const page = topPage(path);
  return (
    <aside data-ad aria-label="Ad: popular sealed on TCGplayer" className={`${box} flex min-w-0 flex-col overflow-hidden rounded-xl border border-ink-700/60 bg-ink-900 p-2`} style={{ height: PHONE_TOP_H }}>
      <div className="flex h-5 shrink-0 items-center gap-1.5">
        <span className="text-[10px] leading-3 text-muted">Ad</span>
        <span className="min-w-0 flex-1 truncate text-xs font-bold tracking-tight">
          Popular sealed on TCGplayer{us ? null : <span className="font-normal text-muted"> · ≈ from US$</span>}
        </span>
        <a href={goHref({ url: data.adSearch.tcgplayerUrl, source: "tcgplayer", market: "US" }, undefined, `${page}-phone-tcg-top-all`)} rel="sponsored nofollow noopener" target="_blank" className="shrink-0 whitespace-nowrap text-xs font-semibold hover:underline">
          Browse →
        </a>
      </div>
      <ul role="list" className="pick-scroll mt-1.5 flex h-[74px] shrink-0 gap-2 overflow-x-auto overflow-y-hidden">
        {tiles.map((t, i) => {
          const price = tcgAdPrice(t.cents, market, fx);
          return (
            <li key={t.id} className="w-[188px] shrink-0">
              <a href={goHref({ url: t.url, source: "tcgplayer", market: "US" }, t.id, `${page}-phone-tcg-top`)} rel="sponsored nofollow noopener" target="_blank" className="group flex h-full items-center gap-2 rounded-lg border border-ink-700/60 p-1.5" aria-label={`${t.name}, ${price}, on TCGplayer (sponsored)`}>
                <span className="relative block h-[60px] w-[60px] shrink-0 overflow-hidden rounded-md bg-ink-850">
                  <img src={t.image!} alt={t.name} width={60} height={60} loading={i < 2 ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full object-contain p-0.5" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="line-clamp-2 text-[11px] font-semibold leading-4 group-hover:underline">{t.name}</span>
                  <span className="mt-0.5 truncate text-sm font-bold tabular-nums">{price}</span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
