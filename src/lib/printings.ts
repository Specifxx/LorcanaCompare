// Every printing of one card (2026-12-01, page scorecard Job D): Gundam's card pages hold ~1-2.5K characters, and the
// scorecard's fix list is all multi-printing cards (Gundam Bael R/LR+/LR++). A short table of the sibling printings
// answers the buyer's next question ("which one is the chase?") from real catalogue prices and links each page.

export type PrintingSource = { slug: string; name: string; kind: "card" | "sealed"; number: string | null; rarity: string | null; setId: number };
export type PrintingRow = { slug: string; label: string; rarity: string | null; number: string | null; setId: number; cents: number | null };

/** "Gundam Bael (LR+)" → "gundam bael": the card's name without its rarity bracket, lower-cased. */
export const printingKey = (name: string): string => name.replace(/\s*\([^)]*\)\s*$/, "").trim().toLowerCase();

/** The other printings of a card, dearest first (placeholder $999+ "market" prices go last), at most `limit`. Cards only. */
export function otherPrintings(
  p: PrintingSource,
  all: PrintingSource[],
  centsOf: (id: string) => number | null,
  limit = 8,
): PrintingRow[] {
  if (p.kind !== "card") return [];
  const key = printingKey(p.name);
  if (!key) return [];
  const rows = all
    .filter((x) => x.kind === "card" && x.slug !== p.slug && printingKey(x.name) === key)
    .map((x) => ({ slug: x.slug, label: x.name, rarity: x.rarity, number: x.number, setId: x.setId, cents: centsOf(x.slug) }));
  const real = (c: number | null) => (c != null && c < 99900 ? c : -1);
  return rows.sort((a, b) => real(b.cents) - real(a.cents)).slice(0, limit);
}
