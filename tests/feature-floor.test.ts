// Front-page placements favour the pricier items (owner, 2026-11-12): the shelf and the deals only carry products at or
// above SITE.featureMinCents (TCGplayer market); cheaper ones stay in the catalogue.
import { test } from "node:test";
import assert from "node:assert/strict";
import { SITE } from "../src/site.config";
import { deals, refCents } from "../src/lib/data";
import { featuredSealed } from "../src/lib/hubs";

test("the featuring floor is set", () => {
  assert.ok((SITE.featureMinCents ?? 0) >= 2000);
});

test("the home shelf holds nothing under the floor", () => {
  for (const p of featuredSealed(12)) assert.ok((refCents(p.id) ?? 0) >= (SITE.featureMinCents ?? 0), p.name);
});

test("today's deals hold nothing under the floor", () => {
  for (const d of deals(40)) assert.ok(d.market >= (SITE.featureMinCents ?? 0), d.p.name);
});

// Owner, 2026-12-18: "Lets just change it to boxes ... and cases - cases are important".
test("the home shelf leads with cases and booster boxes, a set's booster box case before its box; a mistyped 'Case' stays out", async () => {
  const { boxCaseRank } = await import("../src/lib/hubs");
  const p = (name: string, sealedType: string) => ({ name, sealedType }) as Parameters<typeof boxCaseRank>[0];
  assert.equal(boxCaseRank(p("Set Booster Box Case", "Case")), 0);
  assert.equal(boxCaseRank(p("Set Booster Box", "Booster Box")), 1);
  assert.equal(boxCaseRank(p("Set Illumineer's Trove Case", "Case")), 2);
  assert.equal(boxCaseRank(p("Starter Deck 11: Aquatic Assault Display Case", "Case")), 2);
  assert.equal(boxCaseRank(p("Whispers in the Well Case File Cards (1 of 18)", "Case")), -1);
  assert.equal(boxCaseRank(p("Set Booster Pack", "Booster Pack")), -1);
  const shelf = featuredSealed(12);
  const top = (x: (typeof shelf)[number]) => boxCaseRank(x) === 0 || boxCaseRank(x) === 1;
  const firstFill = shelf.findIndex((x) => !top(x));
  if (firstFill >= 0) assert.ok(shelf.slice(firstFill).every((x) => !top(x)), "booster box cases and boxes come before the fill");
});

test("the home shelf lays cases between the ranked boxes so they sit near the top (owner, 2026-12-18)", async () => {
  const { withCases } = await import("../src/lib/sealed-hero");
  assert.deepEqual(withCases(["b1", "c1", "b2", "b3", "c2"], (x) => x.startsWith("c")), ["b1", "c1", "b2", "c2", "b3"]);
  assert.deepEqual(withCases(["b1", "b2"], (x) => x.startsWith("c")), ["b1", "b2"]);
});
