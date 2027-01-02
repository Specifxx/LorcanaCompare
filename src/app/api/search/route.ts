import { SITE } from "@/site.config";
import { NextResponse } from "next/server";
import { products, refCents, setById } from "@/lib/data";
import { money } from "@/lib/format";
import { shortName } from "@/lib/names";
import { tokens } from "@/lib/slug";
import { searchSets } from "@/lib/search-sets";
import { kitBestByMarket, kitImage, kits } from "@/lib/kits";
import { expandAliases, suggestWords } from "@/lib/fuzzy";
import { summaryOf } from "@/lib/data";
import { BX_START } from "@/lib/bx-boot";
import { orderSealed } from "@/lib/sealed-rank";

// A plain function on Vercel caches only through its CDN header (Rift Compare,
// "Cached pages refresh every 6 to 24 hours"): six hours at the edge.
export const dynamic = "force-dynamic";

// Each product's search tokens, built once per server instance: tokenising all
// ~17,000 names on every query cost ~40 ms of CPU per keystroke.
let index: { hay: string[]; set: Set<string> }[] | null = null;
function haystacks() {
  return (index ??= products().map((p) => {
    const hay = tokens(`${p.name} ${setById(p.setId)?.name ?? ""} ${setById(p.setId)?.code ?? ""} ${p.number ?? ""}`);
    return { hay, set: new Set(hay) };
  }));
}

let kitIndex: Set<string>[] | null = null;
/** Model kits (SITE.kits) whose name, grade, scale or JAN hold every word. */
function kitHits(want: string[], limit: number) {
  if (!want.length) return [];
  const all = kits();
  const idx = (kitIndex ??= all.map((k) => new Set(tokens(`${k.name} ${k.grade ?? ""} ${k.scale ?? ""} ${k.jan}`))));
  const out = [];
  for (let i = 0; i < all.length && out.length < limit; i++) {
    const set = idx[i];
    if (!want.every((w) => set.has(w) || [...set].some((h) => h.startsWith(w)))) continue;
    const k = all[i];
    const best = kitBestByMarket(k.jan)[0];
    out.push({ slug: k.slug, href: `/kit/${k.slug}`, name: k.name, set: "Model kit", image: k.image ? kitImage(k.image, 120) : null, price: best ? money(best.cents, best.currency) : "—", kind: "kit", number: null, rarity: null });
  }
  return out;
}

// Every catalogue word and how many products carry it, for "did you mean" (lib/fuzzy.ts; owner, 2026-11-23 UX review, P0 5).
let vocab: Map<string, number> | null = null;
function vocabulary() {
  if (vocab) return vocab;
  vocab = new Map();
  for (const { set } of haystacks()) for (const t of set) vocab.set(t, (vocab.get(t) ?? 0) + 1);
  return vocab;
}
const knownWord = (w: string) => vocabulary().has(w) || [...vocabulary().keys()].some((t) => t.startsWith(w));

// A case, display or "set of N" holds several of the product; its price outranked the box itself, so "booster box" listed
// cases first (owner, 2026-11-26: sealed search must find the product). Multiples rank under the single unit unless the
// words ask for them ("booster box case", "display").
// "Booster Display" is the box itself on Bandai's and Lorcana's shelves, so only a display of decks, tins or packs counts.
const isBulk = (name: string) => /\b(case|set of \d+)\b|\(\d+\s*(boxes|packs|decks)\)|(?<!booster )\bdisplay\b/i.test(name);
const asksBulk = (q: string) => /\b(case|cases|display|displays|set of)\b/i.test(q);

export function GET(req: Request) {
  const u = new URL(req.url);
  const q = (u.searchParams.get("q") ?? "").slice(0, 80);
  const bulkUnwanted = !asksBulk(q);
  // /sealed's keyword box (SealedSearch.tsx) asks for sealed product only.
  const onlySealed = u.searchParams.get("kind") === "sealed";
  const limit = Math.min(60, Number(u.searchParams.get("limit") ?? 8) || 8);
  let want = expandAliases(tokens(q));
  if (u.searchParams.get("kind") === "kit")
    return NextResponse.json({ hits: kitHits(want, limit) }, { headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" } });
  const numQ = q.match(/\d+\s*\/\s*\d+|[A-Z]{1,4}\d{0,2}-\d{2,3}/i)?.[0]?.replace(/\s/g, "").toUpperCase();
  const idQ = /^\s*\d{5,14}\s*$/.test(q) ? q.trim() : null;
  let scored: { s: number; i: number }[] = [];
  const all = products();
  const idx = want.length ? haystacks() : [];
  const run = () => {
    scored = [];
    if (!want.length) return;
    all.forEach((p, i) => {
      if (onlySealed && p.kind !== "sealed") return;
      const { hay, set } = idx[i];
      let hit = 0;
      for (const w of want) if (set.has(w) || hay.some((h) => h.startsWith(w))) hit++;
      if (numQ && p.number?.toUpperCase() === numQ) hit += want.length;
      // A barcode or TCGplayer id typed whole finds its product (lib/gtin.ts): exact only, so "2025" matches no id.
      if (idQ && (p.upc === idQ || (p.upc && p.upc.replace(/^0/, "") === idQ.replace(/^0/, "")) || String(p.id) === idQ)) hit = want.length + 2;
      if (hit < want.length) return;
      const ref = refCents(p.id) ?? 0;
      scored.push({ s: hit * 10 + Math.log10(1 + ref) + (p.kind === "card" ? 0.5 : 0) - (bulkUnwanted && isBulk(p.name) ? 3 : 0), i });
    });
  };
  run();
  // Typo tolerance: nothing matched, so each word the catalogue does not know becomes its nearest known word ("Showing results for").
  let fixed: string | null = null;
  // "gundam booster box": the game's own name is on no product, so a word of it that stops every match is dropped.
  const gameWords = new Set(tokens(`${SITE.game} ${SITE.gameShort}`));
  if (!scored.length && want.some((w) => gameWords.has(w)) && want.some((w) => !gameWords.has(w))) {
    want = want.filter((w) => !gameWords.has(w));
    run();
  }
  if (!scored.length && want.length && !idQ && kitHits(want, 1).length === 0) {
    const better = suggestWords(want, vocabulary(), knownWord);
    if (better) {
      want = better;
      fixed = better.join(" ");
      run();
    }
  }
  // Still nothing: the most widely stocked products instead of a dead end (P0 5, P2 18), flagged so the box says so.
  let popular = false;
  if (!scored.length && want.length && kitHits(want, 1).length === 0) {
    popular = true;
    all.forEach((p, i) => {
      const n = summaryOf(p.id).inStockSources;
      if (n > 0 && p.kind === "sealed") scored.push({ s: n + Math.log10(1 + (refCents(p.id) ?? 0)) / 10, i });
    });
  }
  scored.sort((a, b) => b.s - a.s);
  const hits = scored.slice(0, limit).map(({ i }) => {
    const p = all[i];
    return { slug: p.slug, href: `/card/${p.slug}`, name: shortName(p.name), set: setById(p.setId)?.name ?? "", image: p.image, price: money(refCents(p.id)), kind: p.kind, number: p.number, rarity: p.rarity };
  });
  // Kits fill what the cards leave: "hg aerial" finds the kit, "aerial" the card first.
  const all2 = popular ? hits : [...hits, ...kitHits(want, Math.max(0, limit - hits.length))];
  // Boxes and cases W3 (owner, 2026-12-18; lib/sealed-rank.ts): a search about one set (the top three hits share it, or the query
  // names a sealed type) also returns that set's case and box with a live TCGplayer price, at most two. The browser puts them first
  // only for the programme's "on" arm (SearchBox.tsx), so the CDN copy is one for everyone.
  const top = popular ? [] : scored.slice(0, 3).map(({ i }) => all[i].setId);
  const leadSet = Date.now() >= Date.parse(BX_START) && top.length ? (top.every((x) => x === top[0]) || /\b(box|boxes|case|cases|display|bundle|sealed)\b/i.test(q) ? top[0] : null) : null;
  const lead =
    leadSet != null
      ? orderSealed(
          all.filter((p) => p.setId === leadSet && p.kind === "sealed"),
          (p) => ({ set: String(p.setId), type: `${p.sealedType ?? ""} ${p.name}`, pop: refCents(p.id) ?? 0, live: refCents(p.id) != null }),
          { limit: 2, tiers: [0, 1] },
        ).map((p) => ({ slug: p.slug, href: `/card/${p.slug}`, name: shortName(p.name), set: setById(p.setId)?.name ?? "", image: p.image, price: money(refCents(p.id)), kind: p.kind, number: p.number, rarity: p.rarity }))
      : [];
  // The set the words name, and for a card's number ("GD01-001") the set it is from with its sealed product (lib/search-sets.ts).
  const named = want.length ? searchSets(q, popular ? [] : scored.slice(0, 3).map(({ i }) => all[i].setId), limit) : null;
  if (named?.card) return NextResponse.json({ hits: named.hits, sets: named.sets, card: named.card }, { headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" } });
  return NextResponse.json({ hits: all2, ...(named?.sets.length ? { sets: named.sets } : {}), fixed, popular, ...(lead.length ? { lead } : {}) }, { headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" } });
}
