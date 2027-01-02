"use client";
// A set's booster boxes and sealed with a buy button each, at the top of its
// set page. Reddit posts and searches land on set pages, which listed sealed
// only as tiles: YGO Compare's set page took most of its visitors in October
// and turned 4% of them into a store click. DexCompare (~44%) puts the best
// price and its button on the first screen; this does the same per product,
// in the visitor's market, through /go like every buy button (from=set_quickbuy).
import { useEffect, useState } from "react";
import Link from "@/components/Link";
import { goHref } from "@/lib/affiliate";
import { money } from "@/lib/format";
import { MARKET_LABEL, type Offer } from "@/lib/site-types";
import type { HeldEbay } from "@/lib/ebay-turn";
import { useMarket } from "./ClientPrefs";
import { ebayTurnLink } from "./ebay-turn-link";

export interface QuickBuyItem {
  id: number;
  slug: string;
  name: string;
  image: string | null;
  /** summaryOf(id).best: the cheapest in-stock offer per market, plus TCGplayer. */
  best: Offer[];
  stores: number;
  /** A case or a US$600+ row (lib/case-list.ts ebayButtonOf): eBay's own button beside the other one. */
  ebay?: { held?: HeldEbay } | null;
}

/**
 * `paidFirst` (card pages, owner 2026-12-17: boxes and cases, TCGplayer and eBay rows first): the button is TCGplayer's when it has
 * the product in stock, and the cheapest local store is named beside it when that is cheaper. Without it: the cheapest local store.
 */
export function SealedQuickBuy({ items, title, upcoming = false, from = "set_quickbuy", paidFirst = false }: { items: QuickBuyItem[]; title: string; /** the set isn't out: every price is a pre-order */ upcoming?: boolean; from?: string; paidFirst?: boolean }) {
  const { market } = useMarket();
  if (!items.length) return null;
  return (
    <section className="card-surface overflow-hidden" data-quickbuy>
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-ink-800 bg-ink-850 px-4 py-2.5">
        <h2 className="text-base font-bold">{title}</h2>
        <span className="text-xs text-muted">{upcoming ? "Cheapest pre-order" : "Cheapest in stock"} in {MARKET_LABEL[market]} · change market at the top</span>
      </div>
      <ul className="divide-y divide-ink-800">
        {items.map((p) => {
          const local = p.best.find((o) => o.market === market && o.inStock && o.source !== "tcgplayer");
          const tcg = p.best.find((o) => o.source === "tcgplayer" && o.inStock);
          // Every row leads with TCGplayer's button when it can be ordered there, in any market, with the shops' price named beside it when
          // that is lower or in the visitor's own money (owner, 2027-01-02: "number 1 TCG Player, number 2 would be eBay").
          const paid = paidFirst || !!tcg;
          const o = paid ? tcg ?? local ?? null : local ?? tcg ?? null;
          const cheaper = tcg && o === tcg && local && (local.currency !== tcg.currency || local.cents < tcg.cents) ? local : null;
          return (
            <li key={p.id} className="flex items-center gap-3 px-4 py-2.5">
              {p.image ? <img src={p.image} alt={p.name} className="qb-photo shrink-0 object-contain" loading="lazy" /> : <span className="qb-photo shrink-0" />}
              <div className="min-w-0 flex-1">
                <Link href={`/card/${p.slug}`} className="line-clamp-2 text-sm font-semibold hover:underline sm:line-clamp-1">{p.name}</Link>
                <p className="text-xs text-muted">
                  {o ? <>{o.source === "tcgplayer" ? "" : "From "}<b className="text-base text-fg tabular-nums">{money(o.cents, o.currency)}</b>{o.source === "tcgplayer" && <> on TCGplayer <span className="ad-pill">Ad</span></>}{o.preorder && !upcoming ? " · pre-order" : ""}</> : "No live price in your market yet"}
                  {cheaper && <> · from {money(cheaper.cents, cheaper.currency)} at a store</>}
                  {" · "}
                  <Link href={`/card/${p.slug}`} className="link">compare {p.stores} store{p.stores === 1 ? "" : "s"}</Link>
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-stretch gap-2 sm:flex-row-reverse sm:items-center">
              {o?.source === "tcgplayer" ? (
                <a href={goHref(o, p.id, from)} rel="sponsored nofollow noopener" target="_blank" className={`btn-soft min-h-10 shrink-0 whitespace-nowrap`}>
                  Buy now <span aria-hidden="true">↗</span>
                </a>
              ) : (
                <Link href={`/card/${p.slug}`} className={`${o ? "btn-soft" : "btn-ghost"} min-h-10 shrink-0 px-3 py-1.5`}>{o ? "See prices" : "Compare"}</Link>
              )}
                {p.ebay && <EbayButton id={p.id} slug={p.slug} name={p.name} held={p.ebay.held} from={from} />}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** A case's way to eBay: the held listing with its price while fresh, else a tagged search and no price. */
function EbayButton({ id, slug, name, held, from }: { id: number; slug: string; name: string; held?: HeldEbay; from: string }) {
  const { market } = useMarket();
  // The clock is read in the browser: the page is one cached copy, and an eBay price is shown for 26 hours only.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);
  const link = ebayTurnLink({ id, slug, name, image: null, cents: 0, currency: "USD", url: "", ref: null, eb: held }, market, now ?? Number.MAX_SAFE_INTEGER, `${from}_ebay`);
  return (
    <a href={link.href} rel="sponsored nofollow noopener" target="_blank" aria-label={`${name} on eBay${link.price ? `, ${link.price}` : ""}`} className="btn-soft min-h-11 shrink-0 justify-center whitespace-nowrap">
      eBay{link.price && <b className="tabular-nums">{link.price}</b>} <span aria-hidden="true">↗</span>
    </a>
  );
}
