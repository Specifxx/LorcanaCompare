"use client";
// The quick view (owner, 2026-10-30: "I really like the kaeyoung quick view pop
// ups", ported from K Young). A click on any product tile (a[data-qv]) opens
// this panel at once with what the tile already knows (art, name, set), then
// fills in every price from /api/quick/<slug> (CDN-cached six hours) through the
// card page's own PriceTable, so the rows, their order and the market picker are
// the page's. The tile stays a real link: crawlers, new tabs and modified clicks
// go to the card page, whose server HTML keeps every price.
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "@/components/Link";
import type { Market, Offer } from "@/lib/site-types";
import dynamic from "next/dynamic";
import { PriceTable } from "./PriceTable";
import type { Series } from "@/lib/series";

// Loaded only when a panel has a series to draw: the chart's code is not in the page's first load.
const PriceHistory = dynamic(() => import("./PriceHistory").then((m) => m.PriceHistory), { ssr: false });
import { ShareButton } from "./ShareButton";
import { closeQuickViewUrl, onQuickViewHistory, openQuickViewUrl } from "@/lib/quick-view-url";

import type { FetchRows } from "@/lib/fetchtcg";
import type { CardAds } from "@/lib/card-ads";
import { goHref } from "@/lib/affiliate";
import { ebayTilesFor } from "@/lib/ad-pick";
import { money } from "@/lib/format";
import { SITE } from "@/site.config";
import { useMarket } from "./ClientPrefs";
interface Head {
  slug: string;
  name: string;
  sub: string;
  img: string | null;
}
interface Data {
  id: number;
  offers: Offer[];
  /** where measured shipping was quoted to (absent in a response the CDN kept from before) */
  shipTo?: Partial<Record<Market, string[]>>;
  fx: Record<string, number>;
  /** The daily price series; absent in a response the CDN kept from before. */
  history?: Series;
  /** The cheapest store price per market, and the data's last day (absent in an older cached response). */
  lows?: Record<string, Series>;
  through?: number;
  /** When the prices were last checked (Meta.updatedAt): the rows show "In stock as of …" from it (BUG-08). */
  checkedAt?: string | null;
  amazon: Partial<Record<Market, string>> | null;
  name: string;
  sub: string;
  img: string | null;
  fetchTcg?: FetchRows | null;
  /** The ad pair's tiles; absent in a response the CDN kept from before. */
  ads?: CardAds;
  adSearch?: { ebayQuery: string; tcgplayerUrl: string };
}

// Every link to a card or sealed page opens it (owner, 2026-10-31: "whenever I
// click on any item … a quick view open like K Young"): a tile's data-qv
// attributes when it has them, else the slug read from the href
// (/card/<slug>), with the link's own picture and text until /api/quick brings
// the product's own. Links in the quick view, and on the product's own page,
// navigate as usual.
const PRODUCT_PATH = /^\/card\/([^/?#]+)\/?$/;
function headOf(e: Event): Head | null {
  const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
  if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download") || a.closest("[role=dialog]")) return null;
  if (a.dataset.qv) return { slug: a.dataset.qv, name: a.dataset.qvName || "", sub: a.dataset.qvSub || "", img: a.dataset.qvImg || null };
  const href = a.getAttribute("href")!;
  const m = PRODUCT_PATH.exec(href);
  if (!m || window.location.pathname.replace(/\/$/, "") === href.replace(/\/$/, "")) return null;
  const img = a.querySelector("img");
  const text = (a.textContent || "").replace(/\s+/g, " ").trim();
  return { slug: decodeURIComponent(m[1]), name: img?.alt || (text.length <= 140 ? text : ""), sub: "", img: img?.currentSrc || img?.src || null };
}

const cache = new Map<string, Promise<Data | null>>();
function load(slug: string): Promise<Data | null> {
  let p = cache.get(slug);
  if (!p) {
    p = fetch(`/api/quick/${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? (r.json() as Promise<Data>) : null))
      .catch(() => null);
    p.then((d) => d || cache.delete(slug));
    cache.set(slug, p);
  }
  return p;
}

export function QuickView() {
  const { market } = useMarket();
  const [head, setHead] = useState<Head | null>(null);
  const [data, setData] = useState<Data | null | "loading">(null);

  // The tab's title and description follow the product while its quick view is open (Fiverr review F8, 2026-11-17: the tab kept the list's
  // title); both go back on close. Only the browser's document is touched, never the server's HTML.
  const titleName = head?.name || "";
  useEffect(() => {
    if (!head || !titleName) return;
    const prevTitle = document.title;
    const suffix = prevTitle.includes(" | ") ? prevTitle.slice(prevTitle.lastIndexOf(" | ")) : "";
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const prevDesc = meta?.content;
    document.title = `${titleName} prices${suffix}`;
    if (meta) meta.content = `Compare every store's price for ${titleName}, cheapest first.`;
    return () => {
      document.title = prevTitle;
      if (meta && prevDesc != null) meta.content = prevDesc;
    };
  }, [head, titleName]);
  const closeRef = useRef<HTMLButtonElement>(null);
  // Closing steps back to the list's own URL (lib/quick-view-url.ts); the details link only hides it, and lands on the URL already shown.
  const close = useCallback(() => {
    setHead(null);
    closeQuickViewUrl();
  }, []);
  const hide = useCallback(() => setHead(null), []);

  useEffect(() => {
    // Capture phase on the document: runs before Next's Link, which then sees
    // the click already handled and does not navigate.
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const h = headOf(e);
      if (!h) return;
      e.preventDefault();
      show(h);
      // The product's own link in the address bar while it is open (owner, 2026-11-03), so it can be copied, shared or bookmarked.
      openQuickViewUrl(`/card/${h.slug}`, h);
    }
    function show(h: Head | null) {
      setHead(h);
      if (!h) return;
      setData("loading");
      load(h.slug).then((d) => setData((cur) => (cur === "loading" ? d : cur)));
    }
    // Back closes the pop-up, Forward reopens it.
    const offHistory = onQuickViewHistory<Head>(show);
    // Warm the response when a mouse rests on a tile, so most opens are instant.
    function onOver(e: PointerEvent) {
      const h = e.pointerType === "mouse" ? headOf(e) : null;
      if (h) load(h.slug);
    }
    document.addEventListener("click", onClick, true);
    document.addEventListener("pointerover", onOver, { passive: true });
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("pointerover", onOver);
      offHistory();
    };
  }, []);

  useEffect(() => {
    if (!head) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [head, close]);

  if (!head) return null;
  const href = `/card/${head.slug}`;
  const got = data && data !== "loading" ? data : null;
  const name = got?.name || head.name;
  const sub = got?.sub || head.sub;
  const img = head.img || got?.img || null;
  const ebay = got?.ads ? ebayTilesFor(got.ads, market) : null;
  const eTiles = ebay ? ebay.tiles.filter((t) => t.image).slice(0, 4) : [];
  // The eBay ad tiles: live listings from the day's import (no extra eBay call), boxed, labelled Ad. One block, placed by screen size
  // (2026-12-22): they stood above the price rows, so the first screen of the panel had no whole shop button on a phone or a laptop.
  // From md they stand under the photo, two across; on a phone they follow the rows. The paid eBay and TCGplayer rows still lead the table.
  const adTiles = (cls: string, grid: string) => eTiles.length > 0 && (
              <div className={cls} data-ad="">
                <div className="mb-2 flex items-center gap-2">
                  <span className="text-sm font-extrabold tracking-tight" aria-label="eBay">
                    <span className="text-[#e53238]">e</span><span className="text-[#0064d2]">b</span><span className="text-[#f5af02]">a</span><span className="text-[#86b817]">y</span>
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">Ad · live listings on eBay</span>
                </div>
                <ul role="list" className={grid}>
                  {eTiles.map((t) => (
                    <li key={t.id}>
                      <a href={goHref({ url: t.url, source: "ebay", market: ebay!.market }, t.id, "quickview-ebay")} rel="sponsored nofollow noopener" target="_blank" title={`${t.name} · ${money(t.cents, t.currency)}`} className="flex h-full flex-col rounded-lg border border-ink-700 bg-ink-950 p-2 transition-colors hover:border-[#0064d2]/60">
                        <span className="relative block aspect-[3/4] w-full overflow-hidden rounded bg-ink-850">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={t.image!} alt={t.name} width={120} height={160} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain p-1" />
                        </span>
                        <span className="mt-1.5 block text-sm font-extrabold tabular-nums text-fg">{money(t.cents, t.currency)}</span>
                      </a>
                    </li>
                  ))}
                </ul>
                <p className="mt-1.5 text-[11px] leading-snug text-muted">Ad: {SITE.name} may earn a commission from eBay purchases, at no cost to you.{ebay!.market !== market ? " Listings from eBay US." : ""}</p>
              </div>
            );
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={name}>
      <button type="button" aria-label="Close" tabIndex={-1} className="qv-backdrop absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={close} />
      <div className="qv-panel relative flex max-h-[92vh] w-full max-w-3xl flex-col lg:max-w-5xl overflow-hidden rounded-t-2xl border border-ink-700/60 bg-ink-900 shadow-2xl sm:rounded-2xl">
        <button ref={closeRef} type="button" onClick={close} aria-label="Close" className="absolute right-2 top-2 z-10 grid h-11 w-11 place-items-center rounded-full text-muted hover:bg-ink-800 hover:text-fg">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
        {/* RiftCompare's open layout (copied 2026-12-06, owner): the big image on the left, the name, the eBay ad tiles and the
            price rows on the right. Phones stack it: image on top, then everything else. */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 lg:grid lg:grid-cols-[13rem_1fr] lg:gap-5">
          <div className="flex items-start gap-3 pr-10 lg:sticky lg:top-0 lg:block lg:self-start lg:pr-0">
            <div className="grid aspect-[3/4] w-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-ink-850 lg:w-full">
              {img ? <img src={img} alt="" className="h-full w-full object-contain p-2" /> : <span className="p-2 text-center text-[11px] text-muted">No image yet</span>}
            </div>
            {/* Phones (2026-12-22): the name and Share sit beside a small photo, so the price rows start on the first screen. */}
            <div className="min-w-0 flex-1 lg:contents">
              <h2 className="text-lg font-bold leading-snug text-fg lg:hidden">{name || <span className="qv-shimmer inline-block h-5 w-40 rounded" />}</h2>
              {sub && <p className="mt-0.5 text-sm text-muted lg:hidden">{sub}</p>}
              {name && <ShareButton path={href} name={name} medium="card" offers={got?.offers} className="mt-2 lg:mt-3" />}
            </div>
            {adTiles("mt-4 hidden lg:block", "grid grid-cols-2 gap-2")}
          </div>
          <div className="min-w-0">
            <h2 className="hidden text-xl font-bold leading-snug text-fg lg:block lg:pr-10">{name || <span className="qv-shimmer inline-block h-5 w-48 rounded" />}</h2>
            {sub && <p className="mt-0.5 hidden text-sm text-muted lg:block">{sub}</p>}

            {/* From md the eBay tiles stand under the photo; on a phone they follow the rows (below). */}
            <h3 className="mb-2 mt-3 text-base font-semibold text-fg lg:mb-3 lg:mt-4">Compare prices</h3>
            {data === "loading" ? (
              <Skeleton />
            ) : data ? (
              <>
                {/* No ad box above the rows (owner, 2026-12-05): eBay and TCGplayer are ordinary rows at the top of the price table. */}
                <PriceTable offers={data.offers} shipTo={data.shipTo} fx={data.fx} productId={data.id} page="quickview" maxRows={10} amazon={data.amazon} tableId={null} fetchTcg={data.fetchTcg ?? null} image={data.img} cartTitle={data.name} checkedAt={data.checkedAt ?? null} />
              </>
            ) : (
              <p className="rounded-xl border border-ink-700/60 p-4 text-sm text-muted">Prices did not load. The full page has every price.</p>
            )}
            {adTiles("mt-4 lg:hidden", "grid grid-cols-2 gap-2 sm:grid-cols-4")}
            {/* The price history sits below the rows (owner, 2026-11-17: moved from the top); the rows above it are untouched. */}
            {got && ((got.history?.length ?? 0) >= 2 || Object.keys(got.lows ?? {}).length > 0) && (
              <div className="mt-4 shrink-0 rounded-xl border border-ink-700 p-3 [min-height:12rem]">
                <PriceHistory tcg={got.history} lows={got.lows} fx={got.fx} through={got.through ?? Math.floor(Date.now() / 86_400_000)} days={365} compact />
              </div>
            )}
          </div>
        </div>
        <div className="border-t border-ink-800 p-3 sm:p-4 sm:px-5">
          <Link href={href} onClick={hide} data-qv-full-page className="btn-primary flex min-h-11 w-full justify-center px-5 py-2 text-sm sm:min-h-12 sm:py-3.5 sm:text-base">
            See full page: price history and details <span aria-hidden>→</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="divide-y divide-ink-800 overflow-hidden rounded-xl border border-ink-700/60" aria-label="Loading prices" aria-busy="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-4">
          <div className="flex-1 space-y-1.5">
            <div className="qv-shimmer h-3.5 w-1/3 rounded" />
            <div className="qv-shimmer h-2.5 w-1/4 rounded" />
          </div>
          <div className="qv-shimmer h-11 w-24 rounded-lg" />
        </div>
      ))}
    </div>
  );
}
