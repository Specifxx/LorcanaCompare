// Listings that carry a sealed product's name and are something else: one card of the set, a pack of its sleeves, the
// deck without its promo card, a pack opened on a stream, a ticket. The matcher (match.ts matchSealed) reads the words a
// title shares with a product and only marks down the ones it doesn't, so "Zowort (C+) - Starter Deck 01: Heroic
// Beginnings" (a US$10 card) was the cheapest US$40 starter deck. Read from every shop's real titles on 2026-12-22: about
// 230 of 2,991 sealed matches on Gundam Compare were single cards, from twelve shops. Refuses only, never matches.
import { tokens } from "@/lib/slug";

/** Words that say what kind of product a name is, or join it up: they never tell one product from another. */
const KIND = new Set([
  "booster", "boosters", "box", "boxes", "pack", "packs", "case", "cases", "display", "displays", "starter", "deck", "decks",
  "set", "sets", "gift", "collection", "bundle", "sleeved", "trove", "kit", "tin", "edition", "release", "pre", "prerelease",
  "the", "of", "and", "a", "an", "in", "into", "to", "on", "for", "with",
]);

export interface CardNames {
  /** Every card's name as words joined by spaces, with and without what stands in brackets. */
  names: ReadonlySet<string>;
  /** The most words a name has. */
  longest: number;
  /** The game's own words ("gundam", "card", "game"): they stand in front of any product. */
  game: ReadonlySet<string>;
}

/** The names of a game's single cards, for `cardInFront`. A name made only of the game's own words ("Gundam" is a card)
 *  or that is also a set's name ("Attack of the Vine!") says nothing about a listing and is left out. */
export function cardNames(cards: Iterable<string>, game: string, sets: Iterable<string>): CardNames {
  const own = new Set([...tokens(game), "tcg", "ccg", "cg"]);
  const setNames = new Set([...sets].map((s) => tokens(s).join(" ")));
  const names = new Set<string>();
  let longest = 0;
  for (const card of cards)
    for (const spelling of [card, card.replace(/\([^)]*\)|\[[^\]]*\]/g, " ")]) {
      const words = tokens(spelling);
      const name = words.join(" ");
      if (!name || words.every((w) => own.has(w)) || setNames.has(name)) continue;
      names.add(name);
      longest = Math.max(longest, words.length);
    }
  return { names, longest, game: own };
}

/** The title's words that stand in front of the product's own name, or null when the name isn't found in it. The own name
 *  is the product's first two telling words, run on: "SEED Strike", "Heroic Beginnings", "Store Tournament". */
export function wordsInFront(title: string, product: string, game: ReadonlySet<string>): string[] | null {
  const filler = (w: string) => KIND.has(w) || game.has(w);
  const telling = tokens(product).filter((w) => !filler(w) && !/^\d+$/.test(w));
  if (!telling.length) return null;
  const words = tokens(title);
  for (let i = 0; i < words.length; i++) {
    if (words[i] !== telling[0]) continue;
    let next = i + 1;
    while (next < words.length && filler(words[next])) next++;
    if (telling.length === 1 || words[next] === telling[1]) return words.slice(0, i);
  }
  return null;
}

/** The card a title opens with, or null: "Amuro Ray (C+) - Starter Deck 01: Heroic Beginnings (ST01)", "2026 Gundam Card
 *  Game—Abyss Gundam #10 Starter Deck 11: Aquatic Assault". A name of one word has to be the first word that isn't the
 *  game's: "G Generation Eternal: Eternal Nexus Booster Box" is no "Eternal". */
export function cardInFront(title: string, product: string, cards: CardNames): string | null {
  const front = wordsInFront(title, product, cards.game);
  if (!front) return null;
  const opens = front.findIndex((w) => !cards.game.has(w) && !/^\d+$/.test(w));
  for (let from = 0; from < front.length; from++)
    for (let to = Math.min(front.length, from + cards.longest); to > from; to--) {
      const name = front.slice(from, to).join(" ");
      if (cards.names.has(name) && (to - from > 1 || from === opens)) return name;
    }
  return null;
}

// What a title says when it sells something else than the product it names, each read in a real shop's title
// (tests/stray.test.ts). A product whose own name says the word is never refused for it.
const OTHER_GOODS: [string, RegExp][] = [
  // "Gundam - Starter Deck 01: Heroic Beginnings (ST01) NM *FOIL*", "The Reforged Crown (Oversized) - Illumineers Quest"
  ["one card", /\bNM\b|\b[Nn]ear [Mm]int\b|\b[Ll]ightly [Pp]layed\b|\b[Ss]ingle [Cc]ard\b|\b[Ss]ingle:|\b[Oo]versized?\b/],
  ["card sleeves", /\bsleeves\b|\bcard sleeve\b|\bsleeve pack\b/i], // never "sleeved booster" or "sleeve booster pack"
  ["a deck box", /\bdeck box\b/i],
  ["a gift box", /\bgift box\b/i],
  ["without its promo or box", /\bbrick\b|\bopen,? no box\b/i], // "(Brick only no promo)", "**BRICK ONLY**"
  ["damaged", /\bdent(?:ed)?\b|\bb[\s-]?(?:grade|stock)\b/i], // "(Ding & Dent)", "Gift Set B Grade"
  // "*BREAK* …", "BREAK004 - Hyperia City - Booster Box ***6 SPOTS***", "Booster Pack Opened Live"
  ["a box break", /\bbreak(?:s|\s?\d+)?\b|\bspots?\b|(?<!\b(?:never|not|not been|never been)\s)\bopened\b/i],
  ["more than the product", /\bcombo\b|\bacrylic\b/i], // "Booster Display + Starter Decks Combo", "Booster Box + Acrylic Case"
  ["not the product", /tickets?\b|\bdeposit\b|\bprice guide\b/i], // "Pack Rush – Combiticket"
  ["not posted", /\bin[\s-]?store (?:only|pick[\s-]?up)\b|\bpick[\s-]?up (?:only|in[\s-]?store)\b|\bnur abholung\b/i],
];
// An option that is a foil finish belongs to a card; "Non Foil" is what card shops put on anything.
const FOIL_OPTION = /(?<!non[\s-]?)\b(?:holo|cold )?foil\b/i;
// One pack sold on the box's page: "Paquet de 12 cartes", "Individual Pack", "Booster pack". Two packs or more are the
// box itself in other words ("Boîte de 24 paquets", "24 Packs").
const ONE_PACK_OPTION = /\b(?:pack|paquets?|sobre|bustina)\b/i;
const HOLDS_PACKS = /\b(?:box|display|case|bo[iî]tes?|caisse|trove|bundle)\b|\b(?:[2-9]|\d{2,})\s*(?:x\s*)?(?:booster\s+)?(?:packs?|paquets?)\b/i;
/** Products that hold packs: an option that is one pack is never them. */
const PACK_HOLDER = /\b(?:box|display|case|trove)\b/i;
// A display holds six decks or more: "Whispers in the Well - Starter Deck - Simba & Megara" at US$17, "Starter Deck
// (both)" and "Starter Deck (set van 2 …)" aren't one. "Ensemble de 8", "8 decks", "Box of 6" are.
const DECK_DISPLAY = /\b(?:deck|starter set)\b.*\bdisplay\b/i;
const WHOLE_DISPLAY = /\bdisplays?\b|\bcase\b|\b(?:set|box|pack|ensemble|bo[iî]te) (?:of|de) (?:[6-9]|\d{2})\b|\b(?:[6-9]|\d{2})[\s-]?(?:x|ct|pcs?|decks?|count)\b/i;

/** Why a listing isn't the sealed product its title was matched to, or null when nothing speaks against it. `option` is
 *  the variant the price is of; the import may have added its words to the end of the title (shopify.ts fetchStore), and
 *  there "Near Mint" says nothing: shops that sell cards write it on their boxes too. */
export function strayListing(title: string, option: string, product: string, cards: CardNames): string | null {
  const own = option && title.endsWith(option) ? title.slice(0, -option.length) : title;
  const card = cardInFront(own, product, cards);
  if (card) return `the card "${card}"`;
  if (FOIL_OPTION.test(option) && !/\bfoil\b/i.test(product)) return "one card";
  if (PACK_HOLDER.test(product) && ONE_PACK_OPTION.test(option) && !HOLDS_PACKS.test(option)) return "one pack of it";
  if (DECK_DISPLAY.test(product) && !WHOLE_DISPLAY.test(title)) return "one deck of the display";
  for (const [what, words] of OTHER_GOODS) {
    if (words.test(product)) continue;
    if (words.test(what === "one card" ? own : title)) return what;
  }
  return null;
}
