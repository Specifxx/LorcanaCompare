import Link from "@/components/Link";
import type { Product } from "@/lib/site-types";
import { imageAt } from "@/lib/image";
import { money, pct } from "@/lib/format";
import { refCents, setById, summaryOf } from "@/lib/data";
import { shapeOf } from "@/components/list/TypeArt";
import { shortName } from "@/lib/names";
import { StockPill } from "./StockPill";
import { GridControls } from "./GridControls";
import { CONTROLS_MIN } from "@/lib/grid-sort";

/**
 * A product card (the engine's ProductCard, from MTG Compare): the art on a plate, the name, the set and number, the stock pill,
 * the headline price (TCGplayer market, lib/data.ts refCents) and "Compare N prices →". A plain click opens the quick view
 * (QuickView.tsx); the link itself stays for crawlers and new tabs.
 */
export function ProductTile({ p, change }: { p: Product; change?: number | null }) {
  const ref = refCents(p.id);
  const e = summaryOf(p.id);
  const ch = change !== undefined ? change : e.change7d;
  const stores = e.inStockSources;
  const set = setById(p.setId)?.name;
  const name = shortName(p.name);
  // The tile's facts for the listing's sort and filter bar (GridControls, lib/grid-sort.ts; owner, 2026-11-23 UX review, P0 3):
  // the price shown, % under TCGplayer's market for the cheapest in-stock US store, the set's release date and name.
  const us = e.best.find((o) => o.market === "US" && o.currency === "USD" && o.inStock && !["ebay", "tcgplayer", "amazon"].includes(o.source));
  const under = ref && us && us.cents < ref ? Math.round((1 - us.cents / ref) * 100) : null;
  return (
    <Link
      href={`/card/${p.slug}`}
      data-gp={ref ?? ""}
      data-gu={under ?? ""}
      data-gn={setById(p.setId)?.releasedOn ?? ""}
      data-gs={set ?? ""}
      data-gk={stores > 0 ? "1" : "0"}
      data-qv={p.slug}
      data-qv-name={name}
      data-qv-sub={[set, p.number].filter(Boolean).join(" · ") || undefined}
      data-qv-img={p.image ? imageAt(p.image, "400w")! : undefined}
      className="group pc-link flex flex-col"
    >
      <div className={`plate pc-plate ${p.kind === "sealed" ? "aspect-square" : "aspect-[5/7]"}`} data-k={p.kind === "sealed" ? shapeOf(p.sealedType ?? "") : undefined}>
        {p.image ? (
          <img src={imageAt(p.image, "400w")!} alt={`${name} ${p.kind === "card" ? "card" : ""}`} loading="lazy" decoding="async" width={400} height={400} className="pc-img h-full w-full object-contain" />
        ) : (
          <div className="flex h-full items-center justify-center p-3 text-center text-xs text-neutral-500">No image yet</div>
        )}
      </div>
      <div className="card-body pc-body flex flex-1 flex-col gap-1">
        <p className="pc-name line-clamp-2 text-ink">{name}</p>
        <p className="pc-set truncate text-xs text-muted">{set}{p.number ? ` · ${p.number}` : ""}</p>
        <div className="pc-state mt-auto pt-1">
          <StockPill state={stores > 0 ? "open" : "soldout"} size="sm">
            {stores > 0 ? (
              <>
                In stock<span className="stock-unit"> · {stores} store{stores === 1 ? "" : "s"}</span>
              </>
            ) : (
              "Sold out"
            )}
          </StockPill>
        </div>
        <div className="pc-row flex flex-col gap-0.5">
          {/* The week's change sits beside the price it describes: on a 2-up phone card it no longer runs off the edge. */}
          <span className="flex flex-wrap items-baseline justify-between gap-x-2">
            <span className="pc-price tabular text-ink">{money(ref)}</span>
            {ch != null && <span className={`tabular text-xs font-semibold ${ch >= 0 ? "text-up" : "text-down"}`}>{pct(ch)}</span>}
          </span>
          <span className="pc-more text-xs font-semibold text-brand">Compare {e.listedSources} price{e.listedSources === 1 ? "" : "s"} →</span>
        </div>
      </div>
    </Link>
  );
}

/** `rail`: one sideways row on a phone (the home page's shelves, 2026-11-19), the usual grid from sm up. */
/** `controls`: a full listing of 8+ products gets the sort and filter bar (owner, 2026-11-23 UX review, P0 3); the server HTML keeps the page's one order. */
export function TileGrid({ items, rail, controls }: { items: Product[]; rail?: boolean; controls?: string }) {
  const bar = !!controls && !rail && items.length >= CONTROLS_MIN;
  const id = bar ? `grid-${controls}` : undefined;
  const sets = bar ? [...new Set(items.map((p) => setById(p.setId)?.name).filter((x): x is string => !!x))].sort() : [];
  return (
    <>
      {bar && <GridControls gridId={id!} total={items.length} sets={sets} />}
      <div id={id} className={`wall grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5${rail ? " phone-rail scroller" : ""}`}>
        {items.map((p) => <ProductTile key={p.id} p={p} />)}
      </div>
    </>
  );
}
