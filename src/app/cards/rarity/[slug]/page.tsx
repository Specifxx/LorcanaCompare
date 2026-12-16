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
import { fitDescription, fitTitle } from "@/lib/seo-title";

export const dynamic = "force-dynamic"; // one CDN copy per URL (next.config.js CDN_PAGES), never ISR

const hub = (slug: string) => rarityHubs().find((h) => h.slug === slug) ?? null;

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const h = hub(params.slug);
  if (!h) return {};
  const prices = h.items.map(p => refCents(p.id)).filter((v): v is number => v != null && v > 0);
  const title = `${SITE.gameShort} ${h.label} card prices`;
  const range = prices.length > 1 ? ` TCGplayer market values range from ${money(Math.min(...prices))} to ${money(Math.max(...prices))}.` : "";
  return {
    title: fitTitle([`${title} – ${h.items.length} cards`, title]),
    description: fitDescription(`Compare ${h.items.length} ${h.label} ${SITE.game} cards.${range} Filter by set, price and stock.`),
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
        <h1 className="page-title">{h.label} {SITE.gameShort} card prices</h1>
        <p className="page-lede">{h.items.length} {h.label} cards{priced.length ? `, from ${money(refCents(priced[priced.length - 1].id))} to ${money(refCents(priced[0].id))}` : ""}. Open a card to compare store offers.</p>
      </header>
      <TileGrid items={h.items} controls="rarity" />
      <section>
        <h2 className="mb-3 sec-title">Other rarities</h2>
        <ChipList items={rarityHubs().filter((x) => x.slug !== h.slug).map((x) => ({ key: x.slug, href: `/cards/rarity/${x.slug}`, label: x.label }))} more="rarities" />
      </section>
    </div>
  );
}
