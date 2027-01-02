// List prices beside today's prices, for the MSRP guide (src/content/blog/msrp.ts). The same file on the card sites that carry the guide;
// each site's own list prices are in src/content/msrp.ts. A list price is only ever one somebody PUBLISHED, with its source; a figure we worked
// out ourselves (packs in the box times the pack's list price) says so with a star. US dollars against US shops only, never converted.
// eBay, TCGplayer and Amazon are left out, no shop is named, and a product nobody has in stock says so.
import { priceOf, productById } from "./data";
import { escapeHtml } from "./html";
import { money } from "./format";
import { shortName } from "./names";
import { MSRP, type ListPrice } from "../content/msrp";

const NOT_STORE = new Set(["tcgplayer", "ebay", "amazon"]);

export interface MsrpRow extends ListPrice {
  name: string;
  slug: string;
  /** The lowest in-stock US shop price, in cents; null when no US shop we read has it. */
  low: number | null;
  stores: number;
}

/** One group's products that are still in the catalogue, in the order the content file gives them. */
export function msrpRows(group: string): MsrpRow[] {
  return MSRP.filter((m) => m.group === group).flatMap((m) => {
    const p = productById(m.id);
    if (!p) return [];
    const offers = priceOf(m.id).offers.filter((o) => o.market === "US" && o.currency === "USD" && o.inStock && !o.stale && o.cents > 0 && !NOT_STORE.has(o.source));
    return [{ ...m, name: shortName(p.name), slug: p.slug, low: offers.length ? Math.min(...offers.map((o) => o.cents)) : null, stores: new Set(offers.map((o) => o.source)).size }];
  });
}

export function againstMsrp(low: number, msrp: number): string {
  const d = Math.round((low / msrp - 1) * 100);
  return d === 0 ? "At MSRP" : d < 0 ? `${-d}% under` : `${d}% over`;
}

export function msrpTable(group: string): string {
  const rows = msrpRows(group);
  if (!rows.length) return "";
  const tr = rows
    .map(
      (r) =>
        `<tr><td>${escapeHtml(r.name)}</td><td><b>${money(r.cents)}</b>${r.worked ? "*" : ""}</td><td>${r.low != null ? `${money(r.low)}<br />${againstMsrp(r.low, r.cents)}` : "No US store today"}</td><td>${r.stores || "—"}</td><td><a href="/card/${r.slug}">link</a></td></tr>`,
    )
    .join("");
  return `<table><thead><tr><th>Product</th><th>MSRP (US$)</th><th>In stock from</th><th>US stores</th><th>All prices</th></tr></thead><tbody>${tr}</tbody></table>`;
}

/** "4 of the 6 in stock at a US store today are at or under MSRP": a count, so the sentence is true on any day. */
export function msrpCount(group: string): string {
  const rows = msrpRows(group);
  const stocked = rows.filter((r) => r.low != null);
  if (!stocked.length) return "no US store we read has one in stock today";
  const fair = stocked.filter((r) => Math.round((r.low! / r.cents - 1) * 100) <= 0).length;
  return `${fair} of the ${stocked.length} in stock at a US store today ${fair === 1 ? "is" : "are"} at or under MSRP`;
}
