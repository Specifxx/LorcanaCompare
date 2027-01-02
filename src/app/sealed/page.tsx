import { RegionLine } from "@/components/RegionLine";
import { TitleAds } from "@/components/TitleAds";
import { MoreRow } from "@/components/MoreRow";
import { fitDescription } from "@/lib/seo-title";
import type { Metadata } from "next";
import { SITE } from "@/site.config";
import { canon } from "@/lib/site";
import { byValue, products, setById } from "@/lib/data";
import { adSearch, cardAds } from "@/lib/card-ads";
import { SEALED_ORDER as ORDER, SEALED_PLURAL as PLURAL, sealedHref } from "@/lib/hubs";
import Link from "@/components/Link";
import { AnswerLine } from "@/components/AnswerLine";
import { homeLine } from "@/lib/home-line";
import { PageFan } from "@/components/list/PageFan";
import { TypeArt } from "@/components/list/TypeArt";
import { TileGrid } from "@/components/ProductTile";
import { SealedSearch } from "@/components/SealedSearch";

export const revalidate = 86400; // data only changes with a release (DECISIONS.md, "Vercel cost")
export const metadata: Metadata = {
  title: `${SITE.gameShort} booster box prices — cheapest sealed product`,
  description: fitDescription(`Compare ${SITE.game} booster box, booster pack, starter deck and sealed product prices across TCGplayer, eBay and ${SITE.stores.length} stores.`),
  ...canon("/sealed"),
};


export default function Sealed() {
  const heading = `${SITE.gameShort} booster box and sealed prices`;
  const sealed = products().filter((p) => p.kind === "sealed");
  const groups = ORDER.map((t) => ({ t, items: byValue(sealed.filter((p) => p.sealedType === t)) })).filter((g) => g.items.length);
  return (
    <div className="flex flex-col gap-8">
      <header className="page-fan-host list-head">
        <PageFan srcs={byValue(sealed).map((p) => p.image)} />
        <h1 className="list-h1 font-display text-3xl font-black">{heading}</h1>
        <AnswerLine lines={homeLine(heading)} tail="Newest sets first within each type." className="mt-2 max-w-3xl text-muted" />
        <RegionLine />
        <TitleAds />
      </header>
      <div className="flex flex-col gap-4">
        <MoreRow>
          <ul className="scroller type-row">
            {groups.filter((g) => sealedHref(g.t)).map((g) => <li key={g.t}><Link href={sealedHref(g.t)!} className="type-pill"><TypeArt type={g.t} />{PLURAL[g.t] ?? g.t}</Link></li>)}
          </ul>
        </MoreRow>
        <SealedSearch placeholder={`Search sealed: a set, a code or “booster box”`} />
      </div>
      {/* On a phone each type is one sideways row (2026-11-23: the page was 23,800 px of two-column tiles); the grid from sm up. */}
      {groups.map((g) => (
        <section key={g.t}>
          <h2 className="mb-4 font-display text-xl font-bold sm:text-2xl">{sealedHref(g.t) ? <Link className="hover:underline" href={sealedHref(g.t)!}>{PLURAL[g.t] ?? g.t} →</Link> : PLURAL[g.t] ?? g.t}</h2>
          <TileGrid items={g.items.sort((a, b) => (setById(b.setId)?.releasedOn ?? "").localeCompare(setById(a.setId)?.releasedOn ?? "")).slice(0, 24)} rail />
        </section>
      ))}
      {/* Ads sit below the page's own content, never above it (2026-11-19, core-update quality pass). */}
    </div>
  );
}
