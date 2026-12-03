import { test } from "node:test";
import assert from "node:assert/strict";
import { setCopy } from "../src/content/sets";

// Job D (page scorecard 23 Nov): promo set pages read as thin; they now carry facts and an FAQ of their own.
test("promo sets get promo facts and a FAQ, main sets keep theirs", () => {
  const c = setCopy({ slug: "d23-promos", code: "D23", name: "D23 Promos", releasedOn: "2022-09-11" });
  assert.ok(c);
  assert.deepEqual(c.facts, [{ label: "Product line", value: "Promo cards" }, { label: "Listed on TCGplayer", value: "11 September 2022" }]);
  assert.equal(c.faq.length, 2);
  assert.match(c.faq[0].a, /from 11 September 2022/);
  assert.equal(setCopy({ slug: "x-promos", code: "X", name: "X Promos", releasedOn: null })?.facts.length, 1);
  assert.ok(setCopy({ slug: "ursulas-return", code: "4", name: "Ursula's Return", releasedOn: "2024-05-17" })?.facts.some((f) => f.label === "Core Constructed"));
});
