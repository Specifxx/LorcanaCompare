// Price sanity for the rows the import builds itself (TCGplayer and eBay).
// Store rows are checked as they match (scripts/import-all.ts, step 1); these
// two were trusted as they came, and showed a US$1.00 TCGplayer "low" on a
// US$150 booster box and a booster-box listing as a booster pack on eBay.

/** TCGplayer's "low" is its single cheapest listing, junk included. Under half
 *  the market price it is a mislisting or a damaged copy, not a price anyone
 *  can count on: show the market price instead. Below US$3 (the store rule's
 *  floor) a cent-level low is normal and stays. */
export function tcgplayerOfferCents(lows: number[], ref: number | null | undefined): number | null {
  const low = lows.length ? Math.min(...lows) : null;
  if (low == null) return ref ?? null;
  if (ref != null && ref >= 300 && low < ref * 0.5) return ref;
  return low;
}

/** The USD price an eBay row is judged against: TCGplayer's reference, or for a
 *  product TCGplayer doesn't price yet (a launch-week pack) the cheapest
 *  in-stock store price. Null means nothing to judge by. */
export function ebayReferenceUsd(ref: number | null | undefined, storeUsd: number[]): number | null {
  if (ref != null) return ref;
  return storeUsd.length ? Math.min(...storeUsd) : null;
}

/** An eBay row is shown only against a reference, and only within a quarter to
 *  four times it (the store rule): outside that it is another product. */
export function ebayTrusted(usd: number, reference: number | null): boolean {
  return reference != null && usd >= reference * 0.25 && usd <= reference * 4;
}

const words = (s: string): string[] => s.toLowerCase().match(/[a-z0-9]+/g) ?? [];

/** The single decks a display is made of: TCGplayer names the display like the deck plus "Display" ("Starter Deck 09:
 *  Destiny Ignition Display"), or like the decks without what stands in their brackets ("… Starter Deck (Amber &
 *  Emerald)"). Display id -> the decks' ids; a display with no such sibling is left out. */
export function displayUnits(products: { id: number; setId: number; name: string; kind: string }[]): Map<number, number[]> {
  const byName = new Map<string, number[]>();
  const add = (key: string, id: number) => byName.set(key, [...(byName.get(key) ?? []), id]);
  const sealed = products.filter((p) => p.kind === "sealed");
  for (const p of sealed) {
    const full = words(p.name).join(" ");
    const plain = words(p.name.replace(/\([^)]*\)/g, " ")).join(" ");
    add(`${p.setId}|${full}`, p.id);
    if (plain !== full) add(`${p.setId}|${plain}`, p.id);
  }
  const out = new Map<number, number[]>();
  for (const p of sealed) {
    const all = words(p.name);
    if (!all.includes("display") || all.includes("case")) continue;
    const units = byName.get(`${p.setId}|${all.filter((w) => w !== "display").join(" ")}`)?.filter((id) => id !== p.id);
    if (units?.length) out.set(p.id, units);
  }
  return out;
}

/** "Gundam TCG | Starter Deck Display ST 09 Destiny Ignition" at EUR 39.90 is one deck: a display holds six or more. A price
 *  at most 1.5 times the dearest of its decks, and under half the display's own market price where it has one, is one
 *  deck's (YGO Compare's rule of 2026-11-28, here since 2026-12-22). It can only refuse. */
export function pricedAsOneUnit(usd: number, displayRef: number | null | undefined, unitRefs: (number | null | undefined)[]): boolean {
  const unit = Math.max(0, ...unitRefs.map((r) => r ?? 0));
  return unit > 0 && usd <= unit * 1.5 && (displayRef == null || usd < displayRef * 0.5);
}
