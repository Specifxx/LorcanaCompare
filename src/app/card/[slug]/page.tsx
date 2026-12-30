import { SetOption } from "@/components/SetOption";
import { shippedOffers } from "@/lib/store-shipping";
import { listingWords, markupOffers, productOffers } from "@/lib/stock-words";
import { setOptions } from "@/lib/set-option";
import type { Metadata } from "next";
import Link from "@/components/Link";
import { Fragment } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { culledSetSlug } from "@/lib/culled";
import { SITE } from "@/site.config";
import { relatedPicks } from "@/lib/related-picks";
import { byValue, summaryOf, products, historyOf, meta, priceOf, productBySlug, productsInSet, refCents, setById, storeCountOf, storeLowsOf, historyThrough } from "@/lib/data";
import { isPreorder } from "@/lib/preorders";
import { byMarket, productAnswer } from "@/lib/answer-lines";
import { checkedDay } from "@/lib/type-list";
import { imageAt } from "@/lib/image";
import { money, pct } from "@/lib/format";
import { buyerRead } from "@/lib/buyer-read";
import { sourceNameServer } from "@/lib/sources";
import { MARKETS, MARKET_LABEL, type Market, type Offer } from "@/lib/site-types";
import { shortName } from "@/lib/names";
import { caseFor } from "@/lib/case-link";
import { PriceTable } from "@/components/PriceTable";
import { VaultOwn } from "@/components/vault/VaultOwn";
import { PriceAlert } from "@/components/PriceAlert";
import { WatchPrice } from "@/components/WatchPrice";
import { SeenPrice } from "@/components/SinceLastVisit";
import { lowestByMarket } from "@/lib/alert-feed";
import { priceRows, totalCents } from "@/lib/price-rows";
import { CardStickyBuyBar, CardTopBuy, CheckedAgo } from "@/components/CardBuy";
import { EbayCallout } from "@/components/EbayCallout";
import { PriceHistory } from "@/components/PriceHistory";
import { windowPoints } from "@/lib/history-access";
import { freeLows, recordedByMarket } from "@/lib/history-chart";
import { TileGrid } from "@/components/ProductTile";
import { JsonLd } from "@/components/JsonLd";
import { AdSlot } from "@/components/AdSlot";
import { InlineAds } from "@/components/InlineAds";
import { adSearch, cardAds } from "@/lib/card-ads";
import { ADS_ON } from "@/lib/traffic-gate";
import { amazonSearchUrls } from "@/lib/affiliate";
import { amazonCarries, amazonCells } from "@/lib/amazon-live";
import { fetchRowsFor } from "@/lib/fetchtcg";
import { abs } from "@/lib/site";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ShareButton } from "@/components/ShareButton";
import { AnswerLine } from "@/components/AnswerLine";
import { attrHref, rarityHref, sealedHref, sealedInSet } from "@/lib/hubs";
import { SealedQuickBuy } from "@/components/SealedQuickBuy";
import { openSetPicks } from "@/lib/open-set";

import { cardDescriptionCandidates, cardTitleCandidates, fitDescription, fitTitle } from "@/lib/seo-title";
import { otherPrintings } from "@/lib/printings";
import { cardAsksIndex, priceValidUntil } from "@/lib/indexing";
import { searchFound } from "@/lib/search-demand";
import { gtinLabel, gtinLd } from "@/lib/gtin";

export const dynamic = "force-dynamic"; // one CDN copy per URL (next.config.js CDN_PAGES), never ISR

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = productBySlug(params.slug);
  if (!p) return {};
  const set = setById(p.setId);
  const ref = refCents(p.id);
  const name = shortName(p.name);
  // "<card> <number> Price: $X — <set>" (today’s TCGplayer market), stepped down to fit 60 characters (lib/seo-title.ts).
  const title = fitTitle(cardTitleCandidates(name, p.number, set?.name ?? null, p.kind === "sealed", ref ? money(ref) : null)).absolute;
  // The description leads with the cheapest in-stock store price, US first, then TCGplayer's market (2026-11-24, page
  // scorecard Job D; lib/seo-title.ts cardDescriptionCandidates). Stores only in the lead, never eBay or TCGplayer.
  // With nothing in stock the stores' pre-orders lead, called pre-orders: a box 26 stores take pre-orders for is not "sold out" (2026-12-22).
  const openOffers = priceOf(p.id).offers.filter((o) => o.inStock && o.cents > 0 && !["ebay", "tcgplayer", "amazon"].includes(o.source));
  const inStockOffers = openOffers.filter((o) => !o.preorder);
  const storeOffers = inStockOffers.length ? inStockOffers : openOffers;
  const cheapestIn = (mk: Market) => storeOffers.filter((o) => o.market === mk).sort((a, b) => a.cents - b.cents)[0];
  const leadOffer = MARKETS.map(cheapestIn).find(Boolean) ?? null;
  const description = fitDescription(
    cardDescriptionCandidates({
      name,
      number: p.number,
      setName: set?.name ?? null,
      rarity: p.rarity,
      sealed: p.kind === "sealed",
      ref: ref ? money(ref) : null,
      lead: leadOffer
        ? { price: money(leadOffer.cents, leadOffer.currency), market: leadOffer.market, inStockStores: new Set(storeOffers.filter((o) => o.market === leadOffer.market).map((o) => o.source)).size, preorder: !!leadOffer.preorder }
        : null,
      stores: storeCountOf(p.id),
    }),
  );
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/card/${p.slug}` },
    // Pack inserts (worth cents, DECISIONS.md 2026-10-28) and cards with no
    // price and no listing at all (lib/indexing.ts) stay out of the index.
    ...(cardAsksIndex(p, ref, priceOf(p.id).offers.length, storeCountOf(p.id), set, searchFound(`/card/${p.slug}`)) ? {} : { robots: { index: false, follow: true } }),
    // The image is ./opengraph-image.tsx: the card and its real price gap (lib/share.ts).
    openGraph: { type: "website", siteName: SITE.name, url: `/card/${p.slug}`, title, description },
    twitter: { card: "summary_large_image" },
  };
}

export default function CardPage({ params }: { params: { slug: string } }) {
  const p = productBySlug(params.slug);
  if (!p) {
    // A card the catalogue floor culled: its set lists what is left (lib/culled.ts).
    const set = culledSetSlug(params.slug);
    // "" is a card of a set with no sealed page (SITE.sealedOnly): the sealed hub.
    if (set !== null) permanentRedirect(set ? `/sets/${set}` : "/sealed");
    notFound();
  }
  const set = setById(p.setId);
  const upcoming = !!set && isPreorder(set);
  const priced = priceOf(p.id);
  const e = { ...priced, offers: productOffers(priced.offers, upcoming) };
  const ref = refCents(p.id);
  const best = priceRows(e.offers, "US").cheapest;
  const m = meta();
  const series = historyOf(p);
  const name = shortName(p.name);
  const siblings = byValue(productsInSet(p.setId).filter((x) => x.kind === p.kind));
  const related = relatedPicks(
    siblings,
    p.id,
    (id) => summaryOf(id).inStockSources > 0,
  );
  const options = setOptions(p, e.offers, siblings, id => summaryOf(id).best, !!set?.upcoming);
  // The same set's case (lib/case-link.ts, 2026-12-17): a box, trove or bundle page links its case when one is priced or in stock.
  const sameSetCase = p.kind === "sealed" ? caseFor(p, productsInSet(p.setId), (id) => (refCents(id) ?? 0) > 0 || summaryOf(id).inStockSources > 0) : null;
  const caseCents = sameSetCase ? refCents(sameSetCase.id) : null;
  const { offers: usOffers, availability } = markupOffers(e.offers);
  // GEO (Bill, 18 Dec 2026: "set up for GEO properly"): the page's questions, answered from the same US store rows as the answer
  // line (eBay and Amazon are never "the cheapest"), shown under the page and sent as FAQPage. No US store row, no questions.
  // Before release every row is a pre-order, and is called one; after it, a pre-order row is not in stock.
  const usStores = usOffers.filter((o) => o.market === "US" && (upcoming || !o.preorder) && o.source !== "ebay" && o.source !== "amazon").sort((x, y) => x.cents - y.cents);
  const priceKind = upcoming ? "pre-order" : "in-stock";
  const usSellers = new Set(usStores.map((o) => o.source)).size;
  const day = checkedDay();
  const fullName = `${name}${p.number ? ` ${p.number}` : ""}`;
  const answer = { name: fullName, upcoming, refCents: ref, offers: e.offers, day, storeName: sourceNameServer };
  const geoFaq: { q: string; a: string }[] = usStores.length
    ? [
        {
          q: `Where is ${fullName} cheapest right now?`,
          a: `Cheapest ${priceKind} price in the US${day ? ` (checked ${day})` : ""}: ${money(usStores[0].cents)} at ${sourceNameServer(usStores[0])}${usSellers > 1 ? `, ${usSellers} sellers ${upcoming ? "taking orders" : "in stock"}` : ""}.`,
        },
        ...(usStores.length > 1
          ? [{ q: `How much do US stores charge for ${fullName}?`, a: `From ${money(usStores[0].cents)} to ${money(usStores[usStores.length - 1].cents)} across ${usStores.length} ${priceKind} listings at the stores we track.` }]
          : []),
        { q: "Do these prices include shipping?", a: "No. Each price is the store's own item price; shipping is added at the store's checkout. eBay and Amazon rows are labelled ads and are never counted as the cheapest." },
      ]
    : [];
  const read = buyerRead({
    name,
    sealedType: p.kind === "sealed" ? p.sealedType : null,
    refCents: ref,
    tcgLowCents: Object.values(e.tcg).map((t) => t.low).filter((c): c is number => c != null).sort((x, y) => x - y)[0] ?? null,
    history: series,
    today: historyThrough(),
    offers: e.offers,
    storeName: (o) => sourceNameServer(o as Offer),
    set: set ? { name: set.name, releasedOn: set.releasedOn, upcoming: set.upcoming } : null,
    siblings: p.kind === "sealed" ? productsInSet(p.setId).filter((x) => x.id !== p.id && x.kind === "sealed").map((x) => ({ name: shortName(x.name), sealedType: x.sealedType, refCents: refCents(x.id) })) : [],
    money,
    marketOrder: MARKETS,
    marketName: (mk) => (mk === "US" || mk === "UK" ? `the ${MARKET_LABEL[mk as Market]}` : MARKET_LABEL[mk as Market] ?? String(mk)),
  });
  const printings = otherPrintings(p, products(), (slug) => { const x = productBySlug(slug); return x ? refCents(x.id) : null; });
  // Sealed only: the markets' tagged searches, upgraded to the item's own page and this build's price where the API found them.
  // Fetch TCG's own listing of this card (Australia only; Fetch lists no sealed): null without the build-time file.
  const fetchTcg = p.kind === "card" ? fetchRowsFor({ name: p.name, number: p.number, setName: set?.name ?? null }) : null;
  // A card page offers its set's booster box and case (lib/open-set.ts; owner 2026-12-17: "put a lot of focus on boxes and cases").
  const openSet = p.kind === "card" ? openSetPicks(sealedInSet(p.setId), (id) => summaryOf(id)) : [];
  const amazon = p.kind === "sealed" && amazonCarries(p) ? amazonCells(p.id, amazonSearchUrls(`${SITE.game} ${name}`)) : null;
  return (
    <article className="flex flex-col gap-8">
      {/* Product markup only when a real in-stock US offer backs it (2026-11-04,
          DECISIONS.md): Google treats a Product with none of offers, review or
          aggregateRating as an error, so a card with only a reference price
          emits no Product rather than an invalid one. */}
      {usOffers.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Product",
            name: p.name,
            image: p.image ? imageAt(p.image, "in_1000x1000") : undefined,
            sku: String(p.id),
            productID: `tcgplayer:${p.id}`,
            ...gtinLd(p.upc),
            brand: { "@type": "Brand", name: SITE.game },
            category: p.kind === "card" ? "Trading card" : "Sealed trading card product",
            url: abs(`/card/${p.slug}`),
            offers: {
              "@type": "AggregateOffer",
              priceCurrency: "USD",
              lowPrice: (Math.min(...usOffers.map((o) => o.cents)) / 100).toFixed(2),
              highPrice: (Math.max(...usOffers.map((o) => o.cents)) / 100).toFixed(2),
              offerCount: usOffers.length,
              availability,
              priceValidUntil: priceValidUntil(),
            },
          }}
        />
      )}
      <Breadcrumbs items={[{ name: p.kind === "sealed" ? "Sealed" : "Cards", href: p.kind === "sealed" ? "/sealed" : "/cards" }, ...(set ? [{ name: set.name, href: `/sets/${set.slug}` }] : []), { name }]} />
      <div className="grid gap-8 md:grid-cols-[minmax(0,320px)_1fr]">
        {/* Phones: the name, price and Buy come first; the big image and the
            details follow the prices (RiftCompare's card page, 2026-09-26). */}
        <div className="order-2 flex flex-col gap-4 md:order-1">
          {/* The photo in the lively look's frame (2026-11-26): a lit edge and four lock-on brackets, CSS only (.pp-frame). */}
          {p.image && (
            <div className="pp-frame hidden md:block">
              <span className="pp-edge" aria-hidden="true" />
              <img src={imageAt(p.image, "400w")!} alt={`${name} ${SITE.gameShort} card`} className="block w-full" width={400} height={560} />
            </div>
          )}
          <dl className="card-surface grid grid-cols-2 gap-x-3 gap-y-1.5 p-4 text-sm">
            {set && (<><dt className="text-muted">Set</dt><dd><Link className="link" href={`/sets/${set.slug}`}>{set.name}</Link></dd></>)}
            {p.number && (<><dt className="text-muted">Number</dt><dd>{p.number}</dd></>)}
            {p.rarity && (<><dt className="text-muted">Rarity</dt><dd>{rarityHref(p.rarity) ? <Link className="link" href={rarityHref(p.rarity)!}>{p.rarity}</Link> : p.rarity}</dd></>)}
            {p.upc && (<><dt className="text-muted">{gtinLabel(p.upc)} barcode</dt><dd className="tabular-nums">{p.upc}</dd></>)}
            <dt className="text-muted">TCGplayer ID</dt><dd className="tabular-nums">{p.id}</dd>
            {p.sealedType && (<><dt className="text-muted">Type</dt><dd>{sealedHref(p.sealedType) ? <Link className="link" href={sealedHref(p.sealedType)!}>{p.sealedType}</Link> : p.sealedType}</dd></>)}
            {Object.entries(p.attrs).slice(0, 8).map(([k, v]) => { const hubs = attrHref(k, v); return (<Fragment key={k}><dt className="text-muted">{k.replace(/([a-z])([A-Z])/g, "$1 $2")}</dt><dd>{hubs ? hubs.map((l, i) => <Fragment key={l.label}>{i > 0 ? ", " : ""}{l.href ? <Link className="link" href={l.href}>{l.label}</Link> : l.label}</Fragment>) : v}</dd></Fragment>); })}
          </dl>
        </div>
        <div className="order-1 flex min-w-0 flex-col gap-6 md:order-2">
          <header>
            {/* The Share button wraps under the name on a narrow phone rather than sitting on top of it. */}
            <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
              {p.image && <img src={imageAt(p.image, "200w")!} alt={name} className="pp-photo w-28 shrink-0 md:hidden" width={112} height={157} />}
              <h1 className="min-w-[11rem] flex-1 font-display pp-title">{name} {p.number && <span className="text-muted">{p.number}</span>} price</h1>
              <ShareButton path={`/card/${p.slug}`} name={`${name}${p.number ? ` ${p.number}` : ""}`} medium={p.kind === "sealed" ? "sealed" : "card"} offers={e.offers} compact className="mt-1" />
            </div>
            {/* One quotable sentence (lib/answer-lines.ts productAnswer): who checked, the day, and the cheapest store in the visitor's own
                market. It comes right after the heading in the HTML, because an assistant's index keeps about 200 characters from there
                (2026-12-22), and stands under the prices on the page (`order`). */}
            <div className="flex flex-col">
              <AnswerLine lines={byMarket((mk) => productAnswer(answer, mk))} className="order-2 mt-2 text-sm text-muted" />
              <div className="order-1 mt-3 flex flex-wrap items-baseline gap-x-6 gap-y-2">
                {best ? (
                  <p><span className="pp-price pp-price tabular font-display font-bold text-ink">{money(totalCents(best))}</span> <span className="text-sm text-muted">cheapest at {sourceNameServer(best)}{best.shippingCents == null ? " before shipping" : ""}</span>{ref ? <span className="ml-2 text-sm text-muted">· TCGplayer market {money(ref)}</span> : null}</p>
                ) : (
                  <p><span className="pp-price tabular font-display text-3xl font-bold text-ink">{money(ref)}</span> <span className="text-sm text-muted">TCGplayer market</span></p>
                )}
                <p className="text-sm">7d <span className={(e.change7d ?? 0) >= 0 ? "text-up" : "text-down"}>{pct(e.change7d)}</span> · 30d <span className={(e.change30d ?? 0) >= 0 ? "text-up" : "text-down"}>{pct(e.change30d)}</span></p>
                <p className="text-sm text-muted">{listingWords(e.offers)}</p>
              </div>
            </div>
            <CardTopBuy offers={e.offers} productId={p.id} ebayQuery={`${SITE.ebay.query} ${name} ${p.number ?? ""}`.trim()} checkedAt={m?.updatedAt ?? null} />
            {/* One short row of actions (Fiverr usability review, 2026-11-25: "a lot of the buttons have a lot of text"). */}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <VaultOwn id={p.id} name={`${name}${p.number ? ` ${p.number}` : ""}`} href={`/card/${p.slug}`} image={p.image ? imageAt(p.image, "200w") : null} prices={lowestByMarket(e.offers)} hint={false} />
            </div>
            {Object.keys(e.tcg).length > 1 && (
              <p className="mt-2 flex flex-wrap gap-2 text-xs">
                {Object.entries(e.tcg).map(([k, v]) => (
                  <span key={k} className="tag">{k}: {money(v.market ?? v.mid ?? v.low)}</span>
                ))}
              </p>
            )}
            {SITE.priceAlerts && <WatchPrice site={SITE.key} productId={p.id} prices={lowestByMarket(e.offers)} />}
            {SITE.priceAlerts && <SeenPrice productId={p.id} prices={lowestByMarket(e.offers)} />}
          </header>
          {/* Jump links (owner, 2026-11-23 UX review, P1 13: a 9,500px product page needs anchors). Plain links, in the server HTML. */}
          <nav aria-label="On this page" className="no-scrollbar -mt-2 flex gap-2 overflow-x-auto text-xs"><a href="#prices" className="chip">Prices</a><a href="#history" className="chip">History</a><a href="#facts" className="chip">Facts</a></nav>
          <section id="prices" className="scroll-mt-24">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4">
              <h2 className="font-display text-xl font-bold">Compare prices</h2>
              <CheckedAgo at={m?.updatedAt} />
            </div>
<PriceTable {...shippedOffers(e.offers)} fx={m?.fx ?? { USD: 1 }} productId={p.id} page="card" amazon={amazon} fetchTcg={fetchTcg} image={p.image ? imageAt(p.image, "200w") : null} product={`${name}${p.number ? ` ${p.number}` : ""}`} checkedAt={m?.updatedAt ?? null} />
              {options.length > 0 && <SetOption options={options} />}
              {sameSetCase && (
                <Link href={`/card/${sameSetCase.slug}`} prefetch={false} data-case-link=""
                  className="mt-3 flex min-h-12 flex-wrap items-center justify-between gap-2 rounded-xl border border-line px-4 py-3 text-sm hover:border-brand">
                  <span className="min-w-0 flex-1 basis-48">
                    <span className="block text-xs text-muted">Buying several? Compare the sealed case</span>
                    <span className="font-semibold underline underline-offset-2">{shortName(sameSetCase.name)}</span>
                  </span>
                  <span className="tabular-nums">{caseCents ? <>{money(caseCents)} <span className="text-xs text-muted">TCGplayer market</span></> : "Compare prices"} →</span>
                </Link>
              )}
            {/* Fiverr usability review, 2026-11-25: "is this looking at all the pricing, or only the sites you get a commission from?" */}
            <p className="mt-2 text-xs text-muted">
              Every store we track is listed, whether it pays us or not, cheapest first by total price including shipping. <Link className="link" href="/methodology">How we compare</Link>
            </p>
            {/* The eBay call-out sits under the stores, not above the cheapest one (owner, 2026-11-23 UX review, P1 10). */}
            <div className="mt-3"><EbayCallout offers={e.offers} productId={p.id} query={`${SITE.ebay.query} ${name} ${p.number ?? ""}`.trim()} /></div>
            {SITE.priceAlerts && <PriceAlert site={SITE.key} productId={p.id} prices={lowestByMarket(e.offers)} />}
          </section>
          {/* The page's one ad block, right after the prices (2026-12-27: it sat at the very end, where few got to); never above them or beside a buy button. */}
          <InlineAds page="card" own={ADS_ON ? cardAds({ setId: p.setId, kind: "sealed", exclude: p.id, limit: 8 }).tcgplayer : undefined} about={set ? { id: set.id, name: set.name, skip: p.id } : null} />
          {openSet.length > 0 && (
            <div data-open-set="">
              <SealedQuickBuy
                title={`Chasing this card? Open ${set?.name ?? "the set"}`}
                from="card_set_sealed"
                paidFirst
                items={openSet.map((x) => ({ id: x.id, slug: x.slug, name: shortName(x.name), image: imageAt(x.image, "200w"), best: summaryOf(x.id).best, stores: summaryOf(x.id).listedSources }))}
              />
            </div>
          )}
          <AdSlot slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_CARD} />
          <section id="history" className="scroll-mt-24 card-surface p-4">
            <h2 className="mb-2 font-display text-xl font-bold">Price history</h2>
            <PriceHistory tcg={windowPoints(series, historyThrough())} lows={freeLows(storeLowsOf(p), historyThrough())} recorded={recordedByMarket(storeLowsOf(p), historyThrough())} src={`/api/price-history/${p.slug}`} fx={m?.fx} through={historyThrough()} />
          </section>
          <section id="facts" className="scroll-mt-24 prose-site max-w-none text-sm">
            <h2>Is {name} worth it?</h2>
            {/* Written from this product's own prices, stock and history (lib/buyer-read.ts, 2026-11-23 SEO quality pass). */}
            {read.map((t, k) => <p key={k}>{t}</p>)}
            {printings.length > 0 && (
              <>
                <h3>Other printings of {name}</h3>
                <ul>
                  {printings.map((r) => (
                    <li key={r.slug}>
                      <Link className="link" href={`/card/${r.slug}`}>{shortName(r.label)}{r.number ? ` ${r.number}` : ""}</Link>
                      {setById(r.setId) ? <> from {setById(r.setId)!.name}</> : null}
                      {r.cents != null && r.cents < 99900 ? <>, TCGplayer market {money(r.cents)}</> : null}
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p className="text-muted">Prices from {SITE.stores.length} stores, TCGplayer and eBay are read and published every day; the price table says when these were checked.</p>
          </section>
        </div>
      </div>
      {related.length > 0 && (
        <section>
          <h2 className="mb-4 font-display text-xl font-bold">More from {set?.name}</h2>
          <TileGrid items={related} />
        </section>
      )}
      <CardStickyBuyBar offers={e.offers} productId={p.id} />
      {/* Ads sit below the page's own content, never above it (2026-11-19, core-update quality pass). */}
      {geoFaq.length > 0 && (
        <section aria-labelledby="geo-faq" className="mt-10 max-w-3xl">
          <h2 id="geo-faq" className="font-display text-xl font-bold">Questions</h2>
          <div className="mt-3 divide-y divide-line rounded-xl border border-line">
            {geoFaq.map((f) => (
              <details key={f.q} className="px-4 py-3">
                <summary className="cursor-pointer font-semibold">{f.q}</summary>
                <p className="mt-1 text-sm text-muted">{f.a}</p>
              </details>
            ))}
          </div>
          <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: geoFaq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />
        </section>
      )}
    </article>
  );
}
