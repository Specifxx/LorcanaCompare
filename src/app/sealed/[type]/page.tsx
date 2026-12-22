import { fitDescription } from "@/lib/seo-title";
import { abs } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import type { Metadata } from "next";
import Link from "@/components/Link";
import { notFound } from "next/navigation";
import { SITE } from "@/site.config";
import { canon } from "@/lib/site";
import { setById } from "@/lib/data";
import { InlineAds } from "@/components/InlineAds";
import { adSearch, cardAds } from "@/lib/card-ads";
import { sealedHubs } from "@/lib/hubs";
import { checkedDay, typeAnswer, typeFaq, typeNoun, typeRows } from "@/lib/type-list";
import { TYPE_NOTES } from "@/content/type-notes";
import { TypeFaq, TypeInOrder } from "@/components/TypeList";
import { TileGrid } from "@/components/ProductTile";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const dynamic = "force-dynamic"; // one CDN copy per URL (next.config.js CDN_PAGES), never ISR

const hub = (slug: string) => sealedHubs().find((h) => h.slug === slug) ?? null;

export function generateMetadata({ params }: { params: { type: string } }): Metadata {
  const h = hub(params.type);
  if (!h) return {};
  return {
    title: `${SITE.gameShort} ${h.label.toLowerCase()} — prices for every set`,
    description: fitDescription(`All ${h.items.length} ${SITE.game} ${typeNoun(h.label)} in release order: the cheapest US store in stock today${TYPE_NOTES[h.slug] ? ", MSRP" : ""} and TCGplayer market price for each, updated daily.`),
    ...canon(`/sealed/${h.slug}`),
  };
}

export default function SealedHub({ params }: { params: { type: string } }) {
  const h = hub(params.type);
  if (!h) notFound();
  const items = h.items.slice().sort((a, b) => (setById(b.setId)?.releasedOn ?? "").localeCompare(setById(a.setId)?.releasedOn ?? ""));
  // The list searchers ask for ("lorcana troves in order"), with today's prices; a type with many products per set keeps it under the tiles.
  const rows = typeRows(items, new Date().toISOString().slice(0, 10));
  const day = checkedDay();
  const list = rows.length > 1 ? <TypeInOrder hub={h} rows={rows.slice(-60)} /> : null;
  const listFirst = rows.length <= 20;
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ name: "Sealed", href: "/sealed" }, { name: h.label }]} />
      {items.length > 0 && (
        <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: `${SITE.gameShort} ${h.label.toLowerCase()}`, numberOfItems: items.length, itemListElement: items.slice(0, 30).map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: abs(`/card/${p.slug}`) })) }} />
      )}
      <header>
        <h1 className="list-h1 font-display text-3xl font-black">{SITE.gameShort} {h.label.toLowerCase()}</h1>
        <p data-answer="" className="mt-2 max-w-3xl text-muted">{typeAnswer(h, rows, day)}</p>
      </header>
      {listFirst && list}
      <TileGrid items={items} controls={`sealed-${h.slug}`} />
      {!listFirst && list}
      <TypeFaq hub={h} faq={typeFaq(h, rows, day)} />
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
