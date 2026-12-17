import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { openSetPicks } from "../src/lib/open-set";

const p = (id: number, name: string, sealedType: string | null) => ({ id, name, sealedType });

test("open the set: boxes and cases first, never packs, only products someone sells (2026-12-17)", () => {
  const list = [p(1, "Set Booster Box", "Booster Box"), p(2, "Set Booster Pack", "Booster Pack"), p(3, "Set Booster Box Case", "Case"), p(4, "Set Starter Deck", "Starter Deck")];
  const sold = (id: number) => ({ best: id === 3 ? [] : [{}] });
  assert.deepEqual(openSetPicks(list, sold).map((x) => x.id), [1, 4]);
  assert.deepEqual(openSetPicks(list, () => ({ best: [{}] })).map((x) => x.id), [1, 3]);
  assert.deepEqual(openSetPicks([p(2, "Pack", "Booster Pack")], () => ({ best: [{}] })), []);
});

test("the card page shows the set's box block after the prices, TCGplayer first, cards only", () => {
  const src = readFileSync("src/app/card/[slug]/page.tsx", "utf8");
  assert.match(src, /p\.kind === "card" \? openSetPicks\(sealedInSet\(p\.setId\)/);
  const block = src.indexOf("data-open-set");
  assert.ok(block > src.indexOf('id="prices"'), "after the price section");
  assert.match(src.slice(block, block + 600), /from="card_set_sealed"[\s\S]*paidFirst/);
});
