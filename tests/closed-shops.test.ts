// 2026-12-22: seven US and Canadian shops here say on their own pages that they take no online orders or post nothing (Larry's Game Store,
// Cosmic Games, Red Raccoon Games...), and stood as the cheapest on 5 products. DexCompare and MTG Compare publish the list.
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadClosedShops, sellOutClosedShops } from "@/lib/import/closed-shops";
import type { Offer } from "@/lib/site-types";

const now = new Date("2026-12-22T19:30:00Z");
const files = (dex: unknown, mtg: unknown, daily: unknown = null) => async (url: string) => {
  if (url.endsWith("/TCGEmpire/closed-shops/closed-shops.json")) return daily;
  const site = url.includes("/CompareEmpire/") ? "dex" : "mtg";
  if (url.endsWith("/src/data/stores.json")) return [{ key: "cgg", base: "https://www.boardgamesdallas.com/" }, { key: "larrys", base: "https://larrysgamestore.com" }];
  return site === "dex" ? dex : mtg;
};

test("both sisters' closed shops are read by host, for three days", async () => {
  const hosts = await loadClosedShops(now, files({ cgg: "2026-12-22T14:50:00Z", gone: "2026-12-22T14:50:00Z" }, { larrys: "2026-12-22T14:10:00Z" }));
  assert.deepEqual([...hosts].sort(), ["boardgamesdallas.com", "larrysgamestore.com"]);
  assert.deepEqual([...(await loadClosedShops(now, files({ cgg: "2026-12-19T14:50:00Z" }, {})))], [], "last said so over 72 hours ago");
});

test("the daily list adds the shops neither sister reads, by host, but not one that still posts sealed product", async () => {
  const at = "2026-12-22T15:15:50Z";
  const daily = { shops: { "capesandcrepes.com": { at }, "bulwarkgames.co.uk": { at, posts: ["singles", "kits"] }, "posts-boxes.example": { at, posts: ["sealed"] }, "long-ago.example": { at: "2026-12-18T15:15:50Z" } } };
  assert.deepEqual([...(await loadClosedShops(now, files({}, { larrys: "2026-12-22T14:10:00Z" }, daily)))].sort(), ["bulwarkgames.co.uk", "capesandcrepes.com", "larrysgamestore.com"]);
});

test("a list that is missing or unreadable closes nobody, and the other ones still count", async () => {
  assert.deepEqual([...(await loadClosedShops(now, async () => null))], []);
  const mtg = files({}, { larrys: "2026-12-22T14:10:00Z" });
  const hosts = await loadClosedShops(now, async (url) => {
    if (url.includes("/CompareEmpire/") || url.includes("/TCGEmpire/")) throw new Error("timeout");
    return mtg(url);
  });
  assert.deepEqual([...hosts], ["larrysgamestore.com"]);
});

test("every row of a closed shop is sold out, found by its address whatever its key, and no other shop's", () => {
  const row = (source: string): Offer => ({ source, market: "US", currency: "USD", cents: 1997, inStock: true, url: "", title: "" });
  const rows = [[row("lgs"), row("open")], [row("lgs")]];
  const stores = [{ key: "lgs", base: "https://www.larrysgamestore.com" }, { key: "open", base: "https://open.example" }];
  assert.deepEqual(sellOutClosedShops(rows, stores, new Set(["larrysgamestore.com"])), ["lgs"]);
  assert.deepEqual(rows.map((r) => r.map((o) => o.inStock)), [[false, true], [false]]);
  assert.deepEqual(sellOutClosedShops([[row("open")]], stores, new Set()), []);
});
