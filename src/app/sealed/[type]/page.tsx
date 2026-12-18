import { fitDescription } from "@/lib/seo-title";
import { abs } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import type { Metadata } from "next";
import Link from "@/components/Link";
import { notFound } from "next/navigation";
import { SITE } from "@/site.config";
import { canon } from "@/lib/site";
import { refCents, setById } from "@/lib/data";
import { money } from "@/lib/format";
import { InlineAds } from "@/components/InlineAds";
import { adSearch, cardAds } from "@/lib/card-ads";
import { sealedHubs } from "@/lib/hubs";
import { TileGrid } from "@/components/ProductTile";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const dynamic = "force-dynamic"; // one CDN copy per URL (next.config.js CDN_PAGES), never ISR

const hub = (slug: string) => sealedHubs().find((h) => h.slug === slug) ?? null;

export function generateMetadata({ params }: { params: { type: string } }): Metadata {
  const h = hub(params.type);
  if (!h) return {};
  return {
    title: `${SITE.gameShort} ${h.label.toLowerCase()} — prices for every set`,
    description: fitDescription(`Compare prices for all ${h.items.length} ${SITE.game} ${h.label.toLowerCase()} across TCGplayer, eBay and ${SITE.stores.length} stores, newest set first.`),
    ...canon(`/sealed/${h.slug}`),
  };
}

export default function SealedHub({ params }: { params: { type: string } }) {
  const h = hub(params.type);
  if (!h) notFound();
  const items = h.items.slice().sort((a, b) => (setById(b.setId)?.releasedOn ?? "").localeCompare(setById(a.setId)?.releasedOn ?? ""));
  // Released sets only, oldest first; capped so a type with many products per set (packs) stays a readable table.
  const today = new Date().toISOString().slice(0, 10);
  const inOrder = items.filter((p) => { const d = setById(p.setId)?.releasedOn; return !!d && d <= today; }).reverse().slice(0, 60);
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ name: "Sealed", href: "/sealed" }, { name: h.label }]} />
      {items.length > 0 && (
        <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: `${SITE.gameShort} ${h.label.toLowerCase()}`, numberOfItems: items.length, itemListElement: items.slice(0, 30).map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: abs(`/card/${p.slug}`) })) }} />
      )}
      <header>
        <h1 className="list-h1 font-display text-3xl font-black">{SITE.gameShort} {h.label.toLowerCase()}</h1>
        <p className="mt-2 text-muted">{h.items.length} products, newest set first. Open any one to compare every store and eBay.</p>
      </header>
      <TileGrid items={items} controls={`sealed-${h.slug}`} />
      {/* Search Console (Lorcana, 19 Dec 2026): "lorcana troves list", "troves in order" and "all lorcana troves" rise at
          positions 3-5 on this page; searchers want the whole line in release order, which the tile grid (newest first) never
          shows. One plain table, oldest first, with each product's TCGplayer market price today. */}
      {inOrder.length > 1 && (
        <section>
          <h2 className="mb-3 font-display text-lg font-bold">Every {SITE.gameShort} {h.label.toLowerCase().replace(/s$/, "")} in release order</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-muted"><th className="py-1 pr-3">#</th><th className="py-1 pr-3">Set</th><th className="py-1 pr-3">Released</th><th className="py-1 pr-3">Product</th><th className="py-1">TCGplayer market</th></tr></thead>
              <tbody>
                {inOrder.map((p, i) => {
                  const s = setById(p.setId);
                  const c = refCents(p.id);
                  return (
                    <tr key={p.id} className="border-t border-line">
                      <td className="py-1 pr-3">{i + 1}</td>
                      <td className="py-1 pr-3">{s?.name ?? ""}</td>
                      <td className="py-1 pr-3 whitespace-nowrap">{s?.releasedOn ?? ""}</td>
                      <td className="py-1 pr-3"><Link href={`/card/${p.slug}`}>{p.name}</Link></td>
                      <td className="py-1">{c ? money(c) : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <section>
        <h2 className="mb-3 font-display text-lg font-bold">Other sealed products</h2>
        <div className="flex flex-wrap gap-2">
          {sealedHubs().filter((x) => x.slug !== h.slug).map((x) => <Link key={x.slug} href={`/sealed/${x.slug}`} className="chip">{x.label}</Link>)}
        </div>
      </section>
      {/* Ads sit below the page's own content, never above it (2026-11-19, core-update quality pass). */}
      <InlineAds page="sealed-type" />
    </div>
  );
}
