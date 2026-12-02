import Link from "@/components/Link";
import { SITE } from "@/site.config";
import { meta } from "@/lib/data";
import { saleStrip } from "@/lib/black-friday";
import { StripClose } from "./StripClose";
import { BfModeBar } from "@/components/BfModeBar";
import { TcgSalePopup } from "@/components/TcgSalePopup";
import { goHref } from "@/lib/affiliate";
import { bfModeOn, bfPhase } from "@/lib/bf-mode";
import { TCGPLAYER_STANDING } from "@/lib/offer-calendar";

// One line under the header on every page from 1 November to the day after Cyber Monday, linking the
// Black Friday page, then the Cyber Monday page (lib/black-friday.ts saleStrip; DECISIONS.md, "Black
// Friday strip", 2026-11-07). A plain link in the server HTML: never a pop-up, a countdown or "ends soon".
// For Black Friday itself (lib/bf-mode.ts, owner 2026-11-27) the line becomes the bold Black Friday bar, which falls back to it.
/** The sale line is on today: the pre-order line then stays away, so only ONE promo line sits above a page (UX review, P0 6). */
export const holidayStripOn = () => !!saleStrip((meta()?.updatedAt ?? new Date().toISOString()).slice(0, 10));

export function HolidayStrip() {
  const s = saleStrip((meta()?.updatedAt ?? new Date().toISOString()).slice(0, 10));
  const strip = s ? (
    <div className="relative border-b border-ink-700/60 bg-brand/10" data-holiday-strip={s.event}>
      <p className="mx-auto max-w-7xl truncate px-4 py-1.5 text-center text-xs sm:text-sm pr-10">
        <Link href={s.href} className="hover:text-fg">
          <b>{s.name} {SITE.gameShort} deals</b><span className="hidden sm:inline"> · today&apos;s store prices under TCGplayer, updated daily</span> · <span className="link">see the deals →</span>
        </Link>
      </p>
      {/* ✕ hides the line for 7 days (owner, 2026-11-23 UX review, P0 6: one dismissible line above the title). */}
      <StripClose id={s.event} />
    </div>
  ) : null;
  const now = Date.now();
  const on = bfModeOn(now);
  // After the sale the bar and the card keep running with the offer calendar (lib/offer-calendar.ts, owner 2026-11-28).
  return (
    <>
    <BfModeBar
      on={on} phase={bfPhase(now)} now={now}
      href="/black-friday"
      evergreen={{
        tcgplayer: true,
        title: `${SITE.gameShort} sealed deals`,
        line: "store prices under TCGplayer today",
        href: "/sealed",
        hrefs: { afterChristmas: "/boxing-day", newYear: "/january-sales" },
        ad: (
        <a
          href={goHref({ url: `https://www.tcgplayer.com/search/${SITE.tcgplayerSlug}/product?productLineName=${SITE.tcgplayerSlug}&ProductTypeName=Sealed+Products`, source: "tcgplayer", market: "US" }, undefined, "offer_bar")}
          rel="sponsored nofollow noopener"
          className="underline underline-offset-2"
        >
          <span style={{ color: "#fff" }}>{TCGPLAYER_STANDING.short}</span> · Ad
        </a>
        ),
      }}
      title={`${SITE.gameShort} sealed deals`}
      line="store prices under TCGplayer today"
      ad={
        <a
          href={goHref({ url: `https://www.tcgplayer.com/search/${SITE.tcgplayerSlug}/product?productLineName=${SITE.tcgplayerSlug}&ProductTypeName=Sealed+Products`, source: "tcgplayer", market: "US" }, undefined, "bf_mode")}
          rel="sponsored nofollow noopener"
          className="underline underline-offset-2"
        >
          <span style={{ color: "#fff" }}>TCGplayer sale: 10% store credit on everything</span> · Ad
        </a>
      }
    >
      {strip}
    </BfModeBar>
    {/* TCGplayer's sale card (owner, 2026-11-27): once a visit, never while typing, closes for good (TcgSalePopup.tsx). */}
    <TcgSalePopup slotKey="prompt-slot" dealsHref="/black-friday" offerHref={"/sealed"} gifts={<>
        <a href={goHref({ url: `https://www.tcgplayer.com/search/${SITE.tcgplayerSlug}/product?productLineName=${SITE.tcgplayerSlug}&q=booster+pack&ProductTypeName=Sealed+Products`, source: "tcgplayer", market: "US" }, undefined, "gift_popup")} rel="sponsored nofollow noopener"><b>Stocking stuffers</b><span>Booster packs</span></a>
        <a href={goHref({ url: `https://www.tcgplayer.com/search/${SITE.tcgplayerSlug}/product?productLineName=${SITE.tcgplayerSlug}&q=booster+box&ProductTypeName=Sealed+Products`, source: "tcgplayer", market: "US" }, undefined, "gift_popup")} rel="sponsored nofollow noopener"><b>The big gift</b><span>A booster box</span></a>
        <a href={goHref({ url: `https://www.tcgplayer.com/search/${SITE.tcgplayerSlug}/product?productLineName=${SITE.tcgplayerSlug}&q=starter+deck&ProductTypeName=Sealed+Products`, source: "tcgplayer", market: "US" }, undefined, "gift_popup")} rel="sponsored nofollow noopener"><b>For a new player</b><span>Starter decks</span></a>
        <a href={goHref({ url: `https://www.tcgplayer.com/search/${SITE.tcgplayerSlug}/product?productLineName=${SITE.tcgplayerSlug}&ProductTypeName=Cards`, source: "tcgplayer", market: "US" }, undefined, "gift_popup")} rel="sponsored nofollow noopener"><b>For the collector</b><span>Chase singles</span></a>
      </>}>
      <a href={goHref({ url: `https://www.tcgplayer.com/search/${SITE.tcgplayerSlug}/product?productLineName=${SITE.tcgplayerSlug}&q=booster+box&ProductTypeName=Sealed+Products`, source: "tcgplayer", market: "US" }, undefined, "bf_popup")} rel="sponsored nofollow noopener">Booster boxes</a>
      <a href={goHref({ url: `https://www.tcgplayer.com/search/${SITE.tcgplayerSlug}/product?productLineName=${SITE.tcgplayerSlug}&ProductTypeName=Sealed+Products`, source: "tcgplayer", market: "US" }, undefined, "bf_popup")} rel="sponsored nofollow noopener">All sealed</a>
      <a href={goHref({ url: `https://www.tcgplayer.com/search/${SITE.tcgplayerSlug}/product?productLineName=${SITE.tcgplayerSlug}&ProductTypeName=Cards`, source: "tcgplayer", market: "US" }, undefined, "bf_popup")} rel="sponsored nofollow noopener">Singles</a>
    </TcgSalePopup>
    </>
  );
}

