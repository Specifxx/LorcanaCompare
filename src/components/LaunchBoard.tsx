"use client";
// The launch board (lib/launch.ts, owner 2026-12-21): the pre-order page's released state for LAUNCH_WINDOW_DAYS. For each of the
// set's sealed products in the visitor's market: stores in stock, stores sold out, the cheapest in-stock store price, and how it
// compares with the box MSRP where one is published. The server passes every market's rows (the page is one CDN copy per URL);
// the market is picked client-side like the rest of the page. Every number is the last price run's.
// On a phone the row is the product with its stock (and MSRP) line under the name, and the price at the right: as a wide table the price lay
// off the screen (2026-12-23; tests/launch-board.test.ts).
import Link from "./Link";
import { useMarket } from "./ClientPrefs";
import { money } from "@/lib/format";
import { CURRENCY, MARKET_LABEL, type Market } from "@/lib/site-types";
import type { LaunchRow } from "@/lib/launch";

/** "In stock at 5 stores · 2 sold out": a row's stock in words, for the phone's one line under the name. Pure. */
export function stockLine(r: Pick<LaunchRow, "inStock" | "soldOut">): string {
  if (!r.inStock) return `Sold out at ${r.soldOut === 1 ? "the one store that lists it" : `all ${r.soldOut} stores`}`;
  return `In stock at ${r.inStock} ${r.inStock === 1 ? "store" : "stores"}${r.soldOut ? ` · ${r.soldOut} sold out` : ""}`;
}

function VsMsrp({ cents, msrp, currency }: { cents: number; msrp: number; currency: string }) {
  if (cents <= Math.round(msrp * 1.02)) return <span className="font-semibold text-emerald-400">At or under MSRP ({money(msrp, currency)})</span>;
  return <span className="font-semibold text-amber-300">{Math.round(((cents - msrp) / msrp) * 100)}% above MSRP</span>;
}

export function LaunchBoard({ setName, rows, msrp, checked, publisher }: { setName: string; rows: Partial<Record<Market, LaunchRow[]>>; msrp: Partial<Record<Market, number>>; checked: string | null; publisher: string }) {
  const { market } = useMarket();
  const mine = rows[market] ?? [];
  if (!mine.length) return null;
  const cur = CURRENCY[market];
  const boxMsrp = msrp[market] ?? null;
  return (
    <section id="launch-board" data-launch-board="" className="card-surface p-4 md:p-5">
      <h2 className="font-display text-2xl font-bold">{setName} launch board: who has stock in {MARKET_LABEL[market]}</h2>
      <p className="mt-1 text-sm text-muted">
        In stock, sold out and cheapest for every product, from our last price run{checked ? ` (${checked})` : ""}. Stock moves fast at launch, so check the store before you pay.
        {boxMsrp == null ? ` We have no confirmed box MSRP for ${setName} here, so there is no MSRP column.` : ""}
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs uppercase tracking-wide text-muted">
              <th className="py-2 pr-3">Product</th>
              <th className="hidden py-2 pr-3 sm:table-cell">In stock</th>
              <th className="hidden py-2 pr-3 sm:table-cell">Sold out</th>
              <th className="py-2 text-right sm:pr-3 sm:text-left">Cheapest store</th>
              {boxMsrp != null && <th className="hidden py-2 sm:table-cell">Box vs MSRP</th>}
            </tr>
          </thead>
          <tbody>
            {mine.map((r) => (
              <tr key={r.slug} className="border-b border-white/5">
                <td className="py-2 pr-3">
                  <Link className="font-semibold hover:underline" href={`/card/${r.slug}`}>{r.name}</Link>
                  <p className="mt-0.5 text-xs text-muted sm:hidden">{stockLine(r)}</p>
                  {boxMsrp != null && r.box && r.lowestCents != null && <p className="mt-0.5 text-xs sm:hidden"><VsMsrp cents={r.lowestCents} msrp={boxMsrp} currency={cur} /></p>}
                </td>
                <td className="hidden py-2 pr-3 tabular-nums sm:table-cell">{r.inStock} {r.inStock === 1 ? "store" : "stores"}</td>
                <td className="hidden py-2 pr-3 tabular-nums text-muted sm:table-cell">{r.soldOut}</td>
                <td className="whitespace-nowrap py-2 text-right align-top font-semibold tabular-nums sm:pr-3 sm:text-left">{r.lowestCents != null ? money(r.lowestCents, cur) : "Sold out"}</td>
                {boxMsrp != null && (
                  <td className="hidden py-2 sm:table-cell">
                    {r.box && r.lowestCents != null ? <VsMsrp cents={r.lowestCents} msrp={boxMsrp} currency={cur} /> : <span className="text-muted">—</span>}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
