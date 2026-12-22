// The shops a visitor cannot order from (2026-12-22): their own pages say "no online orders" or "in-store pickup only", while their feeds
// still say in stock. DexCompare's and MTG Compare's price runs open a page of every shop they read and publish the ones that say so
// (data/public/closed-shops.json: shop key -> when its pages last said it). This import reads those lists instead of asking the shops
// again, as TCG Prices, WargameCompare and OP Compare do. By host, because a shop's key differs between sites. RiftCompare's daily list adds
// the shops neither of them reads. An entry over 72 hours old is forgotten, and a list that cannot be read closes nobody.
import { hostOf } from "@/lib/denylist";
import type { Offer } from "@/lib/site-types";

const RAW = "https://raw.githubusercontent.com/Specifxx";
const SISTERS = [`${RAW}/CompareEmpire/main/apps/dexcompare-sealed`, `${RAW}/mtgcompare/main`];
/** Made once a day from the home page and shipping policy of every shop on every card site (TCGEmpire scripts/closed-shops.ts): host -> when
 *  the shop's own words last said it, and what it posts all the same. */
const DAILY = `${RAW}/TCGEmpire/closed-shops/closed-shops.json`;
const MAX_AGE_MS = 72 * 3_600_000;

async function readJson(url: string): Promise<unknown> {
  const r = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  return r.ok ? r.json() : null;
}

/** The hosts of the shops that take no online order or post no sealed product, from both sisters' lists and the daily one. */
export async function loadClosedShops(now = new Date(), read: (url: string) => Promise<unknown> = readJson): Promise<Set<string>> {
  const out = new Set<string>();
  for (const root of SISTERS) {
    try {
      const closed = (await read(`${root}/data/public/closed-shops.json`)) as Record<string, string> | null;
      if (!closed) continue;
      const stores = (await read(`${root}/src/data/stores.json`)) as { key: string; base: string }[] | null;
      const base = new Map((stores ?? []).map((s) => [s.key, s.base]));
      for (const [key, at] of Object.entries(closed)) {
        const host = hostOf(base.get(key) ?? "");
        if (host && now.getTime() - Date.parse(at) <= MAX_AGE_MS) out.add(host);
      }
    } catch {
      /* that sister's list cannot be read: its shops are believed today */
    }
  }
  try {
    const daily = (await read(DAILY)) as { shops?: Record<string, { at: string; posts?: string[] }> } | null;
    for (const [host, s] of Object.entries(daily?.shops ?? {}))
      if (now.getTime() - Date.parse(s.at) <= MAX_AGE_MS && !s.posts?.includes("sealed")) out.add(host);
  } catch {
    /* the same */
  }
  return out;
}

/** Writes every row of those shops as sold out, rows kept from an earlier run included: their feeds say "in stock" all the same. Returns
 *  the keys of the shops of ours on the list. */
export function sellOutClosedShops(offers: Iterable<Offer[]>, stores: readonly { key: string; base: string }[], closed: ReadonlySet<string>): string[] {
  const keys = new Set(stores.filter((s) => closed.has(hostOf(s.base))).map((s) => s.key));
  if (keys.size) for (const rows of offers) for (const o of rows) if (keys.has(o.source)) o.inStock = false;
  return [...keys].sort();
}
