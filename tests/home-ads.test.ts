// The home page's top (owner, 2026-12-28): the ads right under the hero and inside it, and the falling cards.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { HERO_CARDS } from "../src/content/hero-cards";
import { boxToShow, caseTiles, heroPair, liveListings, takeTurns, type HomeAdData, type HomeTile } from "../src/lib/home-ad-pick";
import { homeAdsPool } from "../src/lib/home-ad-tiles";
import { heroRain, RAIN } from "../src/lib/hero-hand";
import type { HeroItem } from "../src/lib/sealed-hero";

const read = (p: string) => readFileSync(p, "utf8");
const page = read("src/app/page.tsx");
const ads = read("src/components/HomeAds.tsx");
const kit = read("src/components/HomeAdsKit.tsx");
const adCss = read("src/components/home-ads.css");
const css = read("src/app/globals.css");
const show = css.slice(css.indexOf("show:start"), css.indexOf("show:end"));
const tile = (id: number, name: string, cents: number): HomeTile => ({ id, set: null, slug: `p-${id}`, name, image: "x.jpg", cents, currency: "USD", url: "https://example.com" });

test("the hero with its ad and its falling cards, then the two ad cards straight under it", () => {
  const hero = page.slice(page.indexOf("<Hero "), page.indexOf("</Hero>"));
  assert.match(hero, /ad=\{<HeroAd /);
  assert.match(hero, /art=\{heroRain\(HERO_CARDS, /);
  assert.match(page.slice(page.indexOf("</Hero>")), /^<\/Hero>\s*(\{\/\*[\s\S]*?\*\/\}\s*)?<BrowseAds /);
});

test("the traffic gate decides: ads behind ADS_ON, in the page's own data too", () => {
  assert.equal((ads.match(/const on = ADS_ON && !CORE_QUIET && !!data;/g) ?? []).length, 2);
  assert.match(read("src/lib/home-ad-tiles.ts"), /homeAdsForPage = \(\): HomeAdData \| null => \(ADS_ON \? /);
});

test("the ads are tagged, labelled, browser-only links at a reserved height, and never Amazon", () => {
  for (const from of ["home-browse-tcg", "home-browse-ebay", "home-browse-kit", "home-hero-tcg", "home-hero-ebay"]) assert.ok(ads.includes(`"${from}"`), from);
  assert.match(ads, /rel="sponsored nofollow noopener"/);
  assert.doesNotMatch(ads, /href=\{t\.url|href=\{`http/, "every link goes through /go");
  assert.match(ads, /tcgAdPrice\(t\.cents, market\)/, "TCGplayer's price stays in US$");
  assert.doesNotMatch((ads + kit).replace(/\/\/.*$/gm, ""), /amazon/i);
  assert.equal((kit.match(/className="ha-ad"/g) ?? []).length, 2, "the small Ad label, on both");
  assert.match(kit, /\{mounted && sides\.map/);
  assert.match(kit, /\{mounted && tcg &&/);
  assert.match(adCss, /\.ha-browse\s*\{[^}]*height: 15rem/);
  assert.match(adCss, /\.ha-hero\s*\{[^}]*height: 3.75rem/);
});

test("the products are the site's own: a photo, a price above nothing, and eBay only from the listings it holds", () => {
  const pool = homeAdsPool();
  assert.ok(pool.tcg.length >= 5);
  for (const t of [...pool.tcg, ...Object.values(pool.ebay).flat()]) assert.ok(t.image && t.cents > 0 && t.slug && /^https:/.test(t.url), t.name);
  for (const t of pool.tcg) assert.equal(t.currency, "USD");
  assert.doesNotMatch(read("src/app/api/home-ads/route.ts") + read("src/lib/home-ad-tiles.ts"), /api\.ebay\.com|fetch\(/);
});

test("a box most people would buy leads, never the same one twice, cases first (owner, 2026-12-31)", () => {
  const rows = [tile(1, "Set A Booster Box Case", 60000), tile(2, "Set A Booster Box", 12000), tile(3, "Set B Booster Pack", 600)];
  assert.equal(boxToShow(rows)?.id, 2);
  assert.deepEqual(caseTiles(rows).map((r) => r.id), [1, 2, 3]);
  // The hero: one case and one box, the case on eBay where we hold a live listing of one.
  assert.deepEqual([heroPair(rows, []).tcg?.id, heroPair(rows, []).ebay?.id, heroPair(rows, []).ebayLive], [1, 2, false]);
  assert.deepEqual([heroPair(rows, [rows[2], rows[0]]).tcg?.id, heroPair(rows, [rows[2], rows[0]]).ebay?.id, heroPair(rows, [rows[2], rows[0]]).ebayLive], [2, 1, true]);
  assert.deepEqual(takeTurns([1, 2, 3], [9]), [1, 9, 2, 3]);
  const d = { ebay: { US: rows, UK: rows.slice(0, 1) } } as unknown as HomeAdData;
  assert.equal(liveListings(d, "UK").market, "US", "too few on the visitor's own eBay");
  assert.equal(liveListings(null, "AU").tiles.length, 0);
});

test("the falling cards: transform, opacity and filter only, three on a phone, box photos where no card is chosen", () => {
  assert.equal(RAIN, 8);
  assert.match(show, /\.show-drop/);
  for (const k of show.matchAll(/@keyframes [\w-]+ \{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g)) assert.doesNotMatch(k[1], /\b(top|left|width|height|margin)\s*:/, k[0].slice(0, 60));
  assert.ok(HERO_CARDS.length === 0 || HERO_CARDS.length === RAIN);
  const items = [{ image: "a.jpg" }, { image: null }, { image: "a.jpg" }, { image: "b.jpg" }] as Pick<HeroItem, "image">[];
  assert.deepEqual(heroRain([], items), [{ src: "a.jpg", box: true }, { src: "b.jpg", box: true }]);
  assert.equal(heroRain([7], items)[0].box, false);
});

test("no giveaway band on the home page", () => {
  assert.doesNotMatch(page, /home-give|GiveawayHomeBanner|GiveawayStrip|SignInSlides/);
  assert.ok(!existsSync("src/components/giveaway/GiveawayHomeBanner.tsx"));
  assert.doesNotMatch(css, /\.home-give/);
});
