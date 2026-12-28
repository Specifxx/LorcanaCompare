import { MoreRow } from "@/components/MoreRow";
import { fitDescription } from "@/lib/seo-title";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/Link";
import { SITE } from "@/site.config";
import { canon, KITS_SHARE_IMAGE } from "@/lib/site";
import { gradeHubs, kitAdTiles, kitBestByMarket, scaleHubBySlug, scaleHubs } from "@/lib/kits";
import { InlineAds } from "@/components/InlineAds";
import { KitGrid } from "@/components/KitTile";
import { KitPrice } from "@/components/KitPrice";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const dynamic = "force-dynamic"; // one CDN copy per URL (next.config.js CDN_PAGES), never ISR

// Tiles for the first kits, a plain list for the rest: an HG hub holds
// hundreds of kits, and a tile each is hundreds of store photos.
const TILES = 60;

export function generateMetadata({ params }: { params: { scale: string } }): Metadata {
  const h = SITE.kits ? scaleHubBySlug(params.scale) : null;
  if (!h || !SITE.kits) return {};
  return {
    title: `${h.scale} ${SITE.kits.label} prices: compare ${SITE.kits.stores.length} shops`,
    description: fitDescription(`Compare prices for ${h.items.length} ${h.scale} scale kits across ${SITE.kits.stores.length} hobby shops in the US, UK, Canada and Australia, cheapest in-stock first.`),
    ...canon(`/kits/scale/${h.slug}`, KITS_SHARE_IMAGE),
  };
}

export default function ScalePage({ params }: { params: { scale: string } }) {
  const h = SITE.kits ? scaleHubBySlug(params.scale) : null;
  if (!h || !SITE.kits) notFound();
  const rest = h.items.slice(TILES);
  return (
    <div className="flex flex-col gap-8">
      <header>
        <Breadcrumbs items={[{ name: SITE.kits.label, href: "/kits" }, { name: h.label }]} />
        <h1 className="list-h1 font-display text-3xl font-black">{h.scale} scale {SITE.kits.label} prices</h1>
        <p className="mt-2 text-muted">{h.items.length} kits, the ones most shops have in stock first. Open a kit to compare every shop.</p>
      </header>
      <MoreRow>
        <nav aria-label="Scales" className="scroller type-row sm:flex-wrap">
          {scaleHubs().map((g) => (
            <Link key={g.slug} href={`/kits/scale/${g.slug}`} aria-current={g.slug === h.slug ? "page" : undefined} className="type-pill !pl-4">{g.scale}</Link>
          ))}
        </nav>
      </MoreRow>
      <MoreRow>
        <nav aria-label="Grades" className="scroller type-row sm:flex-wrap">
          {gradeHubs().map((g) => (
            <Link key={g.slug} href={`/kits/grade/${g.slug}`} className="type-pill !pl-4">{g.label}</Link>
          ))}
        </nav>
      </MoreRow>
      <KitGrid items={h.items.slice(0, TILES)} facet="scale" />
      {rest.length > 0 && (
        <section>
          <h2 className="mb-4 font-display text-xl font-bold sm:text-2xl">More {h.scale} kits</h2>
          <ul className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((k) => (
              <li key={k.jan} className="flex min-w-0 items-baseline justify-between gap-3 border-b border-ink-800 py-1.5">
                <Link href={`/kit/${k.slug}`} className="min-w-0 truncate hover:underline">{k.name}</Link>
                <span className="shrink-0 tabular-nums text-brand-400"><KitPrice best={kitBestByMarket(k.jan)} /></span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {/* Ads sit below the page's own content, never above it (2026-11-19, core-update quality pass). */}
      <InlineAds page="kit-scale" />
    </div>
  );
}
