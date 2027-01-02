import { RegionLine } from "@/components/RegionLine";
import { TitleAds } from "@/components/TitleAds";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE } from "@/site.config";
import { canon } from "@/lib/site";
import { refCents } from "@/lib/data";
import { money } from "@/lib/format";
import { rarityHubs } from "@/lib/hubs";
import { ChipList } from "@/components/ChipList";
import { TileGrid } from "@/components/ProductTile";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { shortName } from "@/lib/names";
import { fitTitle, fitDescription } from "@/lib/seo-title";
import { rarityHubSnippet } from "@/lib/hub-snippet";

export const dynamic = "force-dynamic"; // one CDN copy per URL (next.config.js CDN_PAGES), never ISR

const hub = (slug: string) => rarityHubs().find((h) => h.slug === slug) ?? null;

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const h = hub(params.slug);
  if (!h) return {};
  // Price-led (page scorecard 23 Nov: /cards/rarity/lr-plus-plus, 14 impressions at 10.9, none clicked); lib/hub-snippet.ts.
  const s = rarityHubSnippet(SITE.game, SITE.gameShort, h.label, h.items.map((p) => ({ name: shortName(p.name), cents: refCents(p.id) })));
  return {
    title: fitTitle(s.titles),
    description: fitDescription(s.description),
    ...canon(`/cards/rarity/${h.slug}`),
  };
}

export default function RarityHub({ params }: { params: { slug: string } }) {
  const h = hub(params.slug);
  if (!h) notFound();
  const priced = h.items.filter((p) => refCents(p.id) != null);
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ name: "Cards", href: "/cards" }, { name: h.label }]} />
      <header>
        <h1 className="font-display text-3xl font-black">{h.label} {SITE.gameShort} card prices</h1>
        <p className="mt-2 text-muted">{h.items.length} {h.label} cards{priced.length ? `, from ${money(refCents(priced[priced.length - 1].id))} to ${money(refCents(priced[0].id))}` : ""}. Open any card to compare every store.</p>
        <RegionLine />
        <TitleAds />
      </header>
      <TileGrid items={h.items.slice(0, 120)} controls="rarity" />
      <section>
        <h2 className="mb-3 font-display text-lg font-bold">Other rarities</h2>
        <ChipList items={rarityHubs().filter((x) => x.slug !== h.slug).map((x) => ({ key: x.slug, href: `/cards/rarity/${x.slug}`, label: x.label }))} more="rarities" />
      </section>
    </div>
  );
}
