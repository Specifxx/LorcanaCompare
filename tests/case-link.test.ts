import { test } from "node:test";
import assert from "node:assert/strict";
import { caseFor } from "../src/lib/case-link";

const p = (id: number, name: string, sealedType: string, setId = 1) => ({ id, name, slug: `s${id}`, kind: "sealed" as const, sealedType, setId });

test("a unit links its own case by exact name", () => {
  const etb = p(1, "Prismatic Evolutions Elite Trainer Box", "Elite Trainer Box");
  const box = p(2, "Prismatic Evolutions Booster Bundle", "Bundle");
  const etbCase = p(3, "Prismatic Evolutions Elite Trainer Box Case", "Case");
  const bundleCase = p(4, "Prismatic Evolutions Booster Bundle Case", "Case");
  const all = [etb, box, etbCase, bundleCase];
  assert.equal(caseFor(etb, all, () => true)?.id, 3);
  assert.equal(caseFor(box, all, () => true)?.id, 4);
});

test("no case when unbuyable, in another set, a case itself, or only a loose name match", () => {
  const box = p(1, "Romance Dawn Booster Box", "Booster Box");
  const c = p(2, "Romance Dawn Booster Box Case", "Case");
  assert.equal(caseFor(box, [box, c], () => false), null);
  assert.equal(caseFor(box, [box, { ...c, setId: 2 }], () => true), null);
  assert.equal(caseFor(c, [box, c], () => true), null);
  const deck = p(5, "Star Trek Commander Deck - Federation Fleet", "Commander Deck");
  const deckCase = p(6, "Star Trek Commander Deck Case", "Case");
  assert.equal(caseFor(deck, [deck, deckCase], () => true), null);
  const ed = p(7, "Marvel Commander Deck Case (Collector's Edition)", "Case");
  assert.equal(caseFor(p(8, "Marvel Commander Deck", "Commander Deck"), [ed], () => true), null);
});

test("an edition tag both titles carry pairs a box with its own edition's case only", () => {
  const box = p(20, "Everfest Booster Box [1st Edition]", "Booster Box"), first = p(21, "Everfest Booster Box Case [1st Edition]", "Case"), unl = p(22, "Everfest Booster Box Case [Unlimited]", "Case");
  assert.equal(caseFor(box, [box, unl, first], () => true)?.id, 21);
  assert.equal(caseFor(box, [box, unl], () => true), null);
});
