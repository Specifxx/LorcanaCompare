import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { phoneTcgTiles, PHONE_TCG_MAX, PHONE_TCG_ON } from "../src/components/InlineAds";
import { GUTTER_SHOWN } from "../src/components/GutterAds";
import type { AdTile } from "../src/lib/card-ads";

// The phone TCGplayer strip (owner, 2026-12-08): under the rails' width, the in-page mounts show sealed TCGplayer picks, most
// popular first, from the rails' own /api/rails answer.
const code = (f: string) => fs.readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const tile = (id: number): AdTile => ({ id, slug: `p${id}`, name: `P${id}`, image: `https://img/${id}.jpg`, cents: 100 * id, currency: "USD", url: `https://www.tcgplayer.com/product/${id}`, ref: null });
const payload = (n: number) => ({ ads: { tcgplayer: Array.from({ length: n }, (_, i) => tile(i + 1)) }, adSearch: {} }) as never;

test("the strip keeps the rails' order (most popular first), up to eight, and shows none under two", async () => {
  assert.equal(PHONE_TCG_ON, (await import("../src/lib/traffic-gate")).ADS_ON);
  const tiles = phoneTcgTiles(payload(12));
  assert.equal(tiles.length, PHONE_TCG_MAX);
  assert.deepEqual(tiles.map((t) => t.id), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(phoneTcgTiles(payload(1)), []);
});

test("it shows only where the rails do not, is TCGplayer only, labelled, sponsored, shares the rails' request and never floats", () => {
  const s = code("src/components/InlineAds.tsx");
  const strip = s.slice(s.indexOf("function PhoneTcgAds"));
  // The rails are hidden by the stylesheet up to 1679px: the strip must cover every width they do not (2026-12-09).
  assert.equal(GUTTER_SHOWN, 1680);
  assert.ok(fs.readFileSync("src/app/globals.css", "utf8").includes(`@media (max-width: ${GUTTER_SHOWN - 1}px) { .gutter-ads { display: none; } }`), "the rails start where the strip ends");
  assert.match(s, /GUTTER_ADS_ON \? "min-\[1680px\]:hidden"/, "hidden by CSS from the rails' width");
  assert.match(strip, /\(min-width: \$\{GUTTER_SHOWN\}px\)/);
  assert.match(strip, /loadRails\(\)/, "the rails' sealed picks, one request");
  assert.doesNotMatch(strip, /fetch\(/);
  assert.match(strip, />Ad<\/span>/);
  assert.match(strip, /-phone-tcg`/);
  assert.match(strip, /rel="sponsored nofollow noopener"/);
  assert.match(strip, /height: PHONE_TCG_H/, "height reserved (CLS 0)");
  assert.doesNotMatch(strip, /amazon|ebay|\bfixed\b|sticky/i);
  assert.match(s, /if \(!INLINE_ADS_ON\) return PHONE_TCG_ON \? <PhoneTcgAds/);
  assert.match(code("src/components/GutterAds.tsx"), /loadRails\(\)\.then/, "the rails read the same shared request");
});

test("a set's own page leads with that set's products and says so only when three or more are from it (owner, 2026-12-27)", async () => {
  const { aboutTiles, phoneTcgHeadline } = await import("../src/components/InlineAds");
  const t = (id: number, setId: number) => ({ id, setId, slug: `p${id}`, name: `P${id}`, image: `https://img/${id}.jpg`, cents: 100, currency: "USD", url: `https://www.tcgplayer.com/product/${id}`, ref: null }) as never;
  const about = { id: 7, name: "Set Seven", skip: 3 };
  const out = aboutTiles([t(1, 1), t(3, 7), t(4, 7)], [t(4, 7), t(5, 7), t(6, 7), t(8, 2)], about);
  assert.deepEqual(out.map((x) => x.id), [4, 5, 6, 1], "its own first, no repeat, never the page's own product");
  assert.equal(phoneTcgHeadline(out, about), "Set Seven");
  assert.equal(phoneTcgHeadline(out.slice(1), about), "Popular sealed");
  assert.equal(phoneTcgHeadline(out, null), "Popular sealed");
  assert.deepEqual(aboutTiles([t(1, 1)]).map((x) => x.id), [1]);
});

// 30 Dec 2026 (owner: "Why are the TCGPlayer ads listings at the bottom of every page. They should be higher up or on the sides").
test("the strip leads the page: under the title below the rails' width, compact, its own placement, height reserved", async () => {
  const { TITLE_ADS_ON, TITLE_ADS_H, titleAdsHide, topPage } = await import("../src/components/TitleAds");
  const { GUTTER_ADS_ON } = await import("../src/components/GutterAds");
  const { phoneTcgHide } = await import("../src/components/InlineAds");
  const { ADS_ON } = await import("../src/lib/traffic-gate");
  assert.equal(TITLE_ADS_ON, ADS_ON);
  assert.equal(GUTTER_ADS_ON, false, "no side rails (owner, 2027-01-01: \"if not we can get rid of them\")");
  assert.equal(TITLE_ADS_H, 162);
  assert.equal(titleAdsHide(), GUTTER_ADS_ON ? `min-[${GUTTER_SHOWN}px]:hidden` : "", "hands over to the rails at exactly their width");
  assert.equal(phoneTcgHide(), titleAdsHide());
  assert.equal(topPage("/"), "home");
  assert.equal(topPage("/card/some-box"), "card");
  const s = code("src/components/TitleAds.tsx");
  assert.match(s, new RegExp(`"min-\\[${GUTTER_SHOWN}px\\]:hidden"`), "a literal Tailwind can read");
  assert.equal(s.match(/height: TITLE_ADS_H/g)?.length, 2, "the same height before and after it draws (CLS 0)");
  assert.match(s, /-phone-tcg-top`/);
  assert.match(s, />Ad</);
  assert.match(s, /rel="sponsored nofollow noopener"/);
  assert.match(s, /CORE_QUIET/);
  assert.doesNotMatch(s, /amazon|\bfixed\b|sticky/i);
});

test("every list, set, guide and tool page has the strip once, under its title, and no second block below its content", () => {
  const found = fs.readdirSync("src/app", { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx") && code(`src/app/${f}`).includes("<TitleAds"));
  assert.ok(found.length >= 15, `${found.length} pages`);
  for (const f of found) {
    const t = code(`src/app/${f}`);
    assert.equal(t.match(/<TitleAds/g)?.length, 1, f);
    const h1 = t.search(/<h1/);
    assert.ok(h1 === -1 || h1 < t.indexOf("<TitleAds"), `${f}: under the title`);
    assert.doesNotMatch(t, /<InlineAds /, `${f}: one block`);
  }
  for (const f of ["src/app/page.tsx", "src/app/card/[slug]/page.tsx"]) assert.doesNotMatch(code(f), /<TitleAds/, `${f} has its own places`);
  assert.doesNotMatch(code("src/app/layout.tsx"), /PhoneTopAd|<TitleAds/, "never above a title (owner, 2026-12-21)");
});

test("the rails start under a home page's hero and shop ads, and never follow the scroll", () => {
  assert.match(code("src/components/GutterAds.tsx"), /useRailTop\(wide, /);
  assert.match(code("src/lib/use-rail-top.ts"), /\.had-hero, \.had-browse/);
  assert.doesNotMatch(code("src/lib/use-rail-top.ts"), /"scroll"/);
});
