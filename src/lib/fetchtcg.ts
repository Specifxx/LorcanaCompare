// Fetch TCG's price of a card in Australia (owner, 2026-11-11; Fetch's partner feed). Read by the card
// page and drawn as a paid row (Ad tag) pinned under eBay, TCGplayer and Amazon since 2026-12-14, when Fetch's referral
// programme started paying us: never ranked, never the cheapest, a deal, an alert, the feed, history or a basket line.
//
// Fetch's terms (Dhanish Semar, 2026-10-28): the feed is for showing Fetch's prices with a link back, and may not be
// passed on. So the 95 MB feed is NEVER committed (data/ is public with the source): scripts/fetch-fetchtcg.ts runs
// first in every build, keeps only this site's game (SITE.fetchTcg.gameId) and writes data/fetch-live/au.json, git-ignored, which this file reads.
// The buy button sends Fetch's own link through /go, which adds our referral code (lib/affiliate.ts fetchAffiliateUrl).
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { SITE } from "@/site.config";

/** The name Fetch gives a card's foil finish (SITE.fetchTcg.foilFinish). */
const FOIL = SITE.fetchTcg?.foilFinish ?? "Foil";

export interface FetchLiveCard {
  /** set name as Fetch writes it */
  s: string;
  /** collector number, "100/204" */
  no: string;
  /** card name */
  n: string;
  /** "Normal" | the foil finish (SITE.fetchTcg.foilFinish) */
  f: string;
  /** condition the price is for (Near Mint, else the best raw condition) */
  c: string;
  /** AUD cents */
  p: number;
  /** Fetch's own page, tracked, used as sent */
  u: string;
}
export interface FetchLiveFile {
  fetchedAt: string;
  cards: FetchLiveCard[];
}
export interface FetchRow {
  /** "Normal" | the foil finish (SITE.fetchTcg.foilFinish) */
  finish: string;
  condition: string;
  priceCents: number;
  url: string;
}
export interface FetchRows {
  rows: FetchRow[];
  /** ISO time the build fetched the feed */
  at: string;
}

export const FETCH_LIVE_FILE = path.join("data", "fetch-live", "au.json");
/** Fetch's prices are ignored once the file is older than this (the page copy is kept a day plus a day by the CDN). */
export const FETCH_MAX_AGE_MS = 3 * 86400e3;

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9+]+/g, "");

/** "001/204" and "1/204" are the same number. */
const numKey = (n: string) => n.toUpperCase().replace(/\s+/g, "").replace(/(^|\/)0+(?=\d)/g, "$1");

let cache: { index: Map<string, FetchLiveCard[]>; at: string } | null | undefined;

function load(): typeof cache {
  if (cache !== undefined) return cache;
  cache = null;
  try {
    const file = path.join(process.cwd(), FETCH_LIVE_FILE);
    if (!existsSync(file)) return cache;
    const f = JSON.parse(readFileSync(file, "utf8")) as FetchLiveFile;
    if (!f || !Array.isArray(f.cards) || typeof f.fetchedAt !== "string") return cache;
    if (Date.now() - Date.parse(f.fetchedAt) > FETCH_MAX_AGE_MS) return cache;
    const index = new Map<string, FetchLiveCard[]>();
    for (const c of f.cards) {
      const k = numKey(c.no);
      const a = index.get(k);
      if (a) a.push(c);
      else index.set(k, [c]);
    }
    cache = { index, at: f.fetchedAt };
  } catch {
    cache = null;
  }
  return cache;
}

/** Fetch names a card by its character alone ("Adam Smasher"); the catalogue adds the title and rarity ("Adam Smasher - Ender of Legends (Epic)"). */
const characterOf = (name: string) => norm(name.split(/\s+-\s+|\s+\(/)[0]);

/**
 * Fetch's listings of exactly this card: the same collector number in the same set (Beta and Retail are different sets,
 * numbered "B001" and "001") AND the same character name. One row per finish (Normal and the foil), the cheapest in-stock
 * listing; two Fetch cards on one number with different names is no row: a wrong price is worse than none.
 */
export function fetchRowsFor(card: { name: string; number: string | null; setName: string | null }): FetchRows | null {
  const l = load();
  if (!l || !card.number || !card.setName) return null;
  const hits = l.index.get(numKey(card.number));
  if (!hits) return null;
  const named = hits.filter((h) => norm(h.s) === norm(card.setName!));
  const who = characterOf(card.name);
  if (!named.length || named.some((h) => characterOf(h.n) !== who)) return null;
  const rows: FetchRow[] = [];
  for (const finish of ["Normal", FOIL]) {
    const h = named.filter((x) => x.f === finish).sort((a, b) => a.p - b.p)[0];
    if (h && h.p > 0) rows.push({ finish, condition: h.c, priceCents: h.p, url: h.u });
  }
  return rows.length ? { rows, at: l.at } : null;
}

const GRADED = /^(psa|cgc|becketts|tag|pcg)\b/i;

/** Cents from Fetch's AUD price (a number in dollars). */
export const cents = (dollars: number) => Math.round(dollars * 100);

/** Near Mint if listed, else the cheapest raw (not graded, not Damaged) condition. */
export function pickCondition(conds: { condition: string; price: number }[]): { condition: string; price: number } | null {
  const raw = conds.filter((c) => c && typeof c.price === "number" && c.price > 0 && !GRADED.test(c.condition) && !/damaged/i.test(c.condition));
  const nm = raw.filter((c) => /^(near mint|mint)$/i.test(c.condition)).sort((a, b) => a.price - b.price)[0];
  return nm ?? raw.sort((a, b) => a.price - b.price)[0] ?? null;
}
