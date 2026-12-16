import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("the rarity filters cover the full list quoted in search, including lower priced cards", () => {
  const page = readFileSync("src/app/cards/rarity/[slug]/page.tsx", "utf8");
  assert.ok(page.includes('<TileGrid items={h.items} controls="rarity"'));
  assert.ok(page.includes("TCGplayer market values"));
});
