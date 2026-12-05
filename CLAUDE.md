# Working in this repo

Read `README.md` first. This is Lorcana Compare; Cyberpunk Compare and BandaiCompare run the same engine (Gundam Compare left it for the Dex / MTG Compare
engine on 2026-11-04). Engine code (`src/lib`, `src/app`, `src/components`, `scripts`)
must stay game-agnostic: anything game-specific goes in `src/site.config.ts` or
`src/content/`. When you change the engine, make the same change in the other two repos.

## One engine, three repos

Lorcana Compare, Cyberpunk Compare and BandaiCompare run ONE
engine (Gundam Compare ran it until 2026-11-04, when the owner moved it onto
the Dex / MTG Compare engine, and YGO Compare until 2026-11-06, when it moved there too as a sealed-only
site, and BandaiCompare on 2026-11-08, sealed-only too; none of `Specifxx/GundamCompare`, `Specifxx/ygocompare`
or `Specifxx/bandaicompare` is a sister any more).
`engine.json` lists its files (the code, tests and build config; never
`src/site.config.ts`, `src/content/`, icons, share images, workflows or
`data/`), and they must be byte-identical in all three repos. After an engine
change here, copy it with `scripts/engine-sync.sh ../<sister> ../<sister>`,
run the checks in each and open the PRs together; `npx tsx scripts/engine-drift.ts ../<sister>…`
shows what still differs. The weekly *Engine drift* workflow fails (and
emails the owner) if `main` differs from a sister's `main`. Anything one game
needs is an option in `site.config.ts`, off by default.

Game values that the engine reads live in `src/site.config.ts` as options: `directReferrals` (a store's own referral code, lib/awin.ts), `fetchTcg` (Fetch TCG's game id, foil finish and probe set), `popupSite` (the pop-up test's name) and `christmas.guideHref` / `guideMore` (the Christmas guide link). Site-only files that one game needs are listed in `exclude` in `engine.json`, so the sync never touches them.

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
imports daily and every day's data commit carries the marker; that is the one build a day. Never put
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

## Amazon's price on sealed pages (owner, 2026-11-05)

`scripts/amazon-asins.ts` (daily refresh) finds each sealed product's ASIN on each market's own Amazon, kept only when
`matchSealed` lands on that product; `scripts/fetch-amazon-prices.ts` (first in every build) fetches those prices into the
git-ignored `data/amazon-live/`; `lib/amazon-live.ts` gives the card page its Amazon row's link and 24-hour price. Prices
are never committed, never a sort, cheapest, deal, feed or quick view. Credentials `AMAZON_CREATORS_AU_*` (GitHub + Vercel)
serve every store; a store without API access is skipped. `tests/amazon-api.test.ts`; the ops monitor reads the status.

## Matching

`src/lib/import/match.ts`: a wrong match is worse than none. Every card match
needs the number AND the name (or an exact name inside a named set); ties are
no match; foreign-language products are never matched; a store price under a
quarter or over four times TCGplayer's is dropped. Add a test in
`tests/match.test.ts` for every new title format.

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

## Checks

```
npm run typecheck
npm run lint
npm test
```

Record non-obvious decisions in `DECISIONS.md` (newest at the bottom).
