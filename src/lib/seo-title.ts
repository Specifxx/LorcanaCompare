import { SITE } from "@/site.config";

// Titles the way Rift Compare writes them (its card and set pages, DECISIONS.md
// "Titles that fit"): Google cuts a title around 60 characters, so each page
// offers a ladder of candidates, longest and most specific first, and takes the
// first that fits. Each candidate is tried with " | <site>" and then bare, so a
// title keeps the brand when it fits and never gives up words people search for it.

export const TITLE_MAX = 60;

/** The first candidate that fits, as an absolute title (the layout's template would add the brand again). */
export function fitTitle(candidates: string[], max = TITLE_MAX): { absolute: string } {
  const suffix = ` | ${SITE.name}`;
  for (const t of candidates) {
    if (`${t}${suffix}`.length <= max) return { absolute: `${t}${suffix}` };
    if (t.length <= max) return { absolute: t };
  }
  return { absolute: candidates[candidates.length - 1] };
}

/** "Card List: All 120 Cards + Prices" for a set page, the phrase Rift Compare's set pages rank for. */
export function setTitleCandidates(setName: string, cardCount: number, upcoming = false): string[] {
  const g = SITE.gameShort;
  const named = setName.toLowerCase().includes(g.toLowerCase()) ? setName : `${g} ${setName}`;
  // Spoiler season (Rift Compare's best non-brand searches, "riftbound legacy spoilers"): until release day a set with
  // revealed cards is titled for the spoiler search; release day turns it back into the card list at the same URL.
  if (upcoming && cardCount > 0)
    return [`${named} Spoilers: ${cardCount} Cards Revealed + Prices`, `${named} Spoilers: ${cardCount} Cards Revealed`, `${setName} Spoilers: ${cardCount} Cards Revealed`, `${setName} Spoilers`];
  return [
    ...(cardCount > 0 ? [`${named} Card List: All ${cardCount} Cards + Prices`, `${setName} Card List: All ${cardCount} Cards + Prices`] : []),
    `${named} Card List & Prices`,
    `${setName} Card List & Prices`,
    `${setName} Card List`,
  ];
}

/** A sealed-only site's set page (SITE.sealedOnly, YGO Compare's titles): its booster boxes and sealed. */
export function sealedSetTitleCandidates(setName: string): string[] {
  const g = SITE.gameShort;
  const named = setName.toLowerCase().includes(g.toLowerCase()) ? setName : `${g} ${setName}`;
  return [`${named} Booster Box & Sealed Prices`, `${setName} Booster Box & Sealed Prices`, `${setName} Booster Box Prices`, `${setName} Prices`];
}

/**
 * "<Card> <number> Price — <game> <set>", stepping down to the card and its number. With today's reference price
 * (2026-11-10: card pages ranked 5th to 8th for "zz gundam lr+" and the like with 0 clicks in 28 days), the price
 * leads: "<Card> <number> Price: $76.28 — <set>", the one fact the searcher came for, visible in the result itself.
 */
export function cardTitleCandidates(name: string, number: string | null, setName: string | null, sealed: boolean, price: string | null = null): string[] {
  const g = SITE.gameShort;
  // Store names often carry the number already ("Jagd Doga (GD05-057)"): say it once.
  const bare = number ? name.replace(` (${number})`, "") : name;
  const head = number && !sealed && !bare.includes(number) ? `${bare} ${number}` : bare;
  const out: string[] = [];
  // A sealed product's name already carries its set ("Stardust Trails Sleeved Booster Pack"), so the set suffix below
  // is skipped and the title lost the game's name, the word searchers put first ("gundam stardust trails booster box";
  // 2026-11-26, page scorecard Job D: the sleeved pack at position 6.2 with 0 clicks). Lead with it, then fall back.
  const gameless = sealed && !new RegExp(`\\b${g}\\b`, "i").test(bare);
  if (gameless && price) out.push(`${g} ${head} Price: ${price}`);
  if (price) {
    if (setName && !bare.includes(setName)) out.push(`${head} Price: ${price} — ${g} ${setName}`, `${head} Price: ${price} — ${setName}`);
    out.push(`${head} Price: ${price}`);
  }
  // The price outranks the game's name when only one fits.
  if (gameless) out.push(`${g} ${head} Price`);
  if (setName && !bare.includes(setName)) out.push(`${head} Price — ${g} ${setName}`, `${head} Price — ${setName}`);
  out.push(`${head} Price — ${g}`, `${head} Price`, head);
  return out;
}

/** "<Kit> Price: $X (N shops)", stepping down; without a US price it keeps the old "price: compare N shops" wording. */
export function kitTitleCandidates(name: string, price: string | null, stores: number): string[] {
  const out: string[] = [];
  if (price) out.push(`${name} Price: ${price} (${stores} shops)`, `${name} Price: ${price}`);
  out.push(`${name} price: compare ${stores} shops`, `${name} Price`, name);
  return out;
}

export const DESCRIPTION_MAX = 160;

const IN_MARKET: Record<string, string> = { US: "in the US", UK: "in the UK", CA: "in Canada", AU: "in Australia", EU: "in Europe", SG: "in Singapore" };

/**
 * A kit page's meta description (2026-11-21, the site file's backlog item 3): the price and the kit's grade and scale lead,
 * like the title (#177), so the result says what the searcher came for before the click. The price is the US shop price
 * when one has it in stock; else the first other market that does, named (1,513 kit pages had no in-stock US shop,
 * 2026-11-13); else it says the kit is sold out and that a restock email is free. Shops only: never eBay or Amazon.
 * Candidates longest first; the first that fits 160 characters wins, the last is returned whatever its length.
 */
export function kitDescriptionCandidates(o: {
  name: string;
  gradeLabel: string | null;
  scale: string | null;
  jan: string;
  /** The cheapest in-stock shop price and its market, already formatted ("$24.99"). */
  lead: { price: string; market: string; inStockShops: number } | null;
  stores: number;
  alerts: boolean;
}): string[] {
  const facts = [o.gradeLabel, o.scale].filter(Boolean).join(" ");
  const kind = facts ? `${facts} model kit` : "Model kit";
  const shops = (n: number) => `${n} hobby shop${n === 1 ? "" : "s"}`;
  const out: string[] = [];
  if (o.lead) {
    const head = `${o.name} from ${o.lead.price} ${IN_MARKET[o.lead.market] ?? `in ${o.lead.market}`}`;
    const stock = `in stock at ${shops(o.lead.inStockShops)} today`;
    out.push(
      `${head}, ${stock}. ${kind}, compared across ${shops(o.stores)} in the US, UK, Canada and Australia, matched by JAN barcode ${o.jan}.`,
      `${head}, ${stock}. ${kind}, compared across ${shops(o.stores)}, matched by JAN barcode.`,
      `${head}, ${stock}. ${kind}, matched by JAN barcode.`,
      `${head}. ${kind}, matched by JAN barcode.`,
      `${head}.`,
    );
  } else {
    const tail = o.alerts ? " Get a free email when it is back in stock." : "";
    out.push(
      `${o.name}: sold out at the ${shops(o.stores)} we track today. ${kind}, matched by JAN barcode ${o.jan}.${tail}`,
      `${o.name}: sold out at the ${shops(o.stores)} we track today. ${kind}, matched by JAN barcode.${tail}`,
      `${o.name}: sold out at the ${shops(o.stores)} we track today.${tail}`,
      `${o.name}: sold out at the ${shops(o.stores)} we track today.`,
    );
  }
  return out;
}

/**
 * Candidates (longest first): the first that fits 160 characters, else the last. A single string (Lorcana Compare's pages,
 * 2026-11-07, Bing's "meta description too short") is fitted into 120-160 characters by `fitDescriptionText`.
 */
export function fitDescription(candidates: string[] | string, max = DESCRIPTION_MAX): string {
  if (typeof candidates === "string") return fitDescriptionText(candidates);
  return candidates.find((d) => d.length <= max) ?? candidates[candidates.length - 1];
}

/** The first description candidate that fits 160 characters (else the last). */
export function firstThatFits(candidates: string[], max = DESC_MAX): string {
  return candidates.find((d) => d.length <= max) ?? candidates[candidates.length - 1];
}

// Meta descriptions (2026-11-07, Bing's "meta description too short" in the owner's SEO audit): search engines show
// about 120–160 characters, so a short description gains true sentences about the site (the first not already said that
// still fit); a long one ends at its last full sentence inside 160, or at a word with an ellipsis. Never invents a fact.
export const DESC_MIN = 120;
export const DESC_MAX = 160;

/** Site-wide facts a short description can end with, each skipped when the text already says it. */
export function descriptionTails(): { text: string; said: RegExp }[] {
  return [
    { text: `Compare ${SITE.stores.length} ${SITE.gameShort} stores, TCGplayer and eBay.`, said: /\bstores?\b/i },
    { text: "Prices updated daily, in your currency.", said: /\bdaily\b/i },
    { text: "Cheapest in-stock price first.", said: /cheapest/i },
    { text: "Free, no account needed.", said: /\bfree\b|no account/i },
    { text: `${SITE.name}: ${SITE.game} price comparison.`, said: new RegExp(SITE.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") },
  ];
}

/** `base` fitted to 120–160 characters (DESC_MIN–DESC_MAX). */
export function fitDescriptionText(base: string, tails = descriptionTails()): string {
  let out = base.replace(/\s+/g, " ").trim();
  if (out && !/[.!?…]$/.test(out)) out += ".";
  for (const t of tails) {
    if (out.length >= DESC_MIN) break;
    if (t.said.test(out)) continue;
    const next = out ? `${out} ${t.text}` : t.text;
    if (next.length <= DESC_MAX) out = next;
  }
  if (out.length <= DESC_MAX) return out;
  const cut = out.slice(0, DESC_MAX + 1);
  const stop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  if (stop + 1 >= DESC_MIN) return out.slice(0, stop + 1);
  return `${out.slice(0, DESC_MAX - 1).replace(/[\s,;:—–-]+\S*$/, "")}…`;
}

/**
 * A card or sealed page's meta description (2026-11-24, Job D of the 23 Nov page scorecard: /card/ pages at Google
 * position 5 to 8 with 0 clicks in 28 days, e.g. Gundam Bael LR+ 170 impressions). The old one said "Gundam Bael (LR+)
 * (Stardust Trails, LR+) is worth about $22.69 today. Compare 27 live prices…": the rarity twice and a count that mixed
 * eBay, TCGplayer and every market. Like the kit pages (#235) it now leads with the cheapest in-stock STORE price, US
 * first, else the first market that has stock (named), and how many stores have it in stock there, then TCGplayer's
 * market price as the reference. Stores only in the lead: never eBay, TCGplayer or Amazon. Longest candidate first;
 * `fitDescription` takes the first that fits 160 characters.
 */
export function cardDescriptionCandidates(o: {
  name: string;
  number: string | null;
  setName: string | null;
  rarity: string | null;
  sealed: boolean;
  /** TCGplayer market price, formatted ("$22.69"). */
  ref: string | null;
  /** The cheapest in-stock store price and its market, formatted; `preorder` when no store has it yet and this is the cheapest pre-order. */
  lead: { price: string; market: string; inStockStores: number; preorder?: boolean } | null;
  stores: number;
}): string[] {
  const g = SITE.gameShort;
  const bare = o.number ? o.name.replace(` (${o.number})`, "") : o.name;
  const head = o.number && !o.sealed && !bare.includes(o.number) ? `${bare} ${o.number}` : bare;
  // Say the rarity once: store names already carry it ("Gundam Bael (LR+)").
  const rarity = o.rarity && !bare.includes(`(${o.rarity})`) ? o.rarity : null;
  const where = [o.setName, rarity].filter(Boolean).join(", ");
  const what = o.sealed ? `${g} Card Game sealed product` : `${g} Card Game card`;
  const about = where ? `${what} from ${where}` : what;
  const n = (k: number, w: string) => `${k} ${w}${k === 1 ? "" : "s"}`;
  const ref = o.ref ? `TCGplayer market ${o.ref}` : null;
  const out: string[] = [];
  if (o.lead) {
    const place = IN_MARKET[o.lead.market] ?? `in ${o.lead.market}`;
    const at = n(o.lead.inStockStores, "store");
    const lead = o.lead.preorder ? `${head} pre-orders from ${o.lead.price} ${place}, open at ${at}` : `${head} from ${o.lead.price} ${place}, in stock at ${at}`;
    const refPart = ref ? `; ${ref}` : "";
    out.push(
      `${lead}${refPart}. ${about}, compared across ${n(o.stores, "store")} with price history.`,
      `${lead}${refPart}. ${about}, with price history.`,
      `${lead}${refPart}. ${about}.`,
      `${lead}${refPart}.`,
      `${lead}.`,
    );
  } else if (ref) {
    const lead = `${head} price: ${ref}`;
    const stock = o.stores > 0 ? `Sold out at the ${n(o.stores, "store")} we track` : "Not in stock at any store we track yet";
    out.push(
      `${lead}. ${stock}; eBay listings and price history below. ${about}.`,
      `${lead}. ${stock}; eBay listings and price history below.`,
      `${lead}. ${about}.`,
      `${lead}.`,
    );
  } else {
    out.push(
      `${head}: no TCGplayer market price yet. ${about}; store and eBay listings as they appear.`,
      `${head}: no TCGplayer market price yet. ${about}.`,
      `${head}: no TCGplayer market price yet.`,
    );
  }
  return out;
}
