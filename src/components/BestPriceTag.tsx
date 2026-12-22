"use client";
// The "Best price" tag of a row (lib/best-price.ts). Loud (a paid row is the cheapest): the existing green chip. Plain (a store that
// pays nothing): a small neutral chip, and, when the list has an eBay or TCGplayer row, an "i" that shows a one-line hint on hover,
// focus or tap. Never says another row is cheaper. `note` (lib/price-rows.ts bestNote) follows the chip where another row wins the other
// way of comparing: "Best price delivered", "Best price before shipping".
import { useState } from "react";
import type { BestTreatment } from "@/lib/best-price";

export function BestPriceTag({ treatment, note = null }: { treatment: BestTreatment; note?: string | null }) {
  const [open, setOpen] = useState(false);
  const words = note ? <span className="text-xs font-normal text-muted" data-best-note="">{note}</span> : null;
  if (treatment.loud) {
    const chip = <span className={`${words ? "" : "ml-2 "}inline-block whitespace-nowrap rounded-full bg-open-soft px-2.5 py-1 text-xs font-bold uppercase text-open`}>Best price</span>;
    return words ? <span className="ml-2 inline-flex flex-wrap items-center gap-1 align-middle">{chip}{words}</span> : chip;
  }
  return (
    <span className="ml-2 inline-flex flex-wrap items-center gap-1 align-middle" data-best-plain="">
      <span className="whitespace-nowrap rounded-full border border-line px-2.5 py-1 text-xs font-semibold uppercase text-muted">Best price</span>
      {words}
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
