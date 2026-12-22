import Link from "@/components/Link";
import { JsonLd } from "@/components/JsonLd";
import { SITE } from "@/site.config";
import { money } from "@/lib/format";
import { shortName } from "@/lib/names";
import { sourceNameServer } from "@/lib/sources";
import { typeNoun, type TypeRow } from "@/lib/type-list";
import type { Hub } from "@/lib/hubs";

/** Every product of one sealed type, oldest set first, with today's prices (lib/type-list.ts). */
export function TypeInOrder({ hub, rows }: { hub: Hub; rows: TypeRow[] }) {
  return (
    <section>
      <h2 className="mb-3 font-display text-lg font-bold">All {SITE.gameShort} {typeNoun(hub.label)} in release order</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-muted"><th className="py-1 pr-3">#</th><th className="py-1 pr-3">Product</th><th className="py-1 pr-3">TCGplayer market</th><th className="py-1 pr-3">Cheapest US store</th><th className="py-1">Released</th></tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.product.id} className="border-t border-line">
                <td className="py-1 pr-3">{i + 1}</td>
                <td className="py-1 pr-3"><Link className="link" href={`/card/${r.product.slug}`}>{shortName(r.product.name)}</Link></td>
                <td className="py-1 pr-3">{r.marketCents ? money(r.marketCents) : "—"}</td>
                <td className="py-1 pr-3">{r.store ? `${money(r.store.cents)} at ${sourceNameServer(r.store)}` : "—"}</td>
                <td className="whitespace-nowrap py-1">{r.releasedOn}{r.upcoming ? " (pre-order)" : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function TypeFaq({ hub, faq }: { hub: Hub; faq: { q: string; a: string }[] }) {
  if (!faq.length) return null;
  return (
    <section className="max-w-3xl">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />
      <h2 className="mb-3 font-display text-lg font-bold">{SITE.gameShort} {typeNoun(hub.label)}: questions</h2>
      {faq.map((f) => (
        <div key={f.q} className="border-b border-line py-3"><h3 className="font-medium">{f.q}</h3><p className="mt-1 text-sm text-muted">{f.a}</p></div>
      ))}
    </section>
  );
}
