"use client";
// "Buy the case" (owner, 2026-12-31; lib/case-buy.ts): one slim band between a box's price history and its price rows, on its page and in
// its quick view, for everyone. Its name opens our case page, where every store is listed; TCGplayer then eBay (owner, 2027-01-02), each its own price in its
// own currency or "See price". Tagged ads (data-ad / data-tier for BuyClickTracker); never "the cheapest", a store row, JSON-LD or the feed.
import { useEffect, useState } from "react";
import { goHref } from "@/lib/affiliate";
import { tcgAdPrice } from "@/lib/ad-price";
import type { CaseBuyData } from "@/lib/case-buy";
import { useMarket } from "./ClientPrefs";
import { ebayTurnLink } from "./ebay-turn-link";

const REL = "sponsored nofollow noopener";
const BTN = "flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center rounded-lg px-3 py-1 text-xs font-semibold leading-4 sm:flex-none sm:min-w-[7.5rem]";

export function CaseBuy({ data, page, className = "" }: { data: CaseBuyData; page: "item" | "quickview"; className?: string }) {
  const { market } = useMarket();
  // The clock is the browser's: the server's copy may be a day old, and an eBay price is shown for 26 hours only.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);
  const ebay = ebayTurnLink({ id: data.id, slug: data.slug, name: data.name, image: null, cents: 0, currency: "USD", url: "", ref: null, eb: data.eb }, market, now ?? Number.MAX_SAFE_INTEGER, `${page}-case-ebay`);
  return (
    <div data-ad="case-buy" data-tier="case" role="group" aria-label={`Ad: ${data.name}`} className={`flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-line bg-surface p-3 ${className}`}>
      <div className="min-w-0 flex-1 basis-52">
        <p className="text-xs text-muted">
          Ad · Buying several? Get the sealed case
        </p>
        <a href={`/card/${data.slug}`} data-case-link="" className="line-clamp-2 text-sm font-semibold leading-5 text-ink underline-offset-2 hover:underline">
          {data.name}
        </a>
        {data.perBox && <p className="text-xs tabular-nums text-muted">About {tcgAdPrice(data.perBox, market)} a box at TCGplayer</p>}
      </div>
      <div className="flex w-full gap-2 sm:w-auto">
        {data.tcg && (
          <a href={goHref({ url: data.tcg.url, source: "tcgplayer", market: "US" }, data.id, `${page}-case-tcg`)} rel={REL} target="_blank" className={`${BTN} bg-[#1f6fe5] text-[#ffffff] hover:brightness-110`} aria-label={`${data.name} on TCGplayer, ${tcgAdPrice(data.tcg.cents, market)}`}>
            <span>TCGplayer</span>
            <b className="text-sm tabular-nums">{tcgAdPrice(data.tcg.cents, market)}</b>
          </a>
        )}
        <a href={ebay.href} rel={REL} target="_blank" className={`${BTN} border border-line text-ink hover:border-[#0064d2]`} aria-label={`${data.name} on eBay${ebay.price ? `, ${ebay.price}` : ""}`}>
          <span>eBay</span>
          <b className="text-sm tabular-nums">{ebay.price ?? "See price"}</b>
        </a>
      </div>
    </div>
  );
}
