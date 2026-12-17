// "Chasing this card? Open the set" (owner, 2026-12-17: "Let's use the sealed lever please. Put a lot of focus on boxes and cases
// and try to make people click those buy links"). ~91% of TCGplayer commission came from sealed pages and a box order earns several
// times a single, but a card page offered no way to the set's box. A card page now shows its set's booster box and case (or, for a
// set without them, its biggest sealed products), each with a buy button, TCGplayer's first (SealedQuickBuy `paidFirst`).
// Pure: the card page passes its set's sealed list (lib/hubs.ts sealedInSet, boxes first) and each product's summary.
import type { Product } from "@/lib/site-types";

const BOX = /\b(booster box|display|case)\b/i;
const SMALL = new Set(["Booster Pack", "Sleeved Pack", "Insert", "Prerelease"]);

/** At most `max` products some store or TCGplayer sells: boxes and cases first, never single packs. */
export function openSetPicks<T extends Pick<Product, "id" | "name" | "sealedType">>(
  inSet: readonly T[],
  summary: (id: number) => { best: readonly unknown[] },
  max = 2,
): T[] {
  const sold = inSet.filter((p) => !SMALL.has(p.sealedType ?? "") && summary(p.id).best.length > 0);
  const isBox = (p: T) => p.sealedType === "Booster Box" || p.sealedType === "Case" || BOX.test(p.name);
  return [...sold.filter(isBox), ...sold.filter((p) => !isBox(p))].slice(0, max);
}
