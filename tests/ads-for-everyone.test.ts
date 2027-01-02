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

// Under the title, never below the content (owner, 2027-01-02: "why is the tcgplayer ad still at the bottom for some pages"). The plans
// page leads with the plans; the account page has the strip once signed in.
test("collection, watches and the signed-in account carry the strip under the title, and no list page has a block at the bottom", () => {
  for (const f of ["app/collection/page", "app/watches/page", "components/premium/SignIn"]) assert.match(read(`src/${f}.tsx`), /<TitleAds \/>/, f);
  for (const d of ["premium", "account", "collection", "watches"]) assert.doesNotMatch(read(`src/app/${d}/page.tsx`), /<InlineAds/, d);
});

test("no ad component depends on who is visiting", () => {
  // TcgSalePopup and AdDock are pop-ups: Premium members never get those (owner, 2026-12-13), so they are tested below instead.
  for (const f of ["InlineAds", "GutterAds", "PhoneDock", "HolidayStrip"]) {
    // GutterAds hands the path to useRailTop, which only measures where the rails start (2026-12-30); it never hides them.
    const src = read(`src/components/${f}.tsx`).replace(/import \{ usePathname \}[^\n]*|useRailTop\(wide, usePathname\(\)/g, "");
    assert.doesNotMatch(src, /premium|signedIn|useSession|useUser|useMember|usePathname/i, `${f} must not branch on the visitor or the route`);
  }
});

test("pop-up ads (the sale pop-up card and the floating dock) never show to Premium members (owner, 2026-12-13)", () => {
  for (const f of ["TcgSalePopup", "AdDock"]) {
    const src = read(`src/components/${f}.tsx`);
    assert.match(src, new RegExp(`export function ${f}\\([^)]*\\) \\{\\s*return \\(\\s*<NoPopupsForPremium>`), `${f} is wrapped in NoPopupsForPremium`);
  }
  const gate = read("src/components/premium/NoPopupsForPremium.tsx");
  assert.match(gate, /p\.status === "out" \|\| p\.status === "free"/, "only signed-out and free visitors get pop-ups");
});
