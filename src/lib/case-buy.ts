// "Buy the case" (owner, 2026-12-31: "More booster boxes and cases need buy click links pls … Cases first as well"): what the block above
// a box's prices needs (components/CaseBuy.tsx). The SAME set's case only (lib/case-link.ts); TCGplayer's price only while it has the case
// in stock; eBay's from the import, never a new call. "≈ $Y a box" only when the case's own title states its count (lib/sealed-rank.ts).
import { caseFor } from "./case-link";
import { productsInSet, refCents, summaryOf } from "./data";
import { heldEbay, type HeldEbay } from "./ebay-turn";
import { shortName } from "./names";
import { caseMaths } from "./sealed-rank";
import type { Product } from "./site-types";

export interface CaseBuyData {
  id: number;
  slug: string;
  name: string;
  /** TCGplayer's own listing, US$; null when it has none in stock. */
  tcg: { url: string; cents: number } | null;
  eb?: HeldEbay;
  /** TCGplayer's price for one box of the case, US$ cents; null when the title states no count. */
  perBox: number | null;
}

export function caseBuyFor(p: Product): CaseBuyData | null {
  if (p.kind !== "sealed") return null;
  const kase = caseFor(p, productsInSet(p.setId), (id) => (refCents(id) ?? 0) > 0 || summaryOf(id).inStockSources > 0);
  if (!kase) return null;
  const s = summaryOf(kase.id);
  const t = s.best.find((o) => o.source === "tcgplayer" && o.inStock && o.cents > 0) ?? null;
  return {
    id: kase.id,
    slug: kase.slug,
    name: shortName(kase.name),
    tcg: t ? { url: t.url, cents: t.cents } : null,
    eb: heldEbay(s.ebay),
    perBox: (t && caseMaths({ priceCents: null }, { priceCents: t.cents, title: kase.name })?.perBoxCents) || null,
  };
}
