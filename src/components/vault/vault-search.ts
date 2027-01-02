// What the collection's own search can add (VaultBoard.tsx AddBox): the site's product search, each hit at the lowest price this page values it
// by, in the visitor's market, or in the first market that has it when theirs does not.
import { CURRENCY, type Market } from "@/lib/site-types";
import type { PriceFile } from "@/lib/vault";
import type { AddHit } from "./VaultBoard";

type Found = { hits?: { href: string; name: string; set?: string; image: string | null }[] };

export async function searchToAdd(q: string, market: Market, file: PriceFile | null): Promise<AddHit[]> {
  const r = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=12`, { credentials: "omit" });
  if (!r.ok) throw new Error(String(r.status));
  const by = new Map((file?.products ?? []).map((p) => [p.u, p]));
  return (((await r.json()) as Found).hits ?? []).flatMap((h) => {
    const p = by.get(h.href);
    if (!p) return [];
    const m = p.prices?.[market] ? market : ((Object.keys(p.prices ?? {})[0] as Market | undefined) ?? market);
    return [{ id: p.id, name: h.name, href: h.href, image: h.image, market: m, currency: CURRENCY[m], addedCents: p.prices?.[m]?.cents ?? 0, sub: [h.set, `${m} stores`].filter(Boolean).join(" · ") }];
  });
}
