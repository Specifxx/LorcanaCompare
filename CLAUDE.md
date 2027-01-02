# Working in this repo

Read `README.md` first. This is Lorcana Compare (Disney Lorcana), sealed only since 2026-12-18. Engine code (`src/lib`,
`src/app`, `src/components`, `scripts`) stays game-agnostic: anything game-specific goes in `src/site.config.ts` or `src/content/`.

## Its own engine now (owner, 2026-12-18; DECISIONS.md)

Lorcana Compare runs the **Dex / MTG Compare engine's look**, ported from Gundam Compare, on its own data layer. It is NO LONGER a
sister of Cyberpunk Compare or BandaiCompare: no `engine.json`, no engine sync, no drift check. Change this repo on its own; port
presentation changes from Gundam Compare by hand. Game facts still live in `src/site.config.ts` and `src/content/`.

**Sealed only** (`SITE.sealedOnly`): no single-card pages. Every card URL 301s through `data/public/culled.json` to its set or
`/sealed`; the card hubs, card tools and card-chase guides 301 from `next.config.js` (`RETIRED`). Never add card pages back and
keep the redirect list small (Vercel's routes cap). `tests/sealed-only.test.ts`. Prices go live without a release (`live-data`).

## Deploys are gated — do not add `[deploy]` to commit subjects

**One production build per 12 hours, and production only (owner, 2026-11-02: Vercel spend capped at $5–6 a
day).** `scripts/vercel-ignore-build.sh` skips a `[deploy]` commit within 12 hours of the last production
deployment (it rides the next release); `[urgent]` in the subject shortens that to 8 hours (never less: 2026-11-19, a network ceiling of 57 builds a day), only when the owner says
so. `vercel.json` disables every branch except production (`"**": false`), so no preview is ever built.
Never dispatch a manual release just to ship a merge. DECISIONS.md, 2026-11-02.
**No gap since 2026-12-04 (owner: "get rid of the limit"; "the daily price releases must always ignore the limits"):** the
12-hour and 8-hour gaps are 0 and a price data commit always builds; urgent code releases had kept every site's price release
out on 3 Dec. `[deploy]` in the subject still decides what builds.

Production builds only when the commit SUBJECT carries `[deploy]`
(`scripts/vercel-ignore-build.sh`). **Daily releases (owner, 2026-11-24, reversing the weekly release of 2026-11-19):** `refresh-prices.yml`
imports daily and every day's data commit carries the marker; that is the one build a day (since 2027-01-01 a second run, 18:17 UTC, puts shop prices live with no marker, eBay or Amazon call). Never put
`[deploy]` in a subject on your own initiative. "Push to prod" means land on
`main` and ride the next daily release, unless the owner says it is urgent.
Previews build only with `[preview]` in the subject, when the owner asks.

## No accounts, no database, no email

Since 2026-10-25 the site is price comparison only: no sign-in, no Premium,
no email service and no database. Everything it serves is the
committed JSON under `data/` (`src/lib/data.ts`). The removed features are in
`archive/accounts-premium/` (not built); don't import from it.

**Price alerts are the one exception (owner, 2026-11-02):** the card page's
"Email me when the price drops" form (`PriceAlertForm.tsx`, `SITE.priceAlerts`)
posts to RiftCompare's shared alert service, which keeps the address, emails
and reads this site's static `/alert-feed.json` (`src/lib/alert-feed.ts`) once
a day. This site still stores no address and holds no mail key; never add one.
Keep the feed's price the lowest in-stock store price, never eBay or converted.

## Cost rules (from Rift Compare, where breaking them exhausted Neon projects)

1. Public data stays in committed files under `data/`; don't add a database
   read to any page or route.
2. No `generateStaticParams` that prerenders database- or data-heavy pages at
   build. Card and set pages use an empty list (cached on first visit).
3. No page or route handler revalidates under 21600 seconds (six hours);
   86400 for slow content. A route handler caches through its CDN header.
4. Every database query selects only the columns it needs and is bounded.
5. Never write anything private to `data/` — it is public with the source.

## eBay

One eBay app (5,000 Browse calls/day) is shared with Gundam Compare and
YGO Compare: Lorcana and Gundam 1,150 each, YGO
2,200 (2026-10-28; 1,500 each from the owner's 2026-10-26 split), counted in
`data/state/ebay-usage.json`. Cards under $10 get no call; every
sealed product does. Sealed first (owner, 2026-11-19): every sealed product, most
clicked first, is planned before any card (`sealedFirst`); cards get what is left. The
plan is `planEbayRefresh` in `src/lib/import/ebay.ts`, pinned by
`tests/ebay-plan.test.ts`. The split between eBay sites is `SITE.ebay.marketShares`
(owner's region split, 2026-11-10: US 0.625, UK, Australia and Canada 0.125 each; the US
always runs first). Do not raise `SITE.ebay.dailyBudget` without moving
another site's down by the same amount; the three must total 4,500 or less.

**An eBay title is read whole (2026-12-23, `src/lib/import/ebay-title.ts`):** no part of the product, no opened, damaged or second copy,
no other year, edition, product or set, read from the catalogue's own names; how sellers write is `SITE.ebay.titles`. The price is held to
what five or more shops ask (`ebayBand`). Rules may only refuse. After changing one run `npx tsx scripts/ebay-title-audit.ts --pairs` and
read what it prints by eye; every new title format gets a real title in `tests/ebay-title.test.ts`. Never go back to counting words.

## Amazon's price on sealed pages (owner, 2026-11-05)

`scripts/amazon-asins.ts` (daily refresh) finds each sealed product's ASIN on each market's own Amazon, kept only when
`matchSealed` lands on that product; `scripts/fetch-amazon-prices.ts` (first in every build) fetches those prices into the
git-ignored `data/amazon-live/`; `lib/amazon-live.ts` gives the card page its Amazon row's link and 24-hour price. Prices
are never committed, never a sort, cheapest, deal, feed or quick view. Credentials `AMAZON_CREATORS_AU_*` (GitHub + Vercel)
serve every store; a store without API access is skipped. `tests/amazon-api.test.ts`; the ops monitor reads the status.

## Quick view order (owner, 2026-12-28)

Listings lead it: TCGplayer's under the photo on the left; eBay's at the top on the right, then the price history, then the price rows
(`components/QuickListings.tsx`). Never move them below the rows. An empty TCGplayer block is not drawn; eBay's always is (2027-01-02); no Amazon in them.
**Product pages the same (owner, 2026-12-30):** left photo and name, TCGplayer's listings, the alert, facts; right eBay's listings, price history, price
rows. No best-price box, no jump links. `tests/item-page-order.test.ts`.

## Matching

`src/lib/import/match.ts`: a wrong match is worse than none. Every card match
needs the number AND the name (or an exact name inside a named set); ties are
no match; foreign-language products are never matched; a store price under a
quarter or over four times TCGplayer's is dropped. Add a test in
`tests/match.test.ts` for every new title format.

## Guide and blog thumbnails: a real product photo, always (owner, 2026-12-18)

"Make sure all the guides we output have an image thumbnail of an actual product or card or item ... a requirement for any guide
or blog we write in the future." Every post gets real product photos in `src/content/blog/photos.ts` (TCGplayer product ids of the
boxes, decks or cards it is about, or a store's own product photo from our data, hotlinked, never copied); they are its card
thumbnail, its header picture and its link preview (`blogOgPhoto`). Never a drawn text-only cover, a generic illustration or AI art
as a post's picture. `tests/blog-photos.test.ts` fails a post without one.

## The site watches itself

`ops-monitor.yml` runs `scripts/ops-monitor.ts` every three hours; a failing
check fails the run, and GitHub emails the owner. When you add a scheduled job,
external API or anything with a limit, add a check there.

## URL freeze, and no surprise navigation (owner, 2026-11-17; Grok growth report, items 5 and 9)

- **Public URLs are frozen.** No mass path change (renaming a path pattern, moving a folder of pages, a new slug scheme) ships
  without a redirect map that 301s every old URL to its new one, and a test that pins it. An old URL never 404s.
- **Hosts never change.** An agent never flips a site's host or domain. The one change in force is DexCompare's move to
  dexcompare.io (owner); every other host stays as it is.
- **No pop-unders, no `window.open` on load, no cross-host redirects, no interstitials, no ad-network pop scripts.** The only
  automatic navigation is a same-host market choice, and a click never opens anything but what it names.
- **Two sides, one footer link.** The trading-card and wargame sites (tcgprices, Rift, OP, MTG, Dex, Gundam, Lorcana, YGO, Cyberpunk,
  Bandai, Wargame) are one side of the network; Scent, KaeYoung, Motor, Cam, Figure, Sports cards and Compare Empire are the other.
  A site never lists, tiles, searches or links a site on the other side (`sameSide` in `lib/family-network.ts`, the same file in every
  repo). A page carries at most ONE link to another site of ours, in the footer, to `/our-sites` (brand names, one URL each).
  A contextual link from a guide to another game is allowed when it is natural; a block repeated on every page is not.

## Price history is a Premium feature (owner, 2026-12-30)

Everyone sees 1D and 7D, 7D first; 30D, 3M and All are locked and a press opens a quiet Premium line in place, never by itself
(`lib/history-access.ts`, `components/premium/HistoryGate.tsx`). Never send more than the free week in a page or the quick view's data. A paid
range draws the shops' own prices only, never TCGplayer's, eBay's or Amazon's. `tests/history-access.test.ts`.

## No best-price spotlight (owner, 2026-12-30)

"We should not have like an area ... spotlighting the best price, like buy from, like cheapest at this site ... It should be like a non-biased price row where
you have all the price rows, and we still just have eBay and TCG Play at the very top." No box, sticky bar, button, tile, sentence, title or link picture
names ONE store as the cheapest or the place to buy. Say "From $X · N stores" and link to the rows. Only the rows name stores, with their small tag; a list
of deals on several products may name each row's store. `tests/no-price-spotlight.test.ts`.

## TCGplayer's and eBay's listings lead every page, under its title (owner, 2026-12-30; no side ads since 2027-01-01)

"Why are the TCGPlayer ads listings at the bottom of every page. They should be higher up or on the sides." One strip right UNDER the page's title at every width
(`TitleAds`), never above it, and then no block below the content. A new list or guide page gets `<TitleAds />`. `tests/phone-tcg-ads.test.ts`.
**No side rails (owner, 2027-01-01: "are the ads on the sides doing anything? if not we can get rid of them"):** 4 of ~720 computer buy clicks on five sites.
`GUTTER_ADS_ON` stays false. **TCGplayer first, eBay second, Amazon third (owner, 2027-01-02: "number 1 TCG Player, number 2 would be
eBay, and then number 3 would be Amazon"):** in every strip, ad, pinned row, listing block and buy button. The strip's tiles still take turns, TCGplayer's first. Replaces every older
"eBay first" line. Computer item pages keep their two columns; on a phone TCGplayer's block comes before eBay's. `tests/ebay-attention.test.ts`.

## Three rows first, one button (owner, 2027-01-02)

"CAN WE MAKE THE BUTTON THE SAME - View Deal ... ALL OTHER VIEW DEALS SHOULD BE GREY - BUT THE EBAY AND TCG PLAYER AND AMAZON ONES ARE GREEN"; "EVEN IF THERE ISNT A
PRICE - THE TOP THREE ROWS SHOULD BE 1. TCGPLAYER, 2. EBAY, 3. AMAZON - AND IF THERE IS NO PRICE JUST MAKE THE BUTTON SAY "CHECK ON XXX"". Every price table and quick
view opens with those three rows, always. A price: "View deal". None: a tagged search with "Check on TCGplayer / eBay / Amazon" and no number. Those three buttons are
green, every other store's is grey. With no eBay listing stored, the eBay block shows tagged search tiles (never an API call, never a price). Amazon only ever shows its API's price.
Replaces every older line on button words and colours, "an empty block is not drawn" for eBay, and "no Amazon" in price rows. `tests/three-rows.test.ts`.

## Cases first in every ad (owner, 2026-12-31)

"Cases first as well. Big ticket items"; "a big push for big ticket items worth $600+ like cases". Shop ads open with a sealed item at US$600 or more, then cheaper
cases, a box between each (`lib/case-first.ts`, the same file on every card site). A box's page and quick view offer the same set's sealed case between the
price history and the rows (`components/CaseBuy.tsx`): TCGplayer, then eBay (owner, 2027-01-02). Never guess a case's box count. The home, the cases list and set pages open with cases too. `tests/case-first.test.ts`.

## The home page's moving tiles (owner, 2027-01-02)

`components/home/MovingTiles.tsx` (the same file on all eleven card sites: change every one) sits under the price story, never above an ad or a product row. Real products
and today's prices only; motion follows the scroll and no words are hidden. `tests/moving-tiles.test.ts`.

## Visitor counting waits for a person (owner, 2027-01-02)

Vercel bills every page view and event, and a bot flood cost US$25 in a day. `components/HumanAnalytics.tsx` (the same file on every site) sends nothing until the
visitor's first tap, key, scroll or mouse move. Never mount `<Analytics>` itself. `tests/human-analytics.test.ts`.
**Buy clicks only (owner, 2027-01-02: "only the buy-click events"):** `KEEP_EVENTS` in `lib/human-visit.ts` is all Vercel receives, no page views; any other
`track()` is dropped in the browser, and there is no server-side `track()`. Adding one to the list costs money: the owner's call.

## Checks

```
npm run typecheck
npm run lint
npm test
```

Record non-obvious decisions in `DECISIONS.md` (newest at the bottom).
