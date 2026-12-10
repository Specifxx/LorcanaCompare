import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

// A visually hidden label (sr-only, position absolute) inside an unpositioned sideways scroller escapes the scroller's
// clip and widens the whole page on a phone (2026-11-13: 390px pages measured 650-960px wide). Every horizontal
// scroller must be a containing block, so its own overflow clips what it holds.
test("horizontal scrollers are positioned, so hidden labels inside them cannot widen the page", () => {
  const css = readFileSync("src/app/globals.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const rule = css.match(/:where\(([^)]*)\)\s*\{\s*position:\s*relative;?\s*\}/);
  assert.ok(rule, "globals.css needs `:where(.scroller, .overflow-x-auto, …) { position: relative; }`");
  const selectors = rule[1].split(",").map((s) => s.trim());
  for (const cls of [".overflow-x-auto", ".overflow-x-scroll", ".scroller"]) {
    assert.ok(selectors.includes(cls), `${cls} must be in the positioned-scroller rule`);
  }
});

// Ad blockers' generic cosmetic lists hide common "ad-…" class names (display: none from the extension's own sheet). On
// 10 Dec the phone top strip's tile row was `ad-scroll`: with a blocker on, the row vanished and the strip drew as an
// empty 116px box with only its heading (seen live on lorcanacompare.com). Scroller and layout classes must not be named
// like an ad; the strip stays labelled "Ad" in its text and markup (data-ad, aria-label), which is what readers see.
test("no component or stylesheet uses the ad-blocker bait class ad-scroll", () => {
  const files = ["src/app/globals.css", ...readdirSync("src/components", { recursive: true })
    .map((f) => `src/components/${f}`)
    .filter((f) => /\.(tsx|ts|css)$/.test(f))];
  for (const f of files) {
    assert.doesNotMatch(readFileSync(f, "utf8"), /\bad-scroll\b/, `${f} still uses ad-scroll`);
  }
});
