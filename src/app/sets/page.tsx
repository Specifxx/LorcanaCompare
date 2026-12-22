import type { Metadata } from "next";
import Link from "@/components/Link";
import { SITE } from "@/site.config";
import { abs, canon } from "@/lib/site";
import { refCents, sets, summaryOf } from "@/lib/data";
import { money } from "@/lib/format";
import { fitTitle, fitDescription } from "@/lib/seo-title";
import { sealedHubs, sealedInSet } from "@/lib/hubs";
import { sourceNameServer } from "@/lib/sources";
import { checkedDay, cheapestUsStore, typeNoun } from "@/lib/type-list";
import { SETS_EXTRA_TYPE } from "@/content/type-notes";
import { JsonLd } from "@/components/JsonLd";
import type { Product } from "@/lib/site-types";

export const revalidate = 86400;
export const metadata: Metadata = {
  // "sets in order" is how people ask for this list (Rift Compare's /blog/riftbound-sets-in-order ranks for it).
  title: fitTitle([`${SITE.gameShort} Sets in Order — Release Dates & Prices`, `${SITE.gameShort} Sets in Order`]),
  description: fitDescription(`Every ${SITE.game} set in release order, newest first, with its release date, today's booster box price${SETS_EXTRA_TYPE ? `, its ${SETS_EXTRA_TYPE.label} price` : ""} and the cheapest US store in stock.`),
  ...canon("/sets"),
};

// Sealed only (2026-12-18): a set is its boxes, not a card list. A set with no sealed product 301s to /sealed, so it is not listed.
/** The set's product of one type people mean: the most valuable is a case or a collector display, so the plain name (shortest) wins. */
const ofType = (list: Product[], type: string) => list.filter((p) => p.sealedType === type).sort((a, b) => a.name.length - b.name.length)[0] ?? null;

function Price({ p }: { p: Product | null }) {
  const c = p ? refCents(p.id) : null;
  return p ? <Link className="link" href={`/card/${p.slug}`}>{c ? money(c) : "See prices"}</Link> : <>—</>;
}

export default function Sets() {
  const listed = sets().map((s) => ({ s, items: sealedInSet(s.id) })).filter((x) => x.items.length > 0);
  const out = listed.filter((x) => !x.s.upcoming);
  const next = listed.filter((x) => x.s.upcoming).at(-1)?.s;
  const day = checkedDay();
  const hubs = sealedHubs();
  return (
    <div>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: `${SITE.gameShort} sets`, numberOfItems: listed.length, itemListElement: listed.map(({ s }, i) => ({ "@type": "ListItem", position: i + 1, name: s.name, url: abs(`/sets/${s.slug}`) })) }} />
      <h1 className="list-h1 mb-6 font-display text-3xl font-black">{SITE.gameShort} sets in order</h1>
      <p data-answer="" className="-mt-3 mb-6 max-w-3xl text-sm text-muted">
        {out[0] ? `The newest ${SITE.gameShort} release is ${out[0].s.name} (${out[0].s.releasedOn}).` : ""}{next ? ` Next is ${next.name} (${next.releasedOn}).` : ""} Newest first below, with TCGplayer market prices and the cheapest US store with the booster box in stock{day ? `, checked ${day}` : ""}.
      </p>
      <div className="overflow-x-auto rounded-xl border border-ink-700/60">
        <table className="w-full text-sm">
          <thead className="bg-ink-850 text-left text-xs uppercase text-muted">
            <tr><th className="px-3 py-2">Set</th><th className="px-3 py-2">Released</th><th className="px-3 py-2">Booster box</th>{SETS_EXTRA_TYPE && <th className="px-3 py-2">{SETS_EXTRA_TYPE.label}</th>}<th className="px-3 py-2">Cheapest box, US store</th><th className="px-3 py-2 text-right">Sealed products</th></tr>
          </thead>
          <tbody>
            {listed.map(({ s, items }) => {
              const box = ofType(items, "Booster Box");
              const store = box ? cheapestUsStore(summaryOf(box.id).best) : null;
              return (
                <tr key={s.id} className="border-t border-ink-800">
                  <td className="px-3 py-2"><Link className="link" href={`/sets/${s.slug}`}>{s.name}</Link>{s.upcoming && <span className="tag ml-2">Upcoming</span>}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-muted">{s.releasedOn}</td>
                  <td className="px-3 py-2 font-semibold"><Price p={box} /></td>
                  {SETS_EXTRA_TYPE && <td className="px-3 py-2 font-semibold"><Price p={ofType(items, SETS_EXTRA_TYPE.type)} /></td>}
                  <td className="px-3 py-2 text-muted">{store ? `${money(store.cents)} at ${sourceNameServer(store)}` : "—"}</td>
                  <td className="px-3 py-2 text-right">{items.length}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <section className="mt-8">
        <h2 className="mb-3 font-display text-lg font-bold">One product type, every set in order</h2>
        <div className="flex flex-wrap gap-2">
          {hubs.map((h) => <Link key={h.slug} href={`/sealed/${h.slug}`} className="chip">{SITE.gameShort} {typeNoun(h.label)} in order</Link>)}
        </div>
      </section>
    </div>
  );
}
