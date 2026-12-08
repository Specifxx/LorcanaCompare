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

test("the strip keeps the rails' order (most popular first), up to eight, and shows none under two", () => {
  assert.equal(PHONE_TCG_ON, true);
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
  assert.match(strip, /min-\[1748px\]:hidden/, "hidden by CSS from the rails' width");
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
