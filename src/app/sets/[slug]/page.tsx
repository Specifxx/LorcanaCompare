import { LaunchAlertRow } from "@/components/LaunchAlertRow";
import { OpenPacks } from "@/components/OpenPacks";
import { hasVirtualPack } from "@/lib/virtual-pack";
import { RegionLine } from "@/components/RegionLine";
import { TitleAds } from "@/components/TitleAds";
import { setCopy } from "@/content/sets";
import type { Product } from "@/lib/site-types";
import { setRead } from "@/lib/buyer-read";
import { historyThrough as _ht, priceOf as _po, refCents as _rc } from "@/lib/data";
import type { Metadata } from "next";
import Link from "@/components/Link";
import { PageFan } from "@/components/list/PageFan";
import { notFound, permanentRedirect } from "next/navigation";
import { SITE } from "@/site.config";
import { canon } from "@/lib/site";
import { byValue, priceOf, productsInSet, refCents, setBySlug, sets, summaryOf } from "@/lib/data";
import { AnswerLine } from "@/components/AnswerLine";
import { byMarket, setAnswer } from "@/lib/answer-lines";
import { partsText } from "@/lib/answer-parts";
import { boosterBox, preorderSetList, rarityHref, sealedInSet, setAnswerInput } from "@/lib/hubs";
import { isPreorder, preorderPath } from "@/lib/preorders";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { money, pct } from "@/lib/format";
import { shortName } from "@/lib/names";
import { TileGrid } from "@/components/ProductTile";
import { JsonLd } from "@/components/JsonLd";
import { abs } from "@/lib/site";
import { fitTitle, sealedSetTitleCandidates, setTitleCandidates, fitDescription } from "@/lib/seo-title";
import { postsAbout } from "@/lib/posts";
import { imageAt } from "@/lib/image";
import { SealedQuickBuy } from "@/components/SealedQuickBuy";
import { casesOnTop, ebayButtonOf } from "@/lib/case-list";
import { adSearch, cardAds } from "@/lib/card-ads";
import { ADS_ON } from "@/lib/traffic-gate";
import { ShareButton } from "@/components/ShareButton";
import { setReadout } from "@/lib/set-readout";

const NOT_STORES = new Set(["ebay", "tcgplayer", "amazon"]);

/** The set's cards for the read-out: TCGplayer market and whether a store (never eBay, TCGplayer or Amazon) has it. */
function readoutOf(setName: string, cards: ReturnType<typeof productsInSet>) {
  return setReadout(setName, cards.map((p) => ({
    name: shortName(p.name),
    rarity: p.rarity,
    cents: refCents(p.id),
    inStock: priceOf(p.id).offers.some((o) => o.inStock && !o.preorder && !NOT_STORES.has(o.source)),
  })));
}

export const dynamic = "force-dynamic"; // one CDN copy per URL (next.config.js CDN_PAGES), never ISR

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const s = setBySlug(params.slug);
  if (!s) return {};
  // Sealed only (SITE.sealedOnly, 2026-12-18): the set's booster boxes, cases and decks at every store, as on YGO Compare.
  if (SITE.sealedOnly) {
    const n = sealedInSet(s.id).length;
    if (!n) return {};
    const t = fitTitle(sealedSetTitleCandidates(s.name));
    return {
      title: t,
      description: fitDescription(`${s.name} booster box, case and sealed prices at every store we track: ${n} sealed product${n === 1 ? "" : "s"}, the cheapest in-stock price in each market, beside TCGplayer, eBay and Amazon. Updated daily.`),
      ...canon(`/sets/${s.slug}`),
      openGraph: { ...canon(`/sets/${s.slug}`).openGraph, title: t.absolute },
    };
  }
  // List intent first, prices second, as on Rift Compare's set pages ("<set> card list" is the bigger query).
  const count = productsInSet(s.id).filter((p) => p.kind === "card").length;
  const spoilers = !!s.upcoming && count > 0;
  const title = fitTitle(setTitleCandidates(s.name, count, spoilers));
  // Price-led snippet (2026-11-27, page scorecard of 23 Nov: /sets/eternal-nexus seen at position 15.6, 0 clicks):
  // the set's most valuable card and the set's value, TCGplayer market only, placeholder asks skipped.
  const r = spoilers ? null : readoutOf(s.name, productsInSet(s.id).filter((p) => p.kind === "card"));
  const lead = r?.top ? `${r.top.label} at ${money(r.top.cents)}` : null;
  return {
    title,
    description: fitDescription(
      spoilers
      ? `Every ${s.name} card revealed so far (${count} and counting), with pre-order prices as stores list them${s.releasedOn ? `. Releases ${s.releasedOn}` : ""}. Updated daily as new spoilers land.`
      : lead
        ? `All ${count} ${s.name}${s.code ? ` (${s.code})` : ""} cards with prices. The most valuable is ${lead}; one of each comes to ${money(r!.totalCents)} at TCGplayer market. Every card's price and the cheapest store listing, updated daily.`
        : `${count > 0 ? `All ${count} ${s.name} cards` : `The ${s.name} card list`} with prices: the most valuable cards, every card's TCGplayer market price, and the cheapest store and eBay listings. Updated daily.`),
    ...canon(`/sets/${s.slug}`),
    openGraph: { ...canon(`/sets/${s.slug}`).openGraph, title: title.absolute },
  };
}

export default function SetPage({ params }: { params: { slug: string } }) {
  const s = setBySlug(params.slug);
  if (!s) notFound();
  // A set with no sealed product (promo and token card groups) has no page on a sealed-only site: the sealed hub.
  if (SITE.sealedOnly && !sealedInSet(s.id).length) permanentRedirect("/sealed");
  const all = byValue(productsInSet(s.id));
  const cards = all.filter((p) => p.kind === "card");
  const sealed = all.filter((p) => p.kind === "sealed");
  const value = cards.reduce((a, p) => a + (refCents(p.id) ?? 0), 0);
  const rarityOrder = (r: string | null) => { const i = SITE.rarityOrder.indexOf(r ?? ""); return i < 0 ? 99 : i; };
  const byNumber = cards.slice();
  const listed = sets().filter((x) => x.productCount > 0);
  const i = listed.findIndex((x) => x.id === s.id);
  const newer = i > 0 ? listed[i - 1] : null;
  const older = i >= 0 && i < listed.length - 1 ? listed[i + 1] : null;
  const others = listed.filter((x) => x.id !== s.id && x.productCount > 20).slice(0, 12);
  const guides = postsAbout([s.name, s.code]).slice(0, 4);
  const readout = readoutOf(s.name, cards);
  // The set's own dated facts and questions (src/content/sets.ts), then the booster box's, answered from today's data.
  const copy = setCopy(s);
  const heading = s.upcoming && cards.length > 0 ? `${s.name} spoilers: every card revealed so far` : SITE.sealedOnly ? `${s.name} booster box & sealed prices` : `${s.name} card list & prices`;
  const answer = setAnswerInput(s);
  const faq = setFaq(s.name, copy?.faq ?? [], boosterBox(sealed) ?? null, partsText(setAnswer(answer, "US")));
  // "<set> prices at a glance", from the set's own products (lib/buyer-read.ts setRead, 2026-11-23 SEO quality pass):
  // stores only (never eBay, TCGplayer or Amazon), each market's cheapest in its own currency.
  const glance = setRead({
    name: s.name,
    releasedOn: s.releasedOn,
    upcoming: s.upcoming,
    today: _ht(),
    money,
    marketName: (m) => String(m),
    products: sealed.map((p) => {
      const e = _po(p.id);
      const live = e.offers.filter((o) => o.inStock && !o.preorder && !["ebay", "tcgplayer", "amazon"].includes(o.source));
      const best = new Map<string, { market: string; currency: string; cents: number }>();
      for (const o of live) if (!best.has(o.market) || best.get(o.market)!.cents > o.cents) best.set(o.market, { market: o.market, currency: o.currency, cents: o.cents });
      return { name: shortName(p.name), sealedType: p.sealedType, refCents: _rc(p.id), change30d: e.change30d, best: [...best.values()], inStockStores: new Set(live.map((o) => o.source)).size };
    }),
  });
  return (
    <div className="flex flex-col gap-8">
      {cards.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: `${s.name} card list`,
            numberOfItems: cards.length,
            itemListElement: cards.slice(0, 30).map((p, i) => ({ "@type": "ListItem", position: i + 1, name: shortName(p.name), url: abs(`/card/${p.slug}`) })),
          }}
        />
      )}
      <div>
      <Breadcrumbs items={[{ name: "Sets", href: "/sets" }, { name: s.name }]} />
      <header className="page-fan-host list-head">
        <PageFan srcs={sealed.slice(0, 3).map((p) => p.image)} />
        <p className="text-xs uppercase tracking-wide text-brand-400">{s.upcoming ? "Upcoming" : "Released"} {s.releasedOn}</p>
        <h1 className="list-h1 font-display text-3xl font-black">{heading}</h1>
        <RegionLine />
        <TitleAds own={ADS_ON ? cardAds({ setId: s.id, kind: "sealed", limit: 8 }).tcgplayer : undefined} about={{ id: s.id, name: s.name }} />
        <ShareButton path={`/sets/${s.slug}`} name={`${s.name} prices`} medium="set" text={`${s.name}: every price compared on ${SITE.name}`} className="mt-3" />
        {SITE.sealedOnly ? (
          <AnswerLine lines={byMarket((mk) => setAnswer(answer, mk, heading))} tail={`${answer.products.length} sealed product${answer.products.length === 1 ? "" : "s"} compared.`} />
        ) : (
          <p className="mt-2 text-muted">{cards.length} cards · one of each is worth {money(value)} at TCGplayer market · {sealed.length} sealed products.</p>
        )}
        {preorderSetList().some((x) => x.id === s.id) && (
          <p className="mt-2"><Link className="link font-semibold" href={preorderPath(s)}>{isPreorder(s) ? `${s.name} pre-order prices at every store →` : `${s.name} booster box prices at every store →`}</Link></p>
        )}
        {copy && copy.facts.length > 0 && (
          <dl className="mt-4 grid max-w-3xl grid-cols-2 gap-3 md:grid-cols-4">
            {copy.facts.map((f) => (
              <div key={f.label} className="card p-3"><dt className="text-xs text-muted">{f.label}</dt><dd className="font-semibold">{f.value}</dd></div>
            ))}
          </dl>
        )}
      </header>
      </div>
      {/* The set's cases, then its booster boxes, with a buy button each (components/SealedQuickBuy.tsx), before the card list. */}
      <SealedQuickBuy
        title={`Buy ${s.name} booster boxes and sealed`}
        upcoming={isPreorder(s)}
        items={casesOnTop(sealedInSet(s.id)).slice(0, 6).map((p) => ({ id: p.id, slug: p.slug, name: shortName(p.name), image: imageAt(p.image, "200w"), best: summaryOf(p.id).best, stores: summaryOf(p.id).listedSources, ebay: ebayButtonOf(p) }))}
      />
      {cards.length > 0 && (<section><h2 className="mb-4 font-display text-xl font-bold sm:text-2xl">Most valuable {s.name} cards</h2><TileGrid items={cards.slice(0, 18)} /></section>)}
      {sealed.length > 0 && (<section><h2 className="mb-4 font-display text-xl font-bold sm:text-2xl">{s.name} booster boxes and sealed</h2><TileGrid items={sealed.slice(0, 12)} /></section>)}
      <LaunchAlertRow set={s} place="set" />
      {hasVirtualPack(s.id) && <OpenPacks setId={s.id} setName={s.name} pages={Object.fromEntries(sealed.map((p) => [p.id, `/card/${p.slug}`]))} />}
      {/* The page's one ad block, right after the products (2026-12-27); never above them. */}
      {cards.length > 0 && (
        <section>
          <h2 className="mb-4 font-display text-xl font-bold sm:text-2xl">Full {s.name} card list with prices</h2>
          <div className="overflow-x-auto rounded-xl border border-ink-700/60">
            <table className="w-full text-sm">
              <thead className="bg-ink-850 text-left text-xs uppercase text-muted"><tr><th className="px-3 py-2">#</th><th className="px-3 py-2">Card</th><th className="px-3 py-2">Rarity</th><th className="px-3 py-2 text-right">Market</th><th className="px-3 py-2 text-right">7d</th><th className="px-3 py-2 text-right">Stores</th></tr></thead>
              <tbody>
                {byNumber.sort((a, b) => rarityOrder(a.rarity) - rarityOrder(b.rarity) || (parseInt(a.number ?? "") || 0) - (parseInt(b.number ?? "") || 0)).map((p) => {
                  const e = priceOf(p.id);
                  return (
                    <tr key={p.id} className="border-t border-ink-800">
                      <td className="px-3 py-1.5 text-muted">{p.number}</td>
                      <td className="px-3 py-1.5"><Link className="hover:underline" href={`/card/${p.slug}`}>{shortName(p.name)}</Link></td>
                      <td className="px-3 py-1.5 text-muted">{rarityHref(p.rarity) ? <Link className="hover:underline" href={rarityHref(p.rarity)!}>{p.rarity}</Link> : p.rarity}</td>
                      <td className="px-3 py-1.5 text-right font-semibold tabular-nums">{money(refCents(p.id))}</td>
                      <td className={`px-3 py-1.5 text-right ${(e.change7d ?? 0) >= 0 ? "text-up" : "text-down"}`}>{pct(e.change7d)}</td>
                      <td className="px-3 py-1.5 text-right text-muted">{new Set(e.offers.filter((o) => o.inStock).map((o) => o.source)).size}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {readout.about.length > 0 && (
        <section className="prose-site max-w-none text-sm">
          <h2>About {s.name} card prices</h2>
          {readout.about.map((t, k) => <p key={k}>{t}</p>)}
          {readout.facts && <p>{readout.facts}</p>}
        </section>
      )}
      {glance.length > 0 && (
        <section className="prose-site max-w-none text-sm">
          <h2>{s.name} prices at a glance</h2>
          {glance.map((t, k) => <p key={k}>{t}</p>)}
        </section>
      )}
      {faq.length > 0 && (
        <section className="max-w-3xl">
          <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />
          <h2 className="mb-3 font-display text-lg font-bold">{s.name} FAQ</h2>
          {faq.map((f) => (
            <div key={f.q} className="border-b border-line py-3"><h3 className="font-medium">{f.q}</h3><p className="mt-1 text-sm text-muted">{f.a}</p></div>
          ))}
        </section>
      )}
      {guides.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-lg font-bold">{s.name} guides</h2>
          <ul className="list-disc pl-5 text-sm">{guides.map((g) => <li key={g.slug}><Link className="link" href={`/blog/${g.slug}`}>{g.title}</Link></li>)}</ul>
        </section>
      )}
      <nav className="flex flex-wrap justify-between gap-3 text-sm" aria-label="Neighbouring sets">
        {older ? <Link className="link" href={`/sets/${older.slug}`}>← {older.name}</Link> : <span />}
        {newer && <Link className="link" href={`/sets/${newer.slug}`}>{newer.name} →</Link>}
      </nav>
      {others.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-lg font-bold">Other {SITE.gameShort} {SITE.sealedOnly ? "sets" : "card lists"}</h2>
          <div className="flex flex-wrap gap-2">{others.map((x) => <Link key={x.id} href={`/sets/${x.slug}`} className="chip">{x.name}</Link>)}</div>
        </section>
      )}
    </div>
  );
}

type QA = { q: string; a: string };
/** The set's own questions (src/content/sets.ts), then its booster box's, answered from today's data: `answer` is the page's first line, for the US. */
function setFaq(name: string, own: QA[], box: Product | null, answer: string): QA[] {
  const out = [...own];
  const listed = box ? summaryOf(box.id).listedSources : 0;
  if (box && listed > 0) {
    out.push({
      q: `Where is the cheapest ${name} booster box?`,
      a: `${answer} It changes daily and by country: ${listed} store${listed === 1 ? " lists" : "s list"} the booster box today, and its page compares them in your currency, in-stock first, next to TCGplayer and eBay. Prices are item prices before shipping.`,
    });
  }
  return out;
}
