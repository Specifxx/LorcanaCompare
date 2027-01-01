// The list searchers ask a type page for ("lorcana troves in order", "all lorcana troves", "troves msrp", "where to buy"):
// every product of one sealed type in release order with today's price, and the questions answered from the same rows.
// Game-agnostic; a type's sourced facts (its MSRP) live in src/content/type-notes.ts. DECISIONS.md, 2026-12-22.
import { SITE } from "@/site.config";
import { TYPE_NOTES } from "@/content/type-notes";
import { meta, refCents, setById, summaryOf } from "@/lib/data";
import type { Hub } from "@/lib/hubs";
import { money } from "@/lib/format";
import { shortName } from "@/lib/names";
import type { Offer, Product } from "@/lib/site-types";

export interface TypeRow { product: Product; set: string; releasedOn: string; upcoming: boolean; marketCents: number | null; store: Offer | null }

/** The cheapest in-stock US store: never eBay or Amazon (paid rows are never "the cheapest"); TCGplayer has its own column. */
export function cheapestUsStore(best: readonly Offer[]): Offer | null {
  return best
    .filter((o) => o.market === "US" && o.currency === "USD" && o.inStock && !o.stale && !["ebay", "amazon", "tcgplayer"].includes(o.source))
    .sort((a, b) => a.cents - b.cents)[0] ?? null;
}

/** Oldest set first; a product whose set has no date is left out. */
export function typeRows(items: readonly Product[], today: string): TypeRow[] {
  return items
    .flatMap((product) => {
      const s = setById(product.setId);
      if (!s?.releasedOn) return [];
      return [{ product, set: s.name, releasedOn: s.releasedOn, upcoming: s.releasedOn > today, marketCents: refCents(product.id), store: cheapestUsStore(summaryOf(product.id).best) }];
    })
    .sort((a, b) => a.releasedOn.localeCompare(b.releasedOn) || a.product.name.localeCompare(b.product.name));
}

/** "booster boxes", but "Illumineer's Troves" keeps its capitals: a label with a capital inside is a product's own name. */
export const typeNoun = (label: string) => (/ [A-Z]/.test(label) ? label : label.toLowerCase());

/** A type with a published MSRP is searched for by it ("lorcana troves in order", "illumineers trove msrp"), so its title says so. */
export const typeTitle = (hub: Pick<Hub, "slug" | "label">) =>
  TYPE_NOTES[hub.slug] ? `${SITE.gameShort} ${typeNoun(hub.label)} in order: MSRP and prices` : `${SITE.gameShort} ${hub.label.toLowerCase()} — prices for every set`;

/** "22 December 2026", the day the prices were read. */
export function checkedDay(): string | null {
  const at = meta()?.updatedAt;
  return at ? new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : null;
}

const bySale = (rows: readonly TypeRow[]) => rows.filter((r) => r.store && !r.upcoming).sort((a, b) => a.store!.cents - b.store!.cents);

/** One dated sentence that names the product, the price and the store. */
export function typeAnswer(hub: Hub, rows: readonly TypeRow[], day: string | null): string {
  const out = rows.filter((r) => !r.upcoming).length;
  const next = rows.length - out;
  const noun = typeNoun(hub.label);
  const count = `${SITE.gameShort} ${noun} in release order: ${out} released${next ? ` and ${next} on pre-order` : ""}.`;
  const best = bySale(rows)[0];
  const note = TYPE_NOTES[hub.slug];
  const msrp = note ? ` MSRP is ${money(note.msrpCents)} (${note.msrpSource}).` : "";
  return best ? `${count}${msrp} The cheapest in stock in the US${day ? ` (checked ${day})` : ""} is ${shortName(best.product.name)}: ${money(best.store!.cents)}.` : `${count}${msrp}`;
}

export function typeFaq(hub: Hub, rows: readonly TypeRow[], day: string | null): { q: string; a: string }[] {
  const noun = typeNoun(hub.label);
  const out = rows.filter((r) => !r.upcoming);
  const next = rows.filter((r) => r.upcoming);
  if (out.length < 2) return [];
  const note = TYPE_NOTES[hub.slug];
  const on = day ? ` (checked ${day})` : "";
  // A count or a "worth the most" is only true for a type with one product per set (boxes, Troves), never packs with art bundles.
  const oneEach = new Set(out.map((r) => r.set)).size === out.length;
  const faq: { q: string; a: string }[] = [];
  if (oneEach) faq.push({
    q: `How many ${SITE.gameShort} ${noun} are there?`,
    a: `${out.length} released so far, from ${out[0].set} (${out[0].releasedOn}) to ${out[out.length - 1].set} (${out[out.length - 1].releasedOn}).${next.length ? ` On pre-order: ${[...new Set(next.map((r) => `${r.set} (${r.releasedOn})`))].join(", ")}.` : ""}`,
  });
  if (note) faq.push(...note.faq);
  const cheap = bySale(rows).slice(0, 3);
  if (cheap.length) faq.push({
    q: `Where can I buy ${SITE.gameShort} ${noun}?`,
    a: `The cheapest in stock at US stores today${on}: ${cheap.map((r) => `${shortName(r.product.name)}, ${money(r.store!.cents)}`).join("; ")}. Open any product to compare every store in your country. Shipping is added at the store's checkout.`,
  });
  const dear = out.filter((r) => r.marketCents).sort((a, b) => b.marketCents! - a.marketCents!)[0];
  if (dear && oneEach) faq.push({ q: `Which of the ${SITE.gameShort} ${noun} is worth the most?`, a: `${shortName(dear.product.name)}, at ${money(dear.marketCents!)} on TCGplayer's market price${on}.` });
  return faq;
}
