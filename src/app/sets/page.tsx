import { RegionLine } from "@/components/RegionLine";
import { TitleAds } from "@/components/TitleAds";
import type { Metadata } from "next";
import Link from "@/components/Link";
import { SITE } from "@/site.config";
import { abs, canon } from "@/lib/site";
import { refCents, sets, summaryOf } from "@/lib/data";
import { imageAt } from "@/lib/image";
import { money } from "@/lib/format";
import { fitTitle, fitDescription } from "@/lib/seo-title";
import { sealedHubs, sealedInSet, setAnswerInput } from "@/lib/hubs";
import { byMarket, newestSetAnswer } from "@/lib/answer-lines";
import { AnswerLine } from "@/components/AnswerLine";
import { longDate } from "@/lib/preorders";
import { cheapestUsStore, typeNoun } from "@/lib/type-list";
import { SETS_EXTRA_TYPE } from "@/content/type-notes";
import { PageFan } from "@/components/list/PageFan";
import { TypeArt } from "@/components/list/TypeArt";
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
  // The newest set with a booster box: a deck or a gift box of the same week is not what "the newest set" means.
  const newest = (out.find((x) => x.items.some((p) => p.sealedType === "Booster Box")) ?? out[0])?.s;
  const heading = `${SITE.gameShort} sets in order`;
  const lead = newest ? `The newest ${SITE.gameShort} set is ${newest.name} (${longDate(newest.releasedOn)}).` : "";
  const answer = newest ? setAnswerInput(newest) : null;
  const rest = `${next ? `Next is ${next.name} (${longDate(next.releasedOn)}). ` : ""}Newest first below, with TCGplayer's market prices.`;
  const hubs = sealedHubs();
  return (
    <div>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: `${SITE.gameShort} sets`, numberOfItems: listed.length, itemListElement: listed.map(({ s }, i) => ({ "@type": "ListItem", position: i + 1, name: s.name, url: abs(`/sets/${s.slug}`) })) }} />
      <header className="page-fan-host list-head">
        <PageFan srcs={listed.map((x) => ofType(x.items, "Booster Box")?.image)} />
        <h1 className="list-h1 font-display text-3xl font-black">{heading}</h1>
        {answer ? <AnswerLine lead={lead} lines={byMarket((m) => newestSetAnswer(answer, m, `${heading} ${lead}`))} tail={rest} className="mt-3 max-w-3xl text-sm text-muted" /> : <p className="mt-3 max-w-3xl text-sm text-muted">{rest}</p>}
        <RegionLine />
        <TitleAds />
      </header>
      <div className="set-table">
        <table className="w-full">
          <thead>
            <tr><th>Set</th><th>Released</th><th>Booster box</th>{SETS_EXTRA_TYPE && <th>{SETS_EXTRA_TYPE.label}</th>}<th>Cheapest box, US store</th><th className="st-n">Sealed products</th></tr>
          </thead>
          <tbody>
            {listed.map(({ s, items }) => {
              const box = ofType(items, "Booster Box");
              const store = box ? cheapestUsStore(summaryOf(box.id).best) : null;
              const photo = (box?.image ? box : items.find((p) => p.image))?.image;
              return (
                <tr key={s.id}>
                  <td className="st-name">
                    <Link href={`/sets/${s.slug}`}>
                      <span className="st-art" data-k="box">{photo ? <img src={imageAt(photo, "400w")!} alt={`${s.name} sealed product`} loading="lazy" decoding="async" width={72} height={72} /> : null}</span>
                      <span>{s.name}</span>
                    </Link>
                  </td>
                  <td className="st-date">{s.releasedOn}{s.upcoming && <span className="tag ml-2">Upcoming</span>}</td>
                  <td className="st-price"><Price p={box} /></td>
                  {SETS_EXTRA_TYPE && <td className="st-extra"><Price p={ofType(items, SETS_EXTRA_TYPE.type)} /></td>}
                  <td className="st-store">{store ? `From ${money(store.cents)}` : null}</td>
                  <td className="st-n">{items.length}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <section className="mt-8">
        <h2 className="mb-3 font-display text-lg font-bold">One product type, every set in order</h2>
        <div className="flex flex-wrap gap-2">
          {hubs.map((h) => <Link key={h.slug} href={`/sealed/${h.slug}`} className="type-pill"><TypeArt type={h.slug} />{SITE.gameShort} {typeNoun(h.label)} in order</Link>)}
        </div>
      </section>
    </div>
  );
}
