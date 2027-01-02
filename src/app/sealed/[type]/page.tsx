import { RegionLine } from "@/components/RegionLine";
import { TitleAds } from "@/components/TitleAds";
import { MoreRow } from "@/components/MoreRow";
import { fitDescription } from "@/lib/seo-title";
import { abs } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import type { Metadata } from "next";
import Link from "@/components/Link";
import { notFound } from "next/navigation";
import { SITE } from "@/site.config";
import { canon } from "@/lib/site";
import { setById, summaryOf } from "@/lib/data";
import { adSearch, cardAds } from "@/lib/card-ads";
import { sealedHubs } from "@/lib/hubs";
import { checkedDay, typeAnswer, typeFaq, typeNoun, typeRows, typeTitle } from "@/lib/type-list";
import { TYPE_NOTES } from "@/content/type-notes";
import { TypeFaq, TypeInOrder } from "@/components/TypeList";
import { PageFan } from "@/components/list/PageFan";
import { TypeArt } from "@/components/list/TypeArt";
import { TileGrid } from "@/components/ProductTile";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SealedQuickBuy } from "@/components/SealedQuickBuy";
import { ebayButtonOf, popularCases } from "@/lib/case-list";
import { shortName } from "@/lib/names";
import { imageAt } from "@/lib/image";

export const dynamic = "force-dynamic"; // one CDN copy per URL (next.config.js CDN_PAGES), never ISR

const hub = (slug: string) => sealedHubs().find((h) => h.slug === slug) ?? null;

export function generateMetadata({ params }: { params: { type: string } }): Metadata {
  const h = hub(params.type);
  if (!h) return {};
  return {
    title: typeTitle(h),
    description: fitDescription(`All ${h.items.length} ${SITE.game} ${typeNoun(h.label)} in release order: the cheapest US store in stock today${TYPE_NOTES[h.slug] ? ", MSRP" : ""} and TCGplayer market price for each, updated daily.`),
    ...canon(`/sealed/${h.slug}`),
  };
}

export default function SealedHub({ params }: { params: { type: string } }) {
  const h = hub(params.type);
  if (!h) notFound();
  const items = h.items.slice().sort((a, b) => (setById(b.setId)?.releasedOn ?? "").localeCompare(setById(a.setId)?.releasedOn ?? ""));
  // The list searchers ask for ("lorcana troves in order"), with today's prices, under the tiles.
  const rows = typeRows(items, new Date().toISOString().slice(0, 10));
  const day = checkedDay();
  const list = rows.length > 1 ? <TypeInOrder hub={h} rows={rows.slice(-60)} /> : null;
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ name: "Sealed", href: "/sealed" }, { name: h.label }]} />
      {items.length > 0 && (
        <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: `${SITE.gameShort} ${h.label.toLowerCase()}`, numberOfItems: items.length, itemListElement: items.slice(0, 30).map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: abs(`/card/${p.slug}`) })) }} />
      )}
      <header className="page-fan-host list-head">
        <PageFan srcs={items.map((p) => p.image)} />
        <h1 className="list-h1 font-display text-3xl font-black">{SITE.gameShort} {h.label.toLowerCase()}</h1>
        <p data-answer="" className="mt-2 max-w-3xl text-muted">{typeAnswer(h, rows, day)}</p>
        <RegionLine />
        <TitleAds />
      </header>
      <section>
        <h2 className="sr-only">Other sealed products</h2>
        <MoreRow>
          <ul className="scroller type-row">
            <li><Link href="/sealed" className="type-pill"><TypeArt />All sealed</Link></li>
            {sealedHubs().filter((x) => x.slug !== h.slug).map((x) => <li key={x.slug}><Link href={`/sealed/${x.slug}`} className="type-pill"><TypeArt type={x.slug} />{x.label}</Link></li>)}
          </ul>
        </MoreRow>
      </section>
      {/* The big ticket cases with their buy buttons before the list (owner, 2026-12-31). */}
      {h.slug === "case" && <SealedQuickBuy title="Popular cases to buy today" from="big_cases" items={popularCases(8).map((p) => ({ id: p.id, slug: p.slug, name: shortName(p.name), image: imageAt(p.image, "200w"), best: summaryOf(p.id).best, stores: summaryOf(p.id).listedSources, ebay: ebayButtonOf(p) }))} />}
      <TileGrid items={items} controls={`sealed-${h.slug}`} />
      {list}
      <TypeFaq hub={h} faq={typeFaq(h, rows, day)} />
      {/* Ads sit below the page's own content, never above it (2026-11-19, core-update quality pass). */}
    </div>
  );
}
