"use client";
// The sort and filter bar over a product grid (owner, 2026-11-23 UX review, P0 3; rules in lib/grid-sort.ts). Browser only: it
// reorders the grid's tiles with CSS `order` and hides the ones a filter leaves out. Nothing moves until the visitor picks.
import { useEffect, useRef, useState } from "react";
import { WallView } from "@/components/list/WallView";
import { BAND_LABELS, GRID_SORTS, PRICE_BANDS, gridKeep, gridOrder, type GridFilter, type GridItem, type GridSort } from "@/lib/grid-sort";

const num = (v: string | undefined) => (v == null || v === "" ? null : Number(v));
type Row = GridItem & { stock: boolean; name: string };

export function GridControls({ gridId, total, sets, setsLabel = "sets" }: { gridId: string; total: number; sets: string[]; setsLabel?: string }) {
  const [sort, setSort] = useState<GridSort>("default");
  const [f, setF] = useState<GridFilter>({});
  const [q, setQ] = useState("");
  const [shown, setShown] = useState<number | null>(null);
  // Phones show the search and one "Filters" button; the rest opens under it (design pass 2026-12-16: they took three rows above
  // the first product). md and up show everything on the bar (2026-12-25).
  const [more, setMore] = useState(false);
  const items = useRef<{ el: HTMLElement; it: Row }[]>([]);

  useEffect(() => {
    const grid = document.getElementById(gridId);
    if (!grid) return;
    items.current = [...grid.querySelectorAll<HTMLElement>("[data-gp]")].map((el, i) => ({
      el,
      it: { i, price: num(el.dataset.gp), under: num(el.dataset.gu), date: el.dataset.gn || null, set: el.dataset.gs || "", stock: el.dataset.gk !== "0", name: (el.querySelector(".pc-name")?.textContent ?? "").toLowerCase() },
    }));
  }, [gridId]);

  const active = sort !== "default" || !!(f.set || f.band || f.inStock || q.trim());
  useEffect(() => {
    if (!items.current.length) return;
    const order = gridOrder(items.current.map((x) => x.it), sort);
    const pos = new Map(order.map((it, n) => [it.i, n]));
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    let n = 0;
    for (const { el, it } of items.current) {
      const keep = gridKeep(it, f) && words.every((w) => it.name.includes(w));
      if (keep) n++;
      el.style.display = keep ? "" : "none"; // not `hidden`: the tile's own `flex` class would win over it
      el.style.order = active ? String(pos.get(it.i)) : "";
    }
    setShown(active ? n : null);
  }, [sort, f, q, active]);

  const narrowed = Number(sort !== "default") + Number(!!f.set) + Number(!!f.band) + Number(!!f.inStock);
  const fold = more ? "" : "max-md:hidden";
  return (
    <div role="group" aria-label="Sort and filter">
      <div className={`lc-row list-bar ${more ? "max-md:!static max-md:flex-wrap" : ""}`}>
        <label className={`lc-search ${more ? "max-md:basis-full" : ""}`}>
          <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-muted" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="9" r="6" /><path d="m14 14 4 4" strokeLinecap="round" /></svg>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by name" aria-label={`Filter ${total} products by name`} autoComplete="off" />
        </label>
        <button type="button" className="chip min-h-11 shrink-0 whitespace-nowrap px-4 md:hidden" aria-expanded={more} onClick={() => setMore(!more)}>
          Filters{narrowed ? ` · ${narrowed}` : ""}
        </button>
        <label className={`lc-sort ${fold}`}>
          <span className="sr-only">Sort by</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as GridSort)}>
            {GRID_SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </label>
        {sets.length > 1 && (
          <label className={`lc-sort ${fold}`}>
            <span className="sr-only">{setsLabel}</span>
            <select value={f.set ?? ""} onChange={(e) => setF({ ...f, set: e.target.value || undefined })}>
              <option value="">All {setsLabel}</option>
              {sets.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
        )}
        <label className={`lc-sort ${fold}`}>
          <span className="sr-only">Price</span>
          <select
            value={f.band ? String(PRICE_BANDS.findIndex((b) => b[0] === f.band![0])) : ""}
            onChange={(e) => setF({ ...f, band: e.target.value === "" ? null : PRICE_BANDS[Number(e.target.value)] })}
          >
            <option value="">Any price</option>
            {BAND_LABELS.map((label, i) => <option key={label} value={String(i)}>{label}</option>)}
          </select>
        </label>
        <button type="button" aria-pressed={!!f.inStock} onClick={() => setF({ ...f, inStock: f.inStock ? undefined : true })} className={`chip min-h-11 whitespace-nowrap px-4 ${fold} ${f.inStock ? "chip-on" : ""}`}>
          <span aria-hidden="true" className="lc-dot" /> In stock
        </button>
      </div>
      <div className="lc-status">
        <p className="lc-count" aria-live="polite">
          {active ? `${shown ?? 0} of ${total}` : `${total} products`}
          {active && (
            <button type="button" className="lc-clear" onClick={() => (setSort("default"), setF({}), setQ(""))}>
              Clear filters
            </button>
          )}
        </p>
        <WallView />
      </div>
    </div>
  );
}
