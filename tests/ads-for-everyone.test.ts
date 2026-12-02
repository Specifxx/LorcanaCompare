// Every visitor sees the same ads (owner, 2026-12-02): signed in, Premium or neither, on every page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("no route gate hides ads on any page", () => {
  assert.equal(existsSync("src/components/AdRouteGate.tsx"), false);
  assert.equal(existsSync("src/lib/ad-free-paths.ts"), false);
  const layout = read("src/app/layout.tsx");
  assert.doesNotMatch(layout, /AdRouteGate|adFreePath/);
  assert.match(layout, /<GutterAds \/>/);
  assert.match(layout, /<PhoneDockAds \/>/);
});

test("premium, account, collection and watches pages carry the page banners", () => {
  for (const d of ["premium", "account", "collection", "watches"]) assert.match(read(`src/app/${d}/page.tsx`), /<InlineAds page=/, d);
});

test("no ad component depends on who is visiting", () => {
  for (const f of ["InlineAds", "GutterAds", "PhoneDock", "TcgSalePopup", "HolidayStrip"]) {
    const src = read(`src/components/${f}.tsx`);
    assert.doesNotMatch(src, /premium|signedIn|useSession|useUser|useMember|usePathname/i, `${f} must not branch on the visitor or the route`);
  }
});
