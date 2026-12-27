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
  // The rails are hidden by the stylesheet up to 1747px: the strip must cover every width they do not (2026-12-09).
  assert.equal(GUTTER_SHOWN, 1748);
  assert.ok(fs.readFileSync("src/app/globals.css", "utf8").includes(`@media (max-width: ${GUTTER_SHOWN - 1}px) { .gutter-ads { display: none; } }`), "the rails start where the strip ends");
  assert.match(s, /GUTTER_ADS_ON \? "min-\[1748px\]:hidden"/, "hidden by CSS from the rails' width");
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

test("phones see the strip at the top, in the first screen, not below the content (owner, 2026-12-10)", async () => {
  const { PHONE_TOP_ON, PHONE_TOP_H, topPage } = await import("../src/components/PhoneTopAd");
  assert.equal(PHONE_TOP_ON, false, "the top banner ad is gone for good (owner, 2026-12-21)");
  assert.equal(PHONE_TOP_H, 116);
  assert.equal(topPage("/"), "home");
  assert.equal(topPage("/card/some-box"), "card");
  const { readFileSync } = await import("node:fs");
  const s = readFileSync("src/components/PhoneTopAd.tsx", "utf8");
  const top = s.slice(s.indexOf("export function PhoneTopAd"));
  assert.match(top, /md:hidden/, "phones only");
  assert.match(top, /height: PHONE_TOP_H/, "height reserved (CLS 0)");
  assert.match(top, /loadRails\(\)/, "the rails' picks, one shared request");
  assert.match(top, /-phone-tcg-top`/);
  assert.match(top, />Ad</);
  assert.doesNotMatch(top, /amazon|ebay|\bfixed\b|sticky/i);
  assert.match(readFileSync("src/components/InlineAds.tsx", "utf8"), /PHONE_TOP_ON && !CORE_QUIET \? "max-md:hidden"/, "the lower strip leaves phones to the top one only while that is on");
  const layout = readFileSync("src/app/layout.tsx", "utf8");
  assert.ok(layout.indexOf("<PhoneTopAd />") > -1 && layout.indexOf("<PhoneTopAd />") < layout.indexOf("{children}"), "above the page");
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

test("it hides only where another TCGplayer block really shows: with the rails and the top strip off, every width has it (2026-12-27)", async () => {
  const { phoneTcgHide } = await import("../src/components/InlineAds");
  const { GUTTER_ADS_ON } = await import("../src/components/GutterAds");
  assert.equal(Boolean(GUTTER_ADS_ON), false);
  assert.equal(phoneTcgHide(), "");
});

