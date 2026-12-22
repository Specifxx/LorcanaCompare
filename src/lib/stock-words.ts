// What a page may call "in stock". A row's `inStock` flag means the store takes the order today, and that includes a pre-order: lib/data.ts marks every
// store row of a set that isn't out yet as one, and some stores take pre-orders for a restock. The rule is TCG Prices' (its lib/product-page.ts).
import type { Offer } from "./site-types";

const NOT_A_STORE = new Set(["ebay", "tcgplayer", "amazon"]);

/** A product's rows as its page shows them: before release a marketplace listing is a pre-order too, like the stores'. */
export function productOffers(offers: Offer[], upcoming: boolean): Offer[] {
  return upcoming ? offers.map((o) => (o.inStock && !o.preorder ? { ...o, preorder: true } : o)) : offers;
}

/** Stores that have it, and stores that only take pre-orders, each store once. */
export function storeCounts(offers: readonly Offer[]): { available: number; preorders: number } {
  const open = offers.filter((o) => o.inStock && !o.stale && !NOT_A_STORE.has(o.source));
  const have = new Set(open.filter((o) => !o.preorder).map((o) => o.source));
  const pre = new Set(open.filter((o) => o.preorder && !have.has(o.source)).map((o) => o.source));
  return { available: have.size, preorders: pre.size };
}

const listings = (n: number, what: string) => `${n} ${what} listing${n === 1 ? "" : "s"}`;

/** "19 in-stock listings and 2 pre-order listings worldwide". */
export function listingWords(offers: readonly Offer[]): string {
  const open = offers.filter((o) => o.inStock);
  const pre = open.filter((o) => o.preorder).length;
  const parts = [open.length > pre ? listings(open.length - pre, "in-stock") : "", pre ? listings(pre, "pre-order") : ""].filter(Boolean);
  return parts.length ? `${parts.join(" and ")} worldwide` : "No in-stock listings right now";
}

/** The offers behind a page's Product markup: what ships now, or the pre-orders when nothing does. A cheaper pre-order never sets an in-stock price. */
export function markupOffers(offers: readonly Offer[]): { offers: Offer[]; availability: string } {
  const open = offers.filter((o) => o.inStock && o.currency === "USD");
  const now = open.filter((o) => !o.preorder);
  return now.length ? { offers: now, availability: "https://schema.org/InStock" } : { offers: open, availability: "https://schema.org/PreOrder" };
}
