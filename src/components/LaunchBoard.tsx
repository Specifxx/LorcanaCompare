"use client";
// The launch board (lib/launch.ts, owner 2026-12-21): the pre-order page's released state for LAUNCH_WINDOW_DAYS. For each of the
// set's sealed products in the visitor's market: stores in stock, stores sold out, the cheapest in-stock store price, and how it
// compares with the box MSRP where one is published. The server passes every market's rows (the page is one CDN copy per URL);
// the market is picked client-side like the rest of the page. Every number is the last price run's.
import Link from "./Link";
import { useMarket } from "./ClientPrefs";
import { money } from "@/lib/format";
import { CURRENCY, MARKET_LABEL, type Market } from "@/lib/site-types";
import type { LaunchRow } from "@/lib/launch";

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
        {boxMsrp == null ? ` ${publisher} hasn't published a box MSRP for ${setName} here, so there is no MSRP column.` : ""}
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[480px] text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs uppercase tracking-wide text-muted">
              <th className="py-2 pr-3">Product</th>
              <th className="py-2 pr-3">In stock</th>
              <th className="py-2 pr-3">Sold out</th>
              <th className="py-2 pr-3">Cheapest store</th>
              {boxMsrp != null && <th className="py-2">Box vs MSRP</th>}
            </tr>
          </thead>
          <tbody>
            {mine.map((r) => (
              <tr key={r.slug} className="border-b border-white/5">
                <td className="py-2 pr-3">
                  <Link className="font-semibold hover:underline" href={`/card/${r.slug}`}>{r.name}</Link>
                </td>
                <td className="py-2 pr-3 tabular-nums">{r.inStock} {r.inStock === 1 ? "store" : "stores"}</td>
                <td className="py-2 pr-3 tabular-nums text-muted">{r.soldOut}</td>
                <td className="py-2 pr-3 font-semibold tabular-nums">{r.lowestCents != null ? money(r.lowestCents, cur) : "Sold out"}</td>
                {boxMsrp != null && (
                  <td className="py-2">
                    {r.box && r.lowestCents != null
                      ? r.lowestCents <= Math.round(boxMsrp * 1.02)
                        ? <span className="font-semibold text-emerald-400">At or under MSRP ({money(boxMsrp, cur)})</span>
                        : <span className="font-semibold text-amber-300">{Math.round(((r.lowestCents - boxMsrp) / boxMsrp) * 100)}% above MSRP</span>
                      : <span className="text-muted">—</span>}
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
