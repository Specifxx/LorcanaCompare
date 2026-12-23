import type { Metadata } from "next";
import Link from "@/components/Link";
import { SITE } from "@/site.config";
import { canon } from "@/lib/site";
import { meta } from "@/lib/data";
import { SaleDeals } from "@/components/SaleDeals";
import { SaleNav } from "@/components/SaleNav";
import { saleDealRows } from "@/lib/sale-deals-data";
import { AnswerParts } from "@/components/AnswerLine";
import { saleDeals, saleLine } from "@/lib/home-line";
import { blackFriday, cyberMonday, EVENT_NAME, holidayFaq, holidayTitleCandidates, longDate, seasonYear, type HolidayEvent } from "@/lib/black-friday";
import { listRegions } from "@/lib/sale-seasons";
import { FamilyCluster } from "@/components/FamilyCluster";
import { fitDescription, fitTitle } from "@/lib/seo-title";
import { IN } from "@/components/SaleSeasonPage";
import { postsAbout } from "@/lib/posts";
import type { Market } from "@/lib/site-types";

// The Black Friday and Cyber Monday pages (DECISIONS.md, "Black Friday page", 2026-11-02, and "Cyber Monday
// page", 2026-11-07): one URL each, kept year after year, so links and rankings carry over. Rebuilt from the
// day's prices like every page; never a "was" price, a countdown or an invented sale. The US rows are the
// deals() under TCGplayer's market price; every other market's rows are its own stores, in its own currency.

const today = () => (meta()?.updatedAt ?? new Date().toISOString()).slice(0, 10);
const OTHER: Market[] = ["UK", "CA", "AU", "EU", "SG"];

function markets(): Market[] {
  const have = new Set(SITE.stores.map((s) => s.market));
  return (["US", ...OTHER] as Market[]).filter((m) => have.has(m));
}

const regions = () => listRegions(markets().map((m) => IN[m]));

/** The deal list, and the line with the deals of it that people want most (lib/home-line.ts): those stay in the list whatever their percentage. */
function dealList(event: HolidayEvent) {
  const top = saleDeals(markets());
  const rows = saleDealRows(event, new Set(top.map((d) => d.key)));
  return { rows, line: saleLine(top.filter((d) => rows.some((r) => r.key === d.key && r.priceCents === d.cents))) };
}

export function holidayMetadata(event: HolidayEvent): Metadata {
  const year = seasonYear(today());
  // The same US rows the page's lede counts, so the title never claims a deal the page does not show.
  const us = dealList(event).rows.filter((r) => r.market === "US");
  const best = Math.max(0, ...us.map((r) => Math.max(r.tcg?.pct ?? 0, r.median?.pct ?? 0)));
  const title = fitTitle(holidayTitleCandidates(event, year, SITE.gameShort, us.length, best));
  const lead = us.length && best ? `${us.length} US ${SITE.gameShort} deals today, up to ${best}% off, from ${SITE.stores.length} stores.` : null;
  if (event === "black-friday") {
    return {
      title,
      description: fitDescription(lead ? `${lead} Black Friday and Cyber Monday ${year} sealed and card prices under TCGplayer's, updated daily.` : `Black Friday and Cyber Monday ${year} ${SITE.game} deals: sealed product and cards that ${SITE.stores.length} stores sell under TCGplayer's market price today, updated every day.`),
      ...canon("/black-friday"),
    };
  }
  return {
    title,
    description: fitDescription(lead ? `${lead} Cyber Monday ${year} booster boxes, sealed and cards under TCGplayer's price, updated daily.` : `Cyber Monday ${year} ${SITE.game} deals: booster boxes, sealed product and cards that ${SITE.stores.length} online stores sell under TCGplayer's market price today, updated every day.`),
    ...canon("/cyber-monday"),
  };
}

export function HolidayDealsPage({ event }: { event: HolidayEvent }) {
  const now = today();
  const year = seasonYear(now);
  const bf = blackFriday(year);
  const cm = cyberMonday(year);
  const asOf = meta()?.updatedAt
    ? new Date(meta()!.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    : null;
  const before = now < (event === "black-friday" ? bf : cm);
  const others = markets().filter((m) => m !== "US");
  const faq = holidayFaq(event, year, { game: SITE.gameShort, stores: SITE.stores.length, regions: regions() });
  // The blog's Black Friday guides, linked from the hub so the two are crawled together (2026-11-07).
  const guides = postsAbout(["Black Friday", "Cyber Monday"]).slice(0, 3);
  const sister = event === "black-friday" ? { href: "/cyber-monday", label: "Cyber Monday deals" } : { href: "/black-friday", label: "Black Friday deals" };
  const page = event;
  // ONE deal list (owner's review, 2026-11-24): the cheapest in-stock store price per product and country, with its saving under
  // TCGplayer's market price (US) and under the middle of the stores (every country); lib/sale-deals*.ts, components/SaleDeals.tsx.
  const { rows, line } = dealList(event);
  const us = rows.filter((r) => r.market === "US");
  const best = Math.max(0, ...us.map((r) => Math.max(r.tcg?.pct ?? 0, r.median?.pct ?? 0)));

  return (
    <article className="flex max-w-5xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="page-title">{SITE.gameShort} {EVENT_NAME[event]} deals {year}</h1>
        {line.length > 0 && <p className="page-lede" data-answer=""><AnswerParts parts={line} /></p>}
        <p className={line.length ? "mt-1 max-w-2xl text-sm text-muted" : "page-lede"}>
          {us.length ? `${us.length} US deals today, up to ${best}% off` : "Store prices under the going price"}, from {SITE.stores.length} stores{asOf && !line.length ? `, updated ${asOf}` : ""}.
          {event === "black-friday" ? ` Black Friday is ${longDate(bf)}, Cyber Monday ${longDate(cm)}.` : ` Cyber Monday is ${longDate(cm)}.`}
          {before ? " Stores often start their sales early." : ""}{" "}
          <a href="#how-we-calculate" className="link">How we calculate</a>
        </p>
        <p className="text-xs text-muted">Store buttons and eBay links are paid links: we may earn a commission, at no cost to you.</p>
      </header>

      <SaleNav
        page={page}
        items={[
          { id: "deals", label: "Deals" },
          { id: "how-we-calculate", label: "How we calculate" },
          { id: "questions", label: "Questions" },
        ]}
      />

      <section id="deals" aria-labelledby="deals-h" className="scroll-mt-28">
        <h2 id="deals-h" className="sr-only">{EVENT_NAME[event]} deals</h2>
        {rows.length ? (
          <SaleDeals rows={rows} siteKey={SITE.key} discordHref={SITE.discordInvite ?? null} page={page} email={!!SITE.priceAlerts} />
        ) : (
          <p className="text-sm text-muted">No product is under TCGplayer&apos;s market price or the other stores&apos; middle price today. This fills in as stores cut prices.</p>
        )}
      </section>

      <FamilyCluster cluster="cards" kind="deal" />
      <section id="how-we-calculate" className="card-surface flex scroll-mt-28 flex-col gap-2 p-4 text-sm">
        <h2 className="sec-title">How we calculate</h2>
        <p>Each row is the cheapest in-stock store price we found for that product in that country (stores only, never eBay or Amazon), and both savings are measured against that one price. &ldquo;Under TCGplayer&rdquo; is 8% to 60% under TCGplayer&apos;s market price, for US products worth $5 or more, in US dollars on both sides. A US price that TCGplayer&apos;s own listing beats by more than 5% is left out.{others.length ? " \u201cUnder other stores today\u201d is at least 10% under the middle price of three or more stores in the same country, in its own currency, never converted." : ""}</p>
        <p>We only see what a store asks when we read its prices, so a sale can start or end between reads; a row read more than 12 hours ago says so. Shipping is the store&apos;s own where we have read it. Always check the price on the store&apos;s page before you buy.</p>
        <p>
          <Link className="link" href={sister.href}>{sister.label} →</Link> · <Link className="link" href="/tools/deal-finder">Deal Finder, with filters →</Link> ·{" "}
          <Link className="link" href="/price-report">Monthly price report →</Link> · <Link className="link" href="/sealed">Every sealed product →</Link>
        </p>
        {guides.map((g) => (
          <p key={g.slug}>
            Read: <Link className="link" href={`/blog/${g.slug}`}>{g.title}</Link>
          </p>
        ))}
      </section>

      <section id="questions" className="flex scroll-mt-28 flex-col gap-3">
        <h2 className="sec-title">{EVENT_NAME[event]} {year}: questions</h2>
        {faq.map((f) => (
          <div key={f.q} className="text-sm">
            <h3 className="font-semibold">{f.q}</h3>
            <p className="text-muted">{f.a}</p>
          </div>
        ))}
      </section>
    </article>
  );
}
