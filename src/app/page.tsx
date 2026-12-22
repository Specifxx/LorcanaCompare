import Link from "@/components/Link";
import { SITE } from "@/site.config";
import { SearchBox } from "@/components/SearchBox";
import { MarketChooser } from "@/components/ClientPrefs";
import { CreatorsBubble } from "@/components/creators/CreatorsBubble";
import { ChristmasGifts } from "@/components/ChristmasGifts";
import { TileGrid } from "@/components/ProductTile";
import { byValue, deals, latestReleasedSet, meta, products } from "@/lib/data";
import { ago, money } from "@/lib/format";
import { LiveAgo } from "@/components/LiveAgo";
import { posts } from "@/lib/posts";
import { BlogThumb } from "@/components/BlogThumb";
import { shortName } from "@/lib/names";
import { JsonLd } from "@/components/JsonLd";
import { SITE_URL } from "@/lib/site";
import type { Metadata } from "next";
import { fitTitle, fitDescription } from "@/lib/seo-title";
import { featuredSealed, preorderSetList, sealedHubs } from "@/lib/hubs";
import { isPreorder, preorderPath } from "@/lib/preorders";
import { inSeason as bfSeason } from "@/lib/black-friday";
import { CORE_SALES, salesInSeason } from "@/lib/sale-seasons";
import { featuredKits, kits, kitsOn } from "@/lib/kits";
import { KitGrid } from "@/components/KitTile";
import { SealedHero } from "@/components/SealedHero";
import { SiteReviews } from "@/components/site-reviews/SiteReviews";
import { sealedHero } from "@/lib/sealed-hero";
import { GameTiles } from "@/components/GameTiles";
import { InlineAds } from "@/components/InlineAds";
import { Section } from "@/components/Section";
import { adSearch, cardAds } from "@/lib/card-ads";
import { rankBy, rankKits, rankProducts } from "@/lib/home-demand";
import { MascotGuide } from "@/components/MascotGuide";
import { AnswerLine } from "@/components/AnswerLine";
import { homeLine } from "@/lib/home-line";

// The homepage leads with "<game> Card Prices" and the number of stores compared, as Rift Compare's does.
export function generateMetadata(): Metadata {
  const n = SITE.stores.length;
  // Keyword first, brand last (SEO audit, 2026-11-03: a long game name pushed the brand off Cyberpunk's title). Every
  // candidate is tried with the brand before any is tried bare.
  const g = SITE.gameShort;
  const brand = ` | ${SITE.name}`;
  // Sealed only (SITE.sealedOnly, 2026-12-18): the home page leads with booster boxes, as YGO Compare's did.
  const head = SITE.sealedOnly ? `${g} Booster Box Prices` : `${g} Card Prices`;
  const title = fitTitle([`${head} — Compare ${n} Stores${brand}`, `${head} — ${n} Stores${brand}`, `${head}${brand}`, `${head} — Compare ${n} Stores`, head]);
  return {
    title,
    description: fitDescription(
      SITE.sealedOnly
      ? `Compare ${SITE.game} booster box, case and deck${SITE.kits ? ` and ${SITE.kits.label}` : ""} prices across TCGplayer, eBay and ${n} online stores. Cheapest in-stock first, in your currency, updated daily.`
      : `Compare ${SITE.game} card and booster box prices across TCGplayer, eBay and ${n} online stores. Cheapest in-stock first, in your currency, updated daily.`),
    alternates: { canonical: "/", types: { "application/rss+xml": "/feed.xml" } },
    openGraph: { type: "website", siteName: SITE.name, url: "/", title: title.absolute },
  };
}

export const revalidate = 21600;

// The hero's ways in: the site's main sections, as plain links (the left sidebar is gone, owner 2026-12-06).
const WAYS = [
  ...(SITE.sealedOnly ? [{ href: "/sealed/booster-box", label: "Booster boxes" }] : [{ href: "/cards", label: "All cards" }]),
  { href: "/sealed", label: "Sealed" },
  ...(SITE.kits ? [{ href: "/kits", label: "Kits" }] : []),
  { href: "/tools/deal-finder", label: "Deals" },
  { href: "/sets", label: "Sets" },
  { href: "/preorders", label: "Pre-orders" },
];

// The page, in RiftCompare's order (owner, 2026-11-03: "the way they structure
// it, today's top deals, chase cards, what people say, and then the blog
// posts"): a centred hero with the search, the region pills and trending
// chips; today's top deals; sealed; the newest set's chase cards; what people
// say; guides; the FAQ. Nothing else: the tools, movers, pre-order and set
// grids, the hub chip rows and the ad strips that used to follow the hero are
// gone from here (the rail links them): "less is more" (owner, same day).
export default function Home() {
  const m = meta();
  const latest = latestReleasedSet();
  const releases = preorderSetList();
  const upcoming = releases.find((s) => isPreorder(s)) ?? null;
  // MOST POPULAR FIRST (owner, 2026-11-20: "maybe the chase cards, we can get rid of that section now … just have the most popular as
  // the first, as what shows on the homepage, and this should be across all sites"): every priced card and sealed product (no
  // inserts), ordered by what visitors opened and bought (lib/home-rank.ts, data/demand.json). It replaces the newest set's chase
  // cards, which stay on that set's page.
  const popularItems = rankProducts(byValue(products().filter((p) => (p.kind === "card" && !SITE.sealedOnly) || (p.kind === "sealed" && p.sealedType !== "Insert")))).slice(0, 12);
  // Most likely to earn first (owner, 2026-11-18; lib/home-rank.ts): demand × value over three times as many deals.
  const topDeals = rankBy(deals(18), (d) => d.p).slice(0, 6);
  const shelf = featuredSealed(6);
  const sealedLinks = sealedHubs();
  // The sealed shelf: one tabbed, swipeable row (components/SealedHero.tsx) on every site.
  const hero = sealedHero();
  const storeCount = SITE.stores.length;
  const heading = SITE.sealedOnly ? "Booster Box Prices" : "Card Prices";
  const lead = `Buy ${SITE.gameShort} ${SITE.sealedOnly ? `booster boxes, decks${SITE.kits ? ` and ${SITE.kits.label}` : ""}` : "cards"} at the best price`;
  const line = homeLine(`${SITE.gameShort} ${heading} ${lead}`);
  const today = (m?.updatedAt ?? new Date().toISOString()).slice(0, 10);
  const faqs = [
    { q: `What is ${SITE.name}?`, a: `${SITE.name} is a free ${SITE.game} price comparison site. It compares prices for every ${SITE.gameShort} ${SITE.sealedOnly ? "booster box, case and deck" : "card and sealed product"} across TCGplayer, eBay and ${storeCount} online game stores in the US, UK, Canada, Australia and Europe, and updates them every day.` },
    SITE.sealedOnly
      ? { q: `Where is the cheapest place to buy a ${SITE.gameShort} booster box?`, a: `It changes box by box. Search a booster box, case or deck on ${SITE.name} to see every store's price for it, cheapest in-stock first, in your own currency, with a direct link to buy.` }
      : { q: `Where is the cheapest place to buy ${SITE.gameShort} cards?`, a: `It changes card by card. Search a card on ${SITE.name} to see every store's price for it, cheapest in-stock first, in your own currency, with a direct link to buy.` },
    { q: `How often are ${SITE.gameShort} prices updated?`, a: `We read TCGplayer and every store each day, and the site publishes them the same day, so every price page says when its prices were checked (in amber once they are over 12 hours old). ${SITE.sealedOnly ? "eBay listings are re-checked every one to three days, the most popular products first." : `eBay listings for cards worth $${SITE.ebay.minPriceUsd} or more are re-checked every one to four days depending on value and demand.`}` },
    { q: `Is ${SITE.name} free?`, a: `Yes, completely, and you don't need an account. ${SITE.name} is paid for by affiliate commissions: when you buy through some links, the store may pay us a small fee at no cost to you.` },
  ];
  return (
    <div className="home-tidy flex flex-col gap-14">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Organization", "@id": `${SITE_URL}/#org`, name: SITE.name, url: SITE_URL, logo: `${SITE_URL}/icon.svg` }} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: SITE.name, url: SITE_URL, publisher: { "@id": `${SITE_URL}/#org` }, potentialAction: { "@type": "SearchAction", target: `${SITE_URL}/cards?q={q}`, "query-input": "required name=q" } }} />
      {/* The products on this page, by their own URLs: the most popular, then the sealed shelf (SEO audit, 2026-11-03; 2026-11-20). */}
      {shelf.length + popularItems.length > 0 && (
        <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: `Most popular ${SITE.gameShort} ${SITE.sealedOnly ? "sealed" : "card and sealed"} prices`, itemListElement: [...popularItems, ...shelf.filter((x) => !popularItems.some((y) => y.id === x.id))].map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/card/${p.slug}`, name: p.name })) }} />
      )}
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />

      {/* The hero: the engine's band (a surface with a hairline under it, full width of the column), the search as its one
          action, the living background behind it (HeroSparks) and the creators bubble in its corner. The words, the h1 and the
          links are the ones the old hero carried. */}
      <section className="hero-band relative -mx-4 -mt-6 overflow-x-clip border-b border-line px-4 pb-10 pt-8 sm:-mx-6 sm:px-8 sm:pb-14 sm:pt-12">
        {/* Phone hero, 2026-11-19 (owner: "way too much going on in the mobile version of the home page"): the headline, the
            words and the link to every card. The header already has the search and the market, so the creators bubble, the
            market row, the ways in and the counts show from sm up; the sealed shelf follows straight
            after. Same HTML at every width. */}
        <div className="hidden sm:contents"><CreatorsBubble /></div>
        {/* One plain column (owner, 2026-12-06: "very simple, one big hero"): the words, the search, the region row and the ways in.
            No hero art, sparks, trending chips or featured boxes; the products start straight under it. */}
        <div className="mx-auto w-full max-w-[1440px]">
          <div className="min-w-0">
            <ChristmasGifts />
            <p className="home-more eyebrow">{SITE.gameShort} price comparison</p>
            <h1 className="hero-glow mt-3 max-w-4xl font-display text-3xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              <span className="text-brand">{SITE.gameShort}</span> {heading}
            </h1>
            <p className="mt-4 max-w-3xl text-base leading-7 text-muted sm:text-lg">
              <strong className="block text-ink">{lead}</strong>
              {!line.US && <span className="home-more">Price check any {SITE.sealedOnly ? "booster box, case or deck" : "card or sealed product"} and find the cheapest place to buy: live prices from TCGplayer, eBay and {storeCount} stores in the US, UK, Canada, Australia and Europe, in your own currency, updated daily.</span>}
            </p>
            {/* A price first (2026-12-22, lib/home-line.ts): this is the page ChatGPT opens most, and it keeps about 200 characters from
                the h1. The phone keeps the bold line only (home-tidy, globals.css; 2026-11-26), and so does a short laptop. */}
            {line.US && (
              <AnswerLine
                lines={line}
                tail={`Price check any ${SITE.sealedOnly ? "booster box, case or deck" : "card or sealed product"} across TCGplayer, eBay and ${storeCount} stores, updated daily.`}
                className="home-more max-w-3xl text-base leading-7 text-muted sm:text-lg"
              />
            )}
            <div className="hero-search relative z-30 mt-6 hidden w-full max-w-2xl sm:block"><SearchBox big /></div>
            {/* Penny suggests a first search (owner, 2026-11-27: "a little mascot saying, hey, search this term here"). */}
            {SITE.guideExamples && <MascotGuide examples={SITE.guideExamples} fallbackHref="/cards?q=" />}
            <div className="hidden sm:block">
            <p className="eyebrow mt-6">Shopping from</p>
            <MarketChooser className="mt-2" bare />
            </div>
            {/* The ways in (owner, 2026-12-06: the home as simple as RiftCompare's): the sections the left sidebar used to carry. */}
            <ul className="mt-6 hidden w-full max-w-3xl grid-cols-3 gap-2 sm:grid lg:grid-cols-6">
              {WAYS.filter((w) => w.href !== "/kits" || (SITE.kits && kitsOn())).map((w) => (
                <li key={w.href}><Link href={w.href} className="way chip w-full justify-center">{w.label}</Link></li>
              ))}
            </ul>
            <p className="mt-5 hidden flex-wrap items-center gap-2 text-sm sm:flex">
              {m ? (
                <>
                  {!SITE.sealedOnly && <span className="hero-stat"><b className="tabular">{m.counts.cards.toLocaleString()}</b> cards</span>}
                  <span className="hero-stat"><b className="tabular">{m.counts.sealed}</b> sealed products</span>
                  <span className="hero-stat"><b className="tabular">{storeCount}</b> stores</span>
                  <span className="hero-stat">prices updated <LiveAgo iso={m.updatedAt} initial={ago(m.updatedAt)} /></span>
                </>
              ) : (
                <span className="hero-stat">Prices update daily</span>
              )}
              {upcoming && <Link className="hero-stat hover:border-ink/40" href={preorderPath(upcoming)}>{upcoming.name} pre-orders →</Link>}
            </p>
            {/* The newest released set, as words, at every width (merch, 2026-11-22: /sets/stardust-trails took 147 of 205 views
                in 7 days, more than the home page's 77, and the home named no set). A way in, never a product. */}
            <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm sm:mt-3">
              {latest && <Link href={`/sets/${latest.slug}`} className="link font-semibold">{latest.name} prices →</Link>}
              {SITE.sealedOnly ? <Link href="/sealed" className="link font-semibold">All {m?.counts.sealed ?? ""} sealed products →</Link> : <Link href="/cards" className="link font-semibold">All {m?.counts.cards.toLocaleString() ?? ""} cards in the database →</Link>}
            </p>
          </div>
        </div>
      </section>

      {/* Multi-game sites (SITE.lines): one tile per game, straight under the hero. */}
      <GameTiles />

      {/* BOXES FIRST (owner, 2026-12-17: "put a lot of focus on boxes and cases and try to make people click those buy links"): the
          sealed shelf (booster boxes newest first, then each set on pre-order) now leads, straight under the hero, ahead of the most
          popular cards. ~91% of TCGplayer commission came from sealed pages. */}
      {hero.featured.length + hero.preorders.length > 0 && (
        <div className="sd">
          <SealedHero data={hero} game={SITE.gameShort} sealedHref={sealedLinks.some((h) => h.slug === "booster-box") ? "/sealed/booster-box" : "/sealed"} />
        </div>
      )}

      {/* Most popular first, straight under the hero and the game tiles (owner, 2026-11-20). */}
      {popularItems.length > 0 && (
        <Section className="sd" title={`Most popular ${SITE.gameShort} prices`} href={SITE.sealedOnly ? "/sealed" : "/cards"} sub="What shoppers open and buy most right now, each with every store's price." linkLabel={SITE.sealedOnly ? "All sealed" : "All cards"}>
          <TileGrid items={popularItems} rail />
        </Section>
      )}

      {/* Model kits (SITE.kits): the kits most shops have in stock. */}
      {SITE.kits && kitsOn() && (
        <Section className="sd" title={`${SITE.kits.label} prices`} href="/kits" sub={`${kits().length.toLocaleString()} ${SITE.kits.noun} across ${SITE.kits.stores.length} hobby shops, matched by barcode.`}>
          <KitGrid items={rankKits(featuredKits()).slice(0, 6)} rail />
        </Section>
      )}

      {/* Guides high on the page, on phones too (owner, 2026-12-20: "blogs and guides are our biggest lever to get visitors"):
          right after the products (products first, 2026-11-13), each with its real product photos (content/blog/photos.ts).
          A sideways row on a phone, a grid from sm up. Until then they sat near the bottom and were hidden on phones. */}
      {posts().length > 0 && (
        <Section className="sd" title="Guides" href="/blog" sub={`Buying guides and price analysis for ${SITE.gameShort}.`} linkLabel="All guides">
          <div className="sd-stagger phone-rail rail-wide grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {posts().slice(0, 4).map((p) => (
              <Link key={p.slug} href={`/blog/${p.slug}`} className="card group flex flex-col overflow-hidden transition-colors hover:border-ink/40">
                <BlogThumb slug={p.slug} image={p.image ?? { src: "", alt: `${p.title}: product photo` }} className="aspect-[1200/630] w-full border-b border-line object-cover" lazy />
                <span className="flex flex-1 flex-col p-4">
                  <span className="font-semibold leading-snug group-hover:text-brand">{p.title}</span>
                  <span className="mt-1 line-clamp-2 text-sm text-muted">{p.description}</span>
                </span>
              </Link>
            ))}
          </div>
        </Section>
      )}

      {/* Today's top deals sit below the products (owner, 2026-11-16; Most popular replaced the chase cards 2026-11-20). */}
      {topDeals.length > 0 && (
        <Section className="sd" title="Today's top deals" href="/tools/deal-finder" sub="In-stock listings below TCGplayer market, refreshed daily." linkLabel="Browse all deals">
          {bfSeason(today) && <p className="home-more mb-3 text-sm"><Link className="link" href="/black-friday">Black Friday deals</Link> · <Link className="link" href="/cyber-monday">Cyber Monday deals</Link>, updated daily →</p>}
          {salesInSeason(CORE_SALES, today).map((s) => (
            <p key={s.slug} className="mb-3 text-sm"><Link className="link" href={`/${s.slug}`}>{s.linkLabel}, updated daily →</Link></p>
          ))}
          <div className="home-deals sd-stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {topDeals.map((d) => (
              <Link key={`${d.p.id}${d.offer.source}`} href={`/card/${d.p.slug}`} className="card group flex min-w-0 items-center gap-3 p-3 transition-colors hover:border-ink/40">
                <span className="plate h-20 w-14 shrink-0">{d.p.image && <img src={d.p.image} alt={d.p.name} className="h-full w-full object-contain p-0.5" loading="lazy" />}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold group-hover:text-brand">{shortName(d.p.name)}</p>
                  <p className="text-xs text-muted">Market {money(d.market)}</p>
                  <p className="tabular text-sm"><b className="text-open">{money(d.offer.cents, d.offer.currency)}</b> <span className="text-xs text-muted" title="How far under TCGplayer's market price (recent US sales) this store price is">({d.saving}% under TCGplayer)</span></p>
                </div>
              </Link>
            ))}
          </div>
        </Section>
      )}

      {/* The one ad block, mid-page (owner, 2026-11-25: "Why are the display ads at the very bottom of the site?"): after the
          prices, kits and deals, before the reviews, guides and questions; never under the hero or above a price. */}
      <InlineAds page="home" />

      {/* The site's own star score and approved reviews (owner, 2026-11-03), loaded in the browser; nothing until there is a rating. */}
      <SiteReviews />

      <section className="sd max-w-3xl">
        <h2 className="sec-h mb-3 font-display text-2xl font-bold tracking-tight">Frequently asked questions</h2>
        {faqs.map((f) => (
          <details key={f.q} className="border-b border-line py-3">
            <summary className="cursor-pointer font-medium">{f.q}</summary>
            <p className="mt-2 text-sm leading-6 text-muted">{f.a}</p>
          </details>
        ))}
      </section>
      <p className="sr-only">{products().length} products tracked</p>
    </div>
  );
}
