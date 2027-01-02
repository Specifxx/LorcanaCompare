import { DayBar } from "@/components/plans/DayBar";
import { heroTries, HomeStory } from "@/components/home/HomeStory";
import { SearchTries } from "@/components/home/SearchTries";
import Link from "@/components/Link";
import { CompareTag } from "@/components/home/CompareTag";
import { SITE } from "@/site.config";
import { SearchBox } from "@/components/SearchBox";
import { MarketChooser } from "@/components/ClientPrefs";
import { CreatorsBubble } from "@/components/creators/CreatorsBubble";
import { ChristmasGifts } from "@/components/ChristmasGifts";
import { TileGrid } from "@/components/ProductTile";
import { byValue, latestReleasedSet, meta, products } from "@/lib/data";
import { ago } from "@/lib/format";
import { LiveAgo } from "@/components/LiveAgo";
import { posts } from "@/lib/posts";
import { BlogThumb } from "@/components/BlogThumb";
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
import { sealedHero } from "@/lib/sealed-hero";
import { GameTiles } from "@/components/GameTiles";
import { InlineAds } from "@/components/InlineAds";
import { Hero, WaysIn, type Way } from "@/components/home/Hero";
import { HeroHand } from "@/components/home/HeroHand";
import { heroHand, heroRain } from "@/lib/hero-hand";
import { HERO_CARDS } from "@/content/hero-cards";
import { BrowseAds, HeroAd } from "@/components/HomeAds";
import { homeAdsForPage } from "@/lib/home-ad-tiles";
import { HomeMoving } from "@/components/home/HomeMoving";
import { LaunchAlertRow } from "@/components/LaunchAlertRow";
import { Section } from "@/components/Section";
import { adSearch, cardAds } from "@/lib/card-ads";
import { rankKits, rankProducts } from "@/lib/home-demand";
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
const waysIn = (): Way[] => [
  ...(SITE.sealedOnly ? [{ href: "/sealed/booster-box", label: "Booster boxes", icon: "box" as const }] : [{ href: "/cards", label: "All cards", icon: "grid" as const }]),
  { href: "/sealed/case", label: "Cases", icon: "pack" },
  ...(SITE.kits && kitsOn() ? [{ href: "/kits", label: "Kits", icon: "gift" as const }] : []),
  { href: "/tools/deal-finder", label: "Deals", icon: "tag" },
  { href: "/sets", label: "Sets", icon: "sets" },
  { href: "/preorders", label: "Pre-orders", icon: "calendar" },
  { href: "/events", label: "Events", icon: "calendar" },
];

// The page (owner, 2026-12-28; DECISIONS.md): the full-screen hero with cards falling through its light; the two browse ads; ONE section of
// moving prices, in place of the sealed shelf, the Premium look and the day's deals; the most popular products with the ways to the rest;
// the kits where the site has them; guides; the ad block; the questions. Nothing else: "less is more" (owner, 2026-11-03).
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
  const shelf = featuredSealed(6);
  // One grid of products: the most popular, then the newest boxes it does not already hold (the list the page's ItemList names).
  const shown = [...popularItems, ...shelf.filter((x) => !popularItems.some((y) => y.id === x.id))];
  // The newest boxes, packs and pre-orders with their stores' prices: the hero's products and the pre-order links.
  const hero = sealedHero();
  const inHand = heroHand([...hero.featured, ...hero.packs]);
  const ads = homeAdsForPage();
  const today = (m?.updatedAt ?? new Date().toISOString()).slice(0, 10);
  const storeCount = SITE.stores.length;
  const hubs = sealedHubs();
  const more = [
    ...["booster-box", "booster-pack"].flatMap((slug) => hubs.filter((h) => h.slug === slug).map((h) => ({ href: `/sealed/${h.slug}`, label: h.label }))),
    ...hero.preorders.map((s) => ({ href: s.href, label: `${s.name} pre-orders` })),
    { href: "/tools/deal-finder", label: "Today's deals" },
    ...(bfSeason(today) ? [{ href: "/black-friday", label: "Black Friday deals" }, { href: "/cyber-monday", label: "Cyber Monday deals" }] : []),
    ...salesInSeason(CORE_SALES, today).map((x) => ({ href: `/${x.slug}`, label: x.linkLabel })),
  ];
  const heading = SITE.sealedOnly ? "Booster Box Prices" : "Card Prices";
  const lead = `Compare prices on ${SITE.gameShort} ${SITE.sealedOnly ? `booster boxes${SITE.kits ? `, decks and ${SITE.kits.label}` : " and decks"}` : "cards"}`;
  const line = homeLine(`${SITE.gameShort} ${heading} ${lead}`);
  const faqs = [
    { q: `What is ${SITE.name}?`, a: `${SITE.name} is a free ${SITE.game} price comparison site. It compares prices for every ${SITE.gameShort} ${SITE.sealedOnly ? "booster box, case and deck" : "card and sealed product"} across TCGplayer, eBay and ${storeCount} online game stores in the US, UK, Canada, Australia and Europe, and updates them every day.` },
    SITE.sealedOnly
      ? { q: `Where is the cheapest place to buy a ${SITE.gameShort} booster box?`, a: `It changes box by box. Search a booster box, case or deck on ${SITE.name} to see every store's price for it, cheapest in-stock first, in your own currency, with a direct link to buy.` }
      : { q: `Where is the cheapest place to buy ${SITE.gameShort} cards?`, a: `It changes card by card. Search a card on ${SITE.name} to see every store's price for it, cheapest in-stock first, in your own currency, with a direct link to buy.` },
    { q: `How often are ${SITE.gameShort} prices updated?`, a: `We read TCGplayer and every store each day, and the site publishes them the same day, so every price page says when its prices were checked (in amber once they are over 12 hours old). ${SITE.sealedOnly ? "eBay listings are re-checked every one to three days, the most popular products first." : `eBay listings for cards worth $${SITE.ebay.minPriceUsd} or more are re-checked every one to four days depending on value and demand.`}` },
    { q: `Is ${SITE.name} free?`, a: `Yes, completely, and you don't need an account. ${SITE.name} is paid for by affiliate commissions: when you buy through some links, the store may pay us a small fee at no cost to you.` },
  ];
  return (
    <div className="home-flow home-tidy flex flex-col gap-14">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Organization", "@id": `${SITE_URL}/#org`, name: SITE.name, url: SITE_URL, logo: `${SITE_URL}/icon.svg` }} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: SITE.name, url: SITE_URL, publisher: { "@id": `${SITE_URL}/#org` }, potentialAction: { "@type": "SearchAction", target: `${SITE_URL}/cards?q={q}`, "query-input": "required name=q" } }} />
      {/* The products on this page, by their own URLs: the most popular, then the sealed shelf (SEO audit, 2026-11-03; 2026-11-20). */}
      {shelf.length + popularItems.length > 0 && (
        <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: `Most popular ${SITE.gameShort} ${SITE.sealedOnly ? "sealed" : "card and sealed"} prices`, itemListElement: shown.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/card/${p.slug}`, name: p.name })) }} />
      )}
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />

      {/* The hero: one full screen (owner, 2026-12-25; DECISIONS.md, "The full-screen hero"): the words, the search and the region on a lit
          stage, today's most-opened products in a hand under them, the ways in at its foot. The h1, the words and the links are the ones
          it always carried; the phone keeps the headline, the bold line and the products (its header has the search and the region). */}
      <Hero art={heroRain(HERO_CARDS, [...hero.featured, ...hero.packs])} ad={<HeroAd data={ads} />} hand={<HeroHand items={inHand} />} ways={<WaysIn links={waysIn()} label={`Popular ${SITE.gameShort} pages`} />}>
        <div className="hidden sm:contents"><CreatorsBubble /></div>
        <ChristmasGifts />
        <CompareTag>Price comparison site · {storeCount} stores</CompareTag>
        <h1 className="hero-h1">
          <span className="text-brand">{SITE.gameShort}</span> {heading}
        </h1>
        <p className="hero-sub">
          <strong className="block text-ink">{lead}</strong>
          {!line.US && <span className="home-more">Price check any {SITE.sealedOnly ? "booster box, case or deck" : "card or sealed product"} and find the cheapest place to buy: live prices from TCGplayer, eBay and {storeCount} stores in the US, UK, Canada, Australia and Europe, in your own currency, updated daily.</span>}
        </p>
        {/* A price first (2026-12-22, lib/home-line.ts): this is the page ChatGPT opens most, and it keeps about 200 characters from
            the h1. The phone keeps the bold line only (home-tidy, globals.css; 2026-11-26). */}
        {line.US && (
          <AnswerLine
            lines={line}
            tail={`Price check any ${SITE.sealedOnly ? "booster box, case or deck" : "card or sealed product"} across TCGplayer, eBay and ${storeCount} stores, updated daily.`}
            className="home-more hero-sub hero-line"
          />
        )}
        <div className="hero-search relative z-30">
          <SearchBox big />
          <SearchTries words={heroTries()} />
        </div>
        {/* The region row, on phones too (owner, 2027-01-01): one line under the search, globals.css `region-strip`. */}
        <div className="region-strip hero-markets">
          <MarketChooser className="justify-center" bare />
        </div>
        {/* The newest released set, as words, at every width (merch, 2026-11-22: /sets/stardust-trails took 147 of 205 views
            in 7 days, more than the home page's 77, and the home named no set). A way in, never a product. */}
        <p className="hero-meta">
          {m ? (
            <>
              {!SITE.sealedOnly && <span className="max-sm:hidden"><b>{m.counts.cards.toLocaleString()}</b> cards</span>}
              <span className="max-sm:hidden"><b>{m.counts.sealed}</b> sealed products</span>
              <span className="max-sm:hidden"><b>{storeCount}</b> stores</span>
              <span className="max-sm:hidden">prices updated <LiveAgo iso={m.updatedAt} initial={ago(m.updatedAt)} /></span>
            </>
          ) : (
            <span className="max-sm:hidden">Prices update daily</span>
          )}
          {upcoming && <Link className="link max-sm:hidden" href={preorderPath(upcoming)}>{upcoming.name} pre-orders →</Link>}
          {latest && <Link href={`/sets/${latest.slug}`} className="link font-semibold">{latest.name} prices →</Link>}
          {SITE.sealedOnly ? <Link href="/sealed" className="link font-semibold">All {m?.counts.sealed ?? ""} sealed products →</Link> : <Link href="/cards" className="link font-semibold">All {m?.counts.cards.toLocaleString() ?? ""} cards in the database →</Link>}
        </p>
      </Hero>

      {/* Two wide browse ads right under the hero (owner, 2026-12-28: "the ad positions to the very, very top"); nothing while the traffic
          gate keeps the ads off. */}
      <BrowseAds data={ads} />

      {/* Multi-game sites (SITE.lines): one tile per game, straight under the hero. */}
      <GameTiles />

      {/* A free day of Premium for coming back (owner, 2026-12-30; components/plans/DayBar.tsx): one slim row, as tall in every state. */}
      <DayBar place="home" className="pl-daily-home" />
      {/* One section of moving prices in place of the sealed shelf, the Premium look and the day's deals (owner, 2026-12-28: "have all of
          that inside the see what's moving before you buy"). */}
      <HomeMoving />
      <LaunchAlertRow set={upcoming} place="home" />

      {/* Most popular (owner, 2026-11-20), with the ways the sealed shelf and the deals row used to give under it. */}
      {popularItems.length > 0 && (
        <Section className="sd" title={`Most popular ${SITE.gameShort} prices`} href={SITE.sealedOnly ? "/sealed" : "/cards"} sub="What shoppers open and buy most right now, each with every store's price." linkLabel={SITE.sealedOnly ? "All sealed" : "All cards"}>
          <TileGrid items={shown} rail />
          <MoreLinks links={more} />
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

      {/* The one ad block, mid-page (owner, 2026-11-25: "Why are the display ads at the very bottom of the site?"): after the
          prices, kits and guides, before the questions; never under the hero or above a price. */}
      <InlineAds page="home" />

      {/* What the site does, shown while the page scrolls: after the ads, the prices and the guides, which stay the page's
          main focus (owner, 2026-12-29). */}
      <HomeStory className="mt-10 sm:mt-16" />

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

/** The way to the rest of a list: plain links under it, wrapping on a phone. */
function MoreLinks({ links }: { links: { href: string; label: string }[] }) {
  return (
    <p className="mt-5 flex flex-wrap gap-x-5 text-sm">
      {links.map((l) => (
        <Link key={l.href} href={l.href} className="link inline-flex min-h-11 items-center font-semibold">
          {l.label} →
        </Link>
      ))}
    </p>
  );
}
