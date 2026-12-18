"use client";
// The "Best price" tag of a row (lib/best-price.ts). Loud (a paid row is the cheapest): the existing green chip. Plain (a store that
// pays nothing): a small neutral chip, and, when the list has an eBay or TCGplayer row, an "i" that shows a one-line hint on hover,
// focus or tap. Never says another row is cheaper.
import { useState } from "react";
import type { BestTreatment } from "@/lib/best-price";

export function BestPriceTag({ treatment }: { treatment: BestTreatment }) {
  const [open, setOpen] = useState(false);
  if (treatment.loud) return <span className="ml-2 inline-block whitespace-nowrap rounded-full bg-open-soft px-2.5 py-1 text-xs font-bold uppercase text-open">Best price</span>;
  return (
    <span className="ml-2 inline-flex flex-wrap items-center gap-1 align-middle" data-best-plain="">
      <span className="whitespace-nowrap rounded-full border border-line px-2.5 py-1 text-xs font-semibold uppercase text-muted">Best price</span>
      {treatment.hint && (
        <>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={treatment.hint}
            aria-expanded={open}
            title={treatment.hint}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line text-xs font-semibold italic leading-none text-muted hover:text-ink"
          >
            i
          </button>
          {open && <span className="basis-full text-xs font-normal normal-case text-muted">{treatment.hint}</span>}
        </>
      )}
    </span>
  );
}
