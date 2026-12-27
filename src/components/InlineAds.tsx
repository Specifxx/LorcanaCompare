"use client";
import { ADS_ON } from "@/lib/traffic-gate";
// The two big ad banners (owner, 2026-11-14: "separate big ad banners for TCGplayer and eBay"), replacing the one mixed block of
// 2026-11-13. One banner for eBay and one for TCGplayer, side by side from lg and stacked below it, each with its own "Ad" label,
// a big "Browse on …" button and up to four real listings (eBay Buy It Now in the visitor's market, TCGplayer's market price).
//
//   • At the TOP of every page: directly under the hero on the home page, under the page header elsewhere (owner, 2026-11-14).
//   • Browser only: the server HTML holds two empty, aria-hidden boxes of the banners' exact height (CLS 0, nothing indexed); once a
//     box nears the viewport the tiles are asked from /api/rails (CDN-cached six hours) and drawn into it. A side with no tiles keeps
//     its height and shows the button alone; a failed fetch closes the boxes.
//   • One of each per page, never beside a buy button, never in the quick view, no pop-up, nothing floating, only these two retailers, eBay never
//     marked best. Every link is rel sponsored, through /go under `<page>-banner-ebay` / `<page>-banner-tcg` (and `-all`).
import { useEffect, useRef, useState } from "react";
import { applyAdLook } from "@/lib/ad-look";
import { SITE } from "@/site.config";
import { goHref, ebaySearchUrl } from "@/lib/affiliate";
import type { AdTile } from "@/lib/card-ads";
import { ebayTilesFor, searchMarketOf, type AdPayload } from "@/lib/ad-pick";
import { money } from "@/lib/format";
import { tcgAdPrice, TCG_USD_NOTE } from "@/lib/ad-price";
import { useMarket } from "./ClientPrefs";
import { GUTTER_ADS_ON, GUTTER_SHOWN, loadRails } from "./GutterAds";
import { PHONE_TOP_ON } from "./PhoneTopAd";
import { CORE_QUIET } from "@/lib/core-quiet";

/** The banner's height, reserved in the server HTML: head 44 + tiles 148 + note 14 + padding and gaps. */
export const BANNER_H = 252;
/** Tiles a banner draws. */
export const BANNER_TILES = 4;

function Banner({ brand, headline, cta, ctaHref, note, tiles, tileHref, line, price = (t) => money(t.cents, t.currency) }: { brand: string; headline: string; cta: string; ctaHref: string; note: string; tiles: AdTile[]; tileHref: (t: AdTile) => string; line: string; /** the tile's price text (TCGplayer: the visitor's currency, lib/ad-price.ts) */ price?: (t: AdTile) => string }) {
  return (
    <aside data-ad aria-label={`Ad: ${headline}`} className="flex flex-col overflow-hidden rounded-xl border border-ink-700/60 bg-ink-900 p-3 sm:p-4" style={{ height: BANNER_H }}>
      <div className="flex h-11 shrink-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2">
            <span className="rounded border border-ink-700 px-1.5 text-[11px] font-bold leading-[18px] text-muted">Ad</span>
            <span className="text-base font-bold tracking-tight">{brand}</span>
          </p>
          <p className="mt-0.5 truncate text-xs text-muted">{headline}</p>
        </div>
        <a href={ctaHref} rel="sponsored nofollow noopener" target="_blank" className="shrink-0 whitespace-nowrap rounded-full bg-fg px-4 py-2 text-xs font-semibold text-ink-950 hover:opacity-85 sm:text-sm">
          {cta} →
        </a>
      </div>
      <ul role="list" className="pick-scroll mt-3 flex h-[148px] shrink-0 gap-3 overflow-x-auto overflow-y-hidden">
        {tiles.map((t) => (
          <li key={t.id} className="w-[128px] shrink-0">
            <a href={tileHref(t)} rel="sponsored nofollow noopener" target="_blank" className="group flex h-full flex-col" title={`${t.name} · ${price(t)}`}>
              <span className="relative block h-[76px] w-full overflow-hidden rounded-md bg-ink-850">
                {t.image && <img src={t.image} alt={t.name} width={120} height={76} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain p-1" />}
              </span>
              <span className="mt-1 line-clamp-2 block h-8 text-[11px] font-semibold leading-4 group-hover:underline">{t.name}</span>
              <span className="block h-[18px] truncate text-sm font-bold leading-[18px] tabular-nums">{price(t)}</span>
              <span className="block h-3.5 truncate text-[10px] uppercase leading-[14px] tracking-wide text-muted">{line}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-auto h-3.5 truncate text-[11px] leading-[14px] text-muted">{note}</p>
    </aside>
  );
}

/** OFF since 2026-12-03 (owner: "remove any of the other ads that aren't getting clicks"): under the bar of 2 clicks per 100 viewers or A$20 a week outside a sale. DECISIONS.md, 2026-12-03. */
export const INLINE_ADS_ON = (false) && ADS_ON; // traffic gate (owner, 19 Dec 2026)

export function InlineAds(props: { page?: string; own?: AdTile[]; about?: AdAbout | null; className?: string }) {
  if (!INLINE_ADS_ON) return PHONE_TCG_ON ? <PhoneTcgAds {...props} /> : null;
  return <InlineAdsOn {...props} />;
}

function InlineAdsOn({ page = "page" }: { page?: string }) {
  useEffect(() => applyAdLook(), []);
  const ref = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<AdPayload | null>(null);
  const [gone, setGone] = useState(false);
  const { market } = useMarket();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let live = true;
    const ask = () =>
      fetch("/api/rails")
        .then((r) => (r.ok ? r.json() : null))
        .then((j: AdPayload | null) => live && (j ? setData(j) : setGone(true)))
        .catch(() => live && setGone(true));
    if (typeof IntersectionObserver === "undefined") {
      ask();
      return () => {
        live = false;
      };
    }
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          io.disconnect();
          ask();
        }
      },
      { rootMargin: "400px 0px" },
    );
    io.observe(el);
    return () => {
      live = false;
      io.disconnect();
    };
  }, []);
  if (gone) return null;
  const ebay = data ? ebayTilesFor(data.ads, market) : null;
  const tcg = data ? data.ads.tcgplayer.filter((t) => t.image).slice(0, BANNER_TILES) : [];
  const eTiles = ebay ? ebay.tiles.filter((t) => t.image).slice(0, BANNER_TILES) : [];
  const sm = ebay ? searchMarketOf(ebay.market) : "US";
  return (
    <div ref={ref} className="grid gap-3 lg:grid-cols-2" aria-hidden={data ? undefined : true}>
      {data ? (
        <>
          <Banner
            brand="eBay"
            headline={`${SITE.gameShort} on eBay · live Buy It Now listings`}
            cta="Browse on eBay"
            ctaHref={goHref({ url: ebaySearchUrl(data.adSearch.ebayQuery, sm), source: "ebay", market: sm }, undefined, `${page}-banner-ebay-all`)}
            note={`Ad: ${SITE.name} may earn a commission from eBay purchases, at no cost to you.${ebay!.market !== market ? " Listings from eBay US." : ""}`}
            tiles={eTiles}
            tileHref={(t) => goHref({ url: t.url, source: "ebay", market: ebay!.market }, t.id, `${page}-banner-ebay`)}
            line="Buy It Now"
          />
          <Banner
            brand="TCGplayer"
            headline={`${SITE.gameShort} on TCGplayer · market prices`}
            cta="Browse on TCGplayer"
            ctaHref={goHref({ url: data.adSearch.tcgplayerUrl, source: "tcgplayer", market: "US" }, undefined, `${page}-banner-tcg-all`)}
            note={`Ad: ${SITE.name} may earn a commission from TCGplayer purchases, at no cost to you.${market !== "US" ? ` ${TCG_USD_NOTE}` : ""}`}
            tiles={tcg}
            tileHref={(t) => goHref({ url: t.url, source: "tcgplayer", market: "US" }, t.id, `${page}-banner-tcg`)}
            line="Market price"
            price={(t) => tcgAdPrice(t.cents, market)}
          />
        </>
      ) : (
        <>
          <div style={{ height: BANNER_H }} />
          <div style={{ height: BANNER_H }} />
        </>
      )}
    </div>
  );
}

// The phone TCGplayer strip (owner, 2026-12-08: "TCGplayer earnings have dropped … the ads aren't showing on mobile phone"). The side
// rails (GutterAds) are drawn from GUTTER_SHOWN px (mounted from 1440, hidden by globals.css up to 1747), so phones, tablets and small laptops saw no TCGplayer ad block at all once the banners and the
// dock went off on 2026-12-03. Under GUTTER_SHOWN this renders, at the banners' own mount points (no new placement):
//
//   • ONE TCGplayer block: SEALED products on TCGplayer, most popular first (the rails' own picks, lib/card-ads.ts `sealedRailAds`
//     through /api/rails, one request shared with the rails: loadRails), up to PHONE_TCG_MAX, scrolling sideways, and a "Browse" button.
//   • Small "Ad" label; rel sponsored through /go under `<page>-phone-tcg` (and `-all`), so its clicks read on their own (read 22 Dec).
//   • Not a pop-up, nothing floats, never over the page, no prompt. Its height is reserved in the server HTML (an empty aria-hidden box, no
//     content, no SEO change) and hidden from GUTTER_SHOWN up by CSS, so nothing moves (CLS 0). Nothing is fetched on a wide window.
//   • TCGplayer only, and shown to every visitor alike (owner, 2026-12-02).
export const PHONE_TCG_ON = (true) && ADS_ON; // traffic gate (owner, 19 Dec 2026)
export const PHONE_TCG_MAX = 8;
/** The block's height: padding 24 + head 40 + gap 10 + tiles 148 + gap 6 + note 14. */
export const PHONE_TCG_H = 246;

/** The strip's tiles: sealed TCGplayer picks with a photo, in the rails' order (most popular first); none when fewer than two. Pure. */
export function phoneTcgTiles(data: AdPayload): AdTile[] {
  const tcg = data.ads.tcgplayer.filter((t) => t.image);
  return tcg.length >= 2 ? tcg.slice(0, PHONE_TCG_MAX) : [];
}

/** Whose page a mount is on (owner, 2026-12-27: "smarter ad placements"): that set's own products lead, the popular ones fill the row up, and
 *  the headline names the set once ABOUT_MIN of the tiles really are from it. `skip`: the product the page is already about. */
export type AdAbout = { id: number; name: string; skip?: number };
export const ABOUT_MIN = 3;
export function aboutTiles(popular: AdTile[], own: AdTile[] = [], about?: AdAbout | null): AdTile[] {
  if (!about) return popular;
  const lead = own.filter((t) => t.setId === about.id);
  return [...lead, ...popular.filter((t) => !lead.some((x) => x.id === t.id))].filter((t) => t.id !== about.skip);
}
export function phoneTcgHeadline(tiles: AdTile[], about?: AdAbout | null): string {
  return about && tiles.filter((t) => t.setId === about.id).length >= ABOUT_MIN ? about.name : "Popular sealed";
}

/** Hidden only where another TCGplayer block really shows. The rails and the phone top strip went off on 21 Dec 2026 but this one still gave
 *  way to both, so phones and wide windows had no in-page ad at all (found 2026-12-27). Literals, so Tailwind's scanner sees the classes. */
export const phoneTcgHide = (): string => [PHONE_TOP_ON && !CORE_QUIET ? "max-md:hidden" : "", GUTTER_ADS_ON ? "min-[1748px]:hidden" : ""].filter(Boolean).join(" ");

function PhoneTcgAds({ page = "page", own, about, className = "" }: { page?: string; own?: AdTile[]; about?: AdAbout | null; className?: string }) {
  const { market } = useMarket();
  const [narrow, setNarrow] = useState<boolean | null>(null);
  const [data, setData] = useState<AdPayload | null | undefined>(undefined);
  useEffect(() => {
    if (document.documentElement.matches(".capacitor-native")) return setNarrow(false);
    const mq = window.matchMedia(`(min-width: ${GUTTER_SHOWN}px)`);
    const update = () => setNarrow(!GUTTER_ADS_ON || !mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (!narrow) return;
    let live = true;
    loadRails().then((j) => live && setData(j));
    return () => {
      live = false;
    };
  }, [narrow]);
  const tiles = data ? phoneTcgTiles({ ...data, ads: { ...data.ads, tcgplayer: aboutTiles(data.ads.tcgplayer, own, about) } }) : [];
  const headline = phoneTcgHeadline(tiles, about);
  if (narrow === false || data === null || (data && tiles.length === 0)) return null;
  const box = `phone-tcg-ads ${phoneTcgHide()} ${className}`;
  if (!data) return <div className={box} style={{ height: PHONE_TCG_H }} aria-hidden="true" />;
  const us = market === "US";
  return (
    <aside data-ad aria-label={`Ad: ${SITE.gameShort} sealed on TCGplayer`} className={`${box} flex min-w-0 flex-col overflow-hidden rounded-xl border border-ink-700/60 bg-ink-900 p-3`} style={{ height: PHONE_TCG_H }}>
      <div className="flex h-10 shrink-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5">
            <span className="text-[10px] leading-3 text-muted">Ad</span>
            <span className="min-w-0 truncate text-sm font-bold tracking-tight">{headline} on TCGplayer</span>
          </p>
          <p className="truncate text-[11px] text-muted">{headline === "Popular sealed" ? "Most popular first" : "This set first"} · {us ? "market prices" : "prices in US$"}</p>
        </div>
        <a href={goHref({ url: data.adSearch.tcgplayerUrl, source: "tcgplayer", market: "US" }, undefined, `${page}-phone-tcg-all`)} rel="sponsored nofollow noopener" target="_blank" className="shrink-0 whitespace-nowrap rounded-full bg-fg px-3 py-1.5 text-xs font-semibold text-ink-950 hover:opacity-85">
          Browse →
        </a>
      </div>
      <ul role="list" className="pick-scroll mt-2.5 flex h-[148px] shrink-0 gap-3 overflow-x-auto overflow-y-hidden">
        {tiles.map((t, i) => {
          const price = tcgAdPrice(t.cents, market);
          return (
            <li key={t.id} className="w-[112px] shrink-0">
              <a href={goHref({ url: t.url, source: "tcgplayer", market: "US" }, t.id, `${page}-phone-tcg`)} rel="sponsored nofollow noopener" target="_blank" className="group flex h-full flex-col" aria-label={`${t.name}, ${price}, on TCGplayer (sponsored)`}>
                <span className="relative block h-[96px] w-full overflow-hidden rounded-md bg-ink-850">
                  <img src={t.image!} alt={t.name} width={112} height={96} loading={i < 3 ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full object-contain p-1" />
                </span>
                <span className="mt-1 line-clamp-2 block h-8 text-[11px] font-semibold leading-4 group-hover:underline">{t.name}</span>
                <span className="block h-[18px] truncate text-sm font-bold leading-[18px] tabular-nums">{price}</span>
              </a>
            </li>
          );
        })}
      </ul>
      <p className="mt-auto h-3.5 truncate text-[10px] leading-[14px] text-muted">Ad: {SITE.name} may earn a commission, at no cost to you.</p>
    </aside>
  );
}
