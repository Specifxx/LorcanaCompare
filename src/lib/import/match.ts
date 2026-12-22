// Matches a store's product title to a catalogue product. Pure (no I/O), so
// tests/match.test.ts can pin it against real store titles.
//
// The rule that matters most is the same one Rift Compare learned the hard way:
// a WRONG match is worse than no match. A wrong match puts a $3 common's price
// on a $300 Enchanted card's page with a buy button on it. So every match needs
// the card number AND the name, and a tie between two products is no match.
import type { Product, SetInfo } from "@/lib/site-types";
import { tokens } from "@/lib/slug";
import { sealedTypeOf } from "./tcgcsv";

const STOP = new Set([
  "the", "a", "of", "and", "disney", "lorcana", "tcg", "card", "game", "gundam", "single", "singles",
  "english", "en", "nm", "near", "mint", "foil", "holo", "holofoil", "cold", "normal", "non",
  "booster", "set", "chapter", "yu", "gi", "oh", "yugioh", "konami", "cyberpunk",
]);

// Words that mark a variant printing on the product name itself. A title that
// lacks the product's marker (or carries one the product lacks) is a different
// product — "Elsa (Enchanted)" vs "Elsa", "Gundam (LR+)" vs "Gundam".
const VARIANT_MARKERS = [
  "enchanted", "iconic", "epic", "promo", "alternate", "alt", "parallel", "lr+", "lr++", "r+", "u+",
  "c+", "c++", "oversized", "jumbo", "serialized", "signature", "showcase",
];

export interface MatchIndex {
  byNumber: Map<string, Product[]>;
  /** "setId|n" → products, for titles that give "(0017)" and name the set elsewhere. */
  bySetNumber: Map<string, Product[]>;
  /** "setId|full normalised name" → products, for titles with no number at all. */
  bySetName: Map<string, Product[]>;
  /** set code ("13", "Q1") and name initials ("TFC") → set ids */
  setByCode: Map<string, number[]>;
  sealed: Product[];
  setName: Map<number, string[]>;
  style: NumberStyle;
  /** Every rarity in the catalogue plus aliases, longest first (rarityMustAgree only). */
  rarities: { name: string; re: RegExp }[] | null;
  /** SITE.setEditions, or null when the game has none. */
  editions: SetEdition[] | null;
  /** set id → the edition word its name carries ("beta"), or null. */
  setEdition: Map<number, string | null>;
  /** SITE.setNameMustAgree: set id → its name run together without stop or
   *  edition words ("welcometonightcity"), or null when the option is off. */
  setCompact: Map<number, string> | null;
}

/** A game that prints one set in several editions with the same card and
 *  product names (Cyberpunk TCG's "Welcome to Night City - Beta" and
 *  "- Retail"). The edition word is taken out of the set's and the sealed
 *  product's names for matching, and a title must be read as the product's
 *  own edition: it names the word, or matches `implied` ("36 packs" is the
 *  Beta box), or names none and the product's edition is the `default` one.
 *  A title that points at two editions matches neither. */
export interface SetEdition {
  word: string;
  implied?: RegExp;
  default?: boolean;
}

export type NumberStyle = "fraction" | "code" | "ygo" | "plain" | "series";

// "series": the "code" numbers ("FB11-084", "BT25-104 SEC") plus series
// numbers, a title code, a print version and the number: "UE24BT/REZ-1-053",
// written "REZ-1-053" by stores, keyed without the set prefix ("REZ-1-053";
// action points "REZ-1-AP05"). The version stays in the key: "-1-" and "-2-"
// are different sets of one series.
const SERIES_NUM = /(?<![A-Z0-9])([A-Z]{2,4}\d?)-(\d)-(\d{3}|AP\d{2})(?![A-Z0-9])/g;
const CODE_NUM = /\b([A-Z]{1,4}\d{0,2}[A-Z]?)-(\d{2,3}[A-Z]?)\b/g;

// Yu-Gi-Oh! numbers: set code, an optional language, the number —
// "LOB-EN005", "RA01-EN008", "YGLD-ENA01", old "LOB-005" and European
// "LOB-E005". The language stays in the key: an "EN" card and an "E" or
// unmarked one are different printings, and any other language ("LOB-DE005",
// "RA01-AE008") never produces a key, so it can never match.
const YGO_NUM = /(?<![A-Z0-9])((?=[A-Z0-9]*[A-Z])[A-Z0-9]{2,5})-(EN|E)?([A-Z]?)(\d{2,3})(?![A-Z0-9])/g;
const ygoKey = (m: RegExpMatchArray) => `${m[1]}-${m[2] ?? ""}${m[3]}${m[4].padStart(3, "0")}`;

// Plain numbers (Cyberpunk TCG): "001" in the Retail print, "B001" in the
// Beta one, with no set code or total. The letter stays in the key; three
// digits only, so "24 packs", "ST01" and years never read as a number.
const PLAIN_NUM = /(?<![A-Z0-9/])([A-Z]?)(\d{3})(?![A-Z0-9/])/g;

export function numberKey(n: string, style: NumberStyle): string | null {
  if (style === "plain") {
    const m = n.trim().toUpperCase().match(/^([A-Z]?)(\d{1,3})$/);
    return m ? `${m[1]}${m[2].padStart(3, "0")}` : null;
  }
  if (style === "ygo") {
    const m = [...n.toUpperCase().matchAll(YGO_NUM)][0];
    return m ? ygoKey(m) : null;
  }
  if (style === "series") {
    const u = n.toUpperCase();
    const s = [...u.matchAll(SERIES_NUM)][0];
    if (s) return `${s[1]}-${s[2]}-${s[3]}`;
    const c = [...u.matchAll(CODE_NUM)][0];
    return c ? `${c[1]}-${c[2].padStart(3, "0")}` : null;
  }
  if (style === "code") {
    const m = n.toUpperCase().match(/\b([A-Z]{1,4}\d{0,2}[A-Z]?)-(\d{2,3}[A-Z]?)\b/);
    return m ? `${m[1]}-${m[2].padStart(3, "0")}` : null;
  }
  const m = n.match(/(\d{1,3})[a-z]?\s*\/\s*(P?\d{1,3})/i);
  if (m) return `${parseInt(m[1], 10)}/${m[2].toUpperCase().replace(/^0+/, "")}`;
  return null;
}

/** Every number-looking token in a store title. */
export function numbersInTitle(title: string, style: NumberStyle): string[] {
  const out = new Set<string>();
  if (style === "plain") {
    for (const m of title.toUpperCase().matchAll(PLAIN_NUM)) out.add(`${m[1]}${m[2]}`);
  } else if (style === "ygo") {
    for (const m of title.toUpperCase().matchAll(YGO_NUM)) out.add(ygoKey(m));
  } else if (style === "series") {
    const u = title.toUpperCase();
    for (const m of u.matchAll(SERIES_NUM)) out.add(`${m[1]}-${m[2]}-${m[3]}`);
    for (const m of u.matchAll(CODE_NUM)) out.add(`${m[1]}-${m[2].padStart(3, "0")}`);
  } else if (style === "code") {
    for (const m of title.toUpperCase().matchAll(/\b([A-Z]{1,4}\d{0,2}[A-Z]?)-(\d{2,3}[A-Z]?)\b/g))
      out.add(`${m[1]}-${m[2].padStart(3, "0")}`);
  } else {
    for (const m of title.matchAll(/(\d{1,3})[a-z]?\s*\/+\s*(P?\d{1,3}|[A-Z]{1,3}\d{0,3})(?![A-Za-z])/gi))
      out.add(`${parseInt(m[1], 10)}/${m[2].toUpperCase().replace(/^0+/, "")}`);
  }
  return [...out];
}

function baseName(name: string): string[] {
  const all = tokens(name.replace(/\([^)]*\)/g, " ").replace(/\[[^\]]*\]/g, " "));
  const kept = all.filter((t) => !STOP.has(t));
  // "Gundam" alone is a real card name: never let the stop list empty it.
  return kept.length ? kept : all;
}

function markers(s: string): Set<string> {
  const lower = s.toLowerCase();
  const out = new Set<string>();
  for (const m of VARIANT_MARKERS) {
    const re = m.includes("+")
      ? new RegExp(`(^|[^a-z+])${m.replace(/\+/g, "\\+")}(?!\\+)`)
      : new RegExp(`\\b${m}\\b`);
    if (re.test(lower)) out.add(m);
  }
  return out;
}

const GENERIC_ALT = ["parallel", "alt", "alternate"];

/** Do the title's variant words describe this product's variant? A generic
 *  "parallel" / "alt art" in the title stands for whichever "+" rarity the
 *  product carries (Gundam's LR+, R+…). */
export function markersAgree(productName: string, rarity: string | null, title: string): boolean {
  const pm = markers(productName);
  const tm = markers(title);
  const rarityWord = (rarity ?? "").toLowerCase();
  const generic = GENERIC_ALT.some((g) => tm.has(g));
  for (const g of GENERIC_ALT) tm.delete(g);
  const productPlus = [...pm].filter((m) => m.includes("+"));
  const productAlt = GENERIC_ALT.some((g) => pm.has(g));
  for (const g of GENERIC_ALT) pm.delete(g);
  if (generic) {
    if (!productPlus.length && !productAlt) return false;
    if (![...tm].some((m) => m.includes("+"))) for (const m of productPlus) tm.add(m);
  } else if (productAlt) {
    return false;
  }
  for (const m of pm) if (!tm.has(m)) return false;
  for (const m of tm) if (!pm.has(m) && m !== rarityWord && !rarityWord.split(" ").includes(m)) return false;
  return true;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Rarity names (and aliases) as whole-phrase patterns, longest first, so
 *  "Quarter Century Secret Rare" wins over "Secret Rare" and "Rare". Full
 *  names and multi-word aliases match in any case; one-word aliases ("QCSR",
 *  "UR") only as written. */
export function rarityPatterns(names: string[], aliases: Record<string, string[]> = {}): { name: string; re: RegExp }[] {
  const out: { name: string; text: string; re: RegExp }[] = [];
  for (const n of new Set(names)) out.push({ name: n, text: n, re: new RegExp(`(^|[^A-Za-z0-9])${esc(n)}(?![A-Za-z0-9])`, "i") });
  for (const [n, list] of Object.entries(aliases))
    for (const a of list) out.push({ name: n, text: a, re: new RegExp(`(^|[^A-Za-z0-9])${esc(a)}(?![A-Za-z0-9])`, /\s/.test(a) ? "i" : "") });
  return out.sort((a, b) => b.text.length - a.text.length).map(({ name, re }) => ({ name, re }));
}

/** The rarity a title names, with the card's own name taken out first (so
 *  "Rare Metal Dragon" names no rarity), or null. */
export function rarityInTitle(title: string, productName: string, rarities: { name: string; re: RegExp }[]): string | null {
  let t = ` ${title} `;
  const base = productName.replace(/\([^)]*\)/g, " ").trim();
  if (base) t = t.replace(new RegExp(esc(base), "ig"), " ");
  for (const r of rarities) if (r.re.test(t)) return r.name;
  return null;
}

/** For rarityMustAgree games: a title that names a rarity must name this one. */
export function rarityAgrees(p: Product, title: string, rarities: { name: string; re: RegExp }[] | null): boolean {
  if (!rarities || !p.rarity) return true;
  const named = rarityInTitle(title, p.name, rarities);
  return named == null || named.toLowerCase() === p.rarity.toLowerCase();
}

export interface IndexOptions {
  rarityMustAgree?: boolean;
  rarityAliases?: Record<string, string[]>;
  setEditions?: SetEdition[];
  setNameMustAgree?: boolean;
}

/** The edition a title points at: a word, null (none, and no default), or
 *  false when it points at more than one. */
export function titleEdition(title: string, editions: SetEdition[]): string | null | false {
  const have = new Set(tokens(title));
  const named = editions.filter((e) => have.has(e.word) || e.implied?.test(title)).map((e) => e.word);
  if (named.length > 1) return false;
  if (named.length === 1) return named[0];
  return editions.find((e) => e.default)?.word ?? null;
}

/** Is this product in the edition the title points at? Products of a set
 *  with no edition word always are. */
export function editionAgrees(p: Product, title: string, idx: MatchIndex): boolean {
  if (!idx.editions) return true;
  const own = idx.setEdition.get(p.setId) ?? null;
  if (own == null) return true;
  return titleEdition(title, idx.editions) === own;
}

export function buildIndex(products: Product[], sets: SetInfo[], style: NumberStyle, opts: IndexOptions = {}): MatchIndex {
  const byNumber = new Map<string, Product[]>();
  const bySetNumber = new Map<string, Product[]>();
  const bySetName = new Map<string, Product[]>();
  const sealed: Product[] = [];
  for (const p of products) {
    if (p.kind === "sealed") {
      sealed.push(p);
      continue;
    }
    const nk = `${p.setId}|${tokens(p.name).join(" ")}`;
    if (!bySetName.has(nk)) bySetName.set(nk, []);
    bySetName.get(nk)!.push(p);
    // Promo sets number their cards plainly ("25", no total): they get no
    // number key, but a title that names the set and the number can still
    // reach them through bySetNumber (fractionFallback). Letter-suffixed
    // numbers ("24A" / "24B") are left out on purpose.
    if (style === "fraction" && p.number && /^\d{1,3}$/.test(p.number.trim())) {
      const sk = `${p.setId}|${parseInt(p.number, 10)}`;
      if (!bySetNumber.has(sk)) bySetNumber.set(sk, []);
      bySetNumber.get(sk)!.push(p);
      continue;
    }
    const k = p.number ? numberKey(p.number, style) : null;
    if (!k) continue;
    if (!byNumber.has(k)) byNumber.set(k, []);
    byNumber.get(k)!.push(p);
    const bare = parseInt(k, 10);
    if (style === "fraction" && bare) {
      const sk = `${p.setId}|${bare}`;
      if (!bySetNumber.has(sk)) bySetNumber.set(sk, []);
      bySetNumber.get(sk)!.push(p);
    }
  }
  const editions = opts.setEditions?.length ? opts.setEditions : null;
  const editionWords = new Set((editions ?? []).map((e) => e.word));
  const setEdition = new Map<number, string | null>(
    sets.map((s) => [s.id, tokens(s.name).find((t) => editionWords.has(t)) ?? null]),
  );
  const setName = new Map(sets.map((s) => [s.id, tokens(s.name).filter((t) => !STOP.has(t) && !editionWords.has(t))]));
  const setByCode = new Map<string, number[]>();
  const addCode = (c: string, id: number) => {
    const k = c.toUpperCase();
    if (!k) return;
    if (!setByCode.has(k)) setByCode.set(k, []);
    if (!setByCode.get(k)!.includes(id)) setByCode.get(k)!.push(id);
  };
  for (const st of sets) {
    addCode(st.code, st.id);
    const words = st.name.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
    if (words.length >= 2) addCode(words.map((w) => w[0]).join(""), st.id);
  }
  const rarities = opts.rarityMustAgree
    ? rarityPatterns(products.map((p) => p.rarity).filter((r): r is string => !!r), opts.rarityAliases)
    : null;
  const setCompact = opts.setNameMustAgree
    ? new Map([...setName].map(([id, t]) => [id, t.join("")] as [number, string]).filter(([, c]) => c.length >= 6))
    : null;
  return { byNumber, bySetNumber, bySetName, setByCode, sealed, setName, style, rarities, editions, setEdition, setCompact };
}

/** SITE.setNameMustAgree (Cyberpunk Compare, 2026-11-19): a title that names
 *  ANOTHER set and not the product's own is a different printing. Mint
 *  Collectables' "Adam Smasher - Ender of Legends - 001 - Welcome to Night City
 *  Retail Foil" (A$3.50, the main set's Epic, whose name carries "(Epic)") sat
 *  on the Pre-Release Retail promo's page (US$8.81) because the promo's plain
 *  name was the only one left. Set names are compared run together, so
 *  "Prerelease" names "Pre-Release Retail". Refuses only. */
export function setNameAgrees(p: Product, title: string, idx: MatchIndex): boolean {
  if (!idx.setCompact) return true;
  const compact = tokens(title).filter((t) => !STOP.has(t)).join("");
  const own = idx.setCompact.get(p.setId);
  if (own && compact.includes(own)) return true;
  for (const [id, c] of idx.setCompact) if (id !== p.setId && c !== own && compact.includes(c)) return false;
  return true;
}

function overlap(need: string[], have: Set<string>): number {
  if (!need.length) return 0;
  return need.filter((t) => have.has(t)).length / need.length;
}

export interface MatchResult {
  product: Product;
  score: number;
}

// Non-English product. The catalogue (TCGplayer) is English; a Japanese box
// at a third of the price on an English box's page is the classic bad match.
// "JPN" was missing until 2026-11-08 (Gundam Compare: a store's "... [GD06]
// JPN" box at a third of the price sat on the English box's page). Japanese,
// Chinese and Korean script count too.
const FOREIGN = /\b(japanese|japan|jpn|jap|jp|chinese|simplified|traditional|chn|french|fran[cç]ais|german|deutsch|italian|italiano|spanish|espa[nñ]ol|korean|kor|portuguese|thai|indonesian)\b/i;
// "(FR)" and "[DE]" sat inside FOREIGN's \b…\b until 2026-12-22, where a bracket after a space never matched:
// "Booster Box (FR)" read as English. A bracketed language tag is read on its own; "(EN/DE)" is two languages.
const FOREIGN_TAG = /[([]\s*(?:fr|de|it|es|pt|jp|cn|kr|ita|vf)\s*[)\]]/i;
// The same languages named in a shop's own language: "japonais", "Japanisch", "version française" (TCG Prices' list).
const FOREIGN_NAMED =
  /\b(?:japanse?|japansk\w*|japon(?:ais|aise|es|esa)|japanisch\w*|giapponese|koreanisch\w*|coreen(?:ne)?|corean[oa]|chinoise?|chinesisch\w*|chinees|cinese|chino|francaise|francese|allemande?|tedesco)\b|japon[êé]s|japón|cor[ée]en|française/i;
const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
// A language code that ENDS a shop's title, in capitals, after a dash or bare (2026-12-22, each read on the shop's own page): "Armory Deck:
// Boltyn - ITA", "Flesh and Blood - Deck Chapitre 1 - Kayo - FR", "Riftbound Origins - display 24 boosters - FR JCC" (JCC is French for TCG),
// "... Twin Suns Deck DE". A title that says English as well ("EN / DE") is two languages, and a bare "IT" is a word ("CAN YOU MAKE IT").
const FOREIGN_END = /\s(?:[-–—|/]\s*)?(?:FR|VF|DE|DEU|GER|ITA|ES|ESP|PT|JP|JPN|CN|CHS|CHT|KR)(?:\s+(?:JCC|TCG|TCC|GCC))?\s*$|\s[-–—|]\s*IT\s*$/;
const ENGLISH_TOO = /\bENG?\b|\b(?:[Ee]nglish|ENGLISH|[Ee]nglisch|[Aa]nglais|[Ii]nglese|[Ii]ngl[eé]s|[Ee]ngels)\b/;
// The same codes standing alone between two separators: "Lorcana TCG:  CN - Into The Inklands - Set 03 Booster Box" (S$40 beside the English
// box), "LORCANA - SHIMMERING SKIES - STARTER DECK - FR - CIEL SCINTILLANT", "Into The Inkdark - Booster Box - ITA - PREORDINE".
const FOREIGN_BETWEEN = /(?:^|[-–—|:])\s*(?:FR|VF|DE|DEU|GER|ITA|ES|ESP|PT|JP|JPN|CN|CHS|CHT|KR)\s*[-–—|]/;
const endsForeign = (title: string) => (FOREIGN_END.test(title) || FOREIGN_BETWEEN.test(title)) && !ENGLISH_TOO.test(title);
export const isForeign = (title: string) =>
  FOREIGN.test(title) || FOREIGN_TAG.test(title) || FOREIGN_NAMED.test(title) || CJK.test(title) || endsForeign(title);

/** The listing's own URL slug ("...-gd06-jpn"): a store that keeps the
 *  language only in the handle is still a foreign product. Read for the
 *  language only, never for the set: stores duplicate a listing and retitle
 *  it, so "freedom-ascension-booster-box-gd05-copy" can be a real GD06 box. */
export const handleOf = (url: string) => {
  const m = url.match(/\/products\/([^/?#]+)/);
  return m ? decodeURIComponent(m[1]).replace(/-/g, " ") : "";
};

// A title that says English in a shop's own language ("Englisch", "Inglés", "Anglais", "(EN)", "- EN").
const SAYS_ENGLISH = /\b(?:english|englisch|ingles|anglais|inglese|engels|engelsk|eng)\b|ingl[ée]s|[([]\s*en\s*[)\]/|]|\s-?\s*en\s*$/i;
// "fra" is left out on purpose: it is Magic's code for Reality Fracture. So is "it" ("… Can You Make It").
const HANDLE_LANG = /\b(?:cn|chs|cht|fr|vf|ita|deu)\b/i;

/** The shop's web address carries only a language CODE, and its title names no language (2026-12-22): "Hyperia City
 *  Booster Box" at …/hyperia-city-booster-box-fr is the French box, "…-regular-booster-box-cn" the Chinese one. 94 of
 *  10,036 store rows sat on an English product's page that way, 39 of them as the lowest price in a country. A title
 *  that says English outranks an address copied from the shop's other-language listing ("…-starter-deck-ita-copia").
 *  A last word "de" counts only at a European shop: elsewhere it is a cut-off "deck". Refuses only. */
export function foreignHandle(url: string, title: string, market: string): boolean {
  if (SAYS_ENGLISH.test(title)) return false;
  const h = handleOf(url).replace(/[_+.]+/g, " ");
  return HANDLE_LANG.test(h) || (market === "EU" && /\sde(?:\s\d)?\s*$/i.test(h));
}

// A store listing for a used, damaged or graded copy is not the card's
// near-mint price ("... - Used Super Rare card", "... PSA 9").
const UNFIT = /\b(used|damaged|heavily played|poor condition|psa\s?\d|bgs\s?\d|cgc\s?\d|beckett|graded|slab(bed)?)\b/i;
export const isUnfitListing = (title: string) => UNFIT.test(title);

// Multiples: "(Pair)", "Bundle of 2", "Set of 4", "x2". A title and a product
// must agree on whether they are a multiple.
const MULTI = /\b(pair|bundle of \d+|set of \d+|\d+\s*x|x\s*\d+|\d+[- ]pack bundle|lot of)\b/i;
const isMulti = (s: string) => MULTI.test(s.replace(/\b\d+\s*packs?\)/i, ""));

/** Titles that give the card's number in the set but not "n/total":
 *    "99 Puppies (3-024)"            set code - number
 *    "Ariel - On Human Legs [TFC-1]" set initials - number
 *    "1TFC-059, L, Ursula" / "[14HPC-132]"  code + initials - number
 *    "Elsa - The Fifth Spirit (48)"  bare number; the set comes from the
 *                                    tags / product type (its name or code)
 *  The name check in matchCard still has to pass. */
function fractionFallback(title: string, context: string, idx: MatchIndex): Product[] {
  const out: Product[] = [];
  const add = (setIds: number[] | undefined, n: number) => {
    for (const id of setIds ?? []) for (const p of idx.bySetNumber.get(`${id}|${n}`) ?? []) if (!out.includes(p)) out.push(p);
  };
  // "[DLPC - 40]", "[1 - 113]": a set code and the number, spaced, alone in brackets.
  // "(013-232) - Set 13: Attack of the Vine!": the set number, zero-padded, and the number.
  const coded =
    title.match(/\[()([A-Z]{2,5}|\d{1,2})\s+-\s+(\d{1,3})\]/) ??
    title.match(/\(()0*(\d{1,2})-(\d{3})\)/) ??
    title.match(/(?:^|[\s(\[])(\d{1,2})?([A-Z]{2,5})?-(\d{1,3})(?=[\s)\],]|$)/);
  if (coded && (coded[1] || coded[2])) {
    const n = parseInt(coded[3], 10);
    if (coded[1]) add(idx.setByCode.get(coded[1]), n);
    if (!out.length && coded[2]) add(idx.setByCode.get(coded[2]), n);
    if (out.length) return out;
  }
  // "(12/P2)": a promo's number in its promo series (P1, P2, P3), read as the bare number.
  // "Rapunzel - Gifted with Healing - Disney Lorcana Promo Cards - 4" (Tier 1
  // Games): the number last, after the set's name. The set must still be named.
  const bare = title.match(/\((\d{1,4})(?:\/P\d)?\)|#(\d{1,4})\b|\s-\s(\d{1,3})\s*$/);
  const n = bare ? parseInt(bare[1] ?? bare[2] ?? bare[3], 10) : 0;
  if (!n) return out;
  const ctxText = `${title} ${context}`;
  const ctx = new Set(tokens(ctxText));
  for (const [setId, setTokens] of idx.setName)
    if (setTokens.length && setTokens.every((t) => ctx.has(t))) add([setId], n);
  if (!out.length) {
    // A tag that is exactly a set code ("12"), as some stores tag the set.
    for (const tag of context.split(/\s{2,}|,|\|/).map((t) => t.trim())) add(idx.setByCode.get(tag.toUpperCase()), n);
    for (const t of context.split(/\s+/)) if (/^(\d{1,2}|Q\d)$/i.test(t)) add(idx.setByCode.get(t.toUpperCase()), n);
  }
  return out;
}

/** "Ursula - Deal Maker - Wilds Unknown (12) NM *FOIL*" (Diadem Cards &
 *  Hobbies, 2026-11-18): the bracketed number is the SET's number, not the
 *  card's, and the set is named right before it. Read as the exact full name
 *  inside that set, only when the code AND the name both point at the same
 *  set, only near mint (an LP copy is not the NM price), and only when exactly
 *  one product fits. `undefined` means the title is not in this format. */
const SET_SUFFIX = /^(.+?)\s+-\s+([^-]+?)\s+\(([A-Za-z0-9]{1,4})\)\s+([A-Za-z]{2,3})(?:\s+\*?foil\*?)?\s*$/i;
function setSuffixMatch(title: string, idx: MatchIndex): MatchResult | null | undefined {
  const m = title.match(SET_SUFFIX);
  if (!m) return undefined;
  const named = new Set(tokens(m[2]));
  const setIds = (idx.setByCode.get(m[3].toUpperCase()) ?? []).filter((id) => {
    const t = idx.setName.get(id) ?? [];
    return t.length > 0 && t.every((x) => named.has(x)) && tokens(m[2]).every((x) => STOP.has(x) || t.includes(x));
  });
  if (!setIds.length) return undefined;
  if (m[4].toUpperCase() !== "NM") return null;
  const want = tokens(m[1]).join(" ");
  const hits = setIds.flatMap((id) => idx.bySetName.get(`${id}|${want}`) ?? []).filter((p) => editionAgrees(p, title, idx));
  return hits.length === 1 ? { product: hits[0], score: 1 } : null;
}

/** `context` is extra text that may name the set (Shopify product_type / tags). */
export function matchCard(title: string, idx: MatchIndex, context = ""): MatchResult | null {
  if (isForeign(title)) return null;
  const suffixed = setSuffixMatch(title, idx);
  if (suffixed !== undefined) return suffixed;
  const have = new Set(tokens(title));
  const scored: MatchResult[] = [];
  let candidates = [...new Set(numbersInTitle(title, idx.style).flatMap((n) => idx.byNumber.get(n) ?? []))];
  // "[9 - 201/204]", "[Wilds Unknown - 12 - 125/204]": the set's code before the
  // number. A reprint shares its number with the original (Strength of a
  // Raging Fire is 201/204 in sets 2 and 9), so keep only the named set's card.
  const bracketSet = idx.style === "fraction" ? title.match(/\[(?:[^\]]*?\s-\s)?(\d{1,2}|[A-Z]{2,5})\s+-\s+\d{1,3}\s*\/\s*\d{1,3}\s*\]/) : null;
  const namedSets = bracketSet ? idx.setByCode.get(bracketSet[1].toUpperCase()) : undefined;
  if (namedSets?.length) candidates = candidates.filter((p) => namedSets.includes(p.setId));
  if (!candidates.length && idx.style === "fraction") candidates = fractionFallback(title, context, idx);
  if (!candidates.length && !numbersInTitle(title, idx.style).length) {
    // No number anywhere: only an EXACT full-name match inside a set the
    // tags / product type name, and only when exactly one product fits.
    const ctx = new Set(tokens(context));
    const want = tokens(title).join(" ");
    const hits: Product[] = [];
    for (const [setId, setTokens] of idx.setName)
      if (setTokens.length && setTokens.every((t) => ctx.has(t))) hits.push(...(idx.bySetName.get(`${setId}|${want}`) ?? []));
    const fit = hits.filter((p) => editionAgrees(p, title, idx));
    return fit.length === 1 ? { product: fit[0], score: 1 } : null;
  }
  {
    for (const p of candidates) {
      const nameScore = overlap(baseName(p.name), have);
      if (nameScore < 0.6) continue;
      if (!markersAgree(p.name, p.rarity, title)) continue;
      if (!rarityAgrees(p, title, idx.rarities)) continue;
      if (!editionAgrees(p, title, idx)) continue;
      if (!setNameAgrees(p, title, idx)) continue;
      const setScore = overlap(idx.setName.get(p.setId) ?? [], have);
      scored.push({ product: p, score: nameScore + 0.5 * setScore });
    }
  }
  if (!scored.length) return null;
  scored.sort((a, b) => b.score - a.score);
  if (scored.length > 1 && Math.abs(scored[0].score - scored[1].score) < 0.01) return null;
  return scored[0];
}

// Set codes a sealed title names ("[GD06]", "GD-05", "eb01"), as set ids.
// Only codes shaped like a release code (letters + two digits) that the
// catalogue knows; a bare number is never read as a set.
const TITLE_CODE = /(?<![A-Za-z0-9])([A-Za-z]{2,4})[\s-]?(\d{2})(?![A-Za-z0-9])/g;
export function setCodesInTitle(title: string, idx: MatchIndex): Set<number> {
  const out = new Set<number>();
  for (const m of title.matchAll(TITLE_CODE)) {
    const code = `${m[1]}${m[2]}`.toUpperCase();
    if (!/^[A-Z]{2,4}\d{2}$/.test(code)) continue;
    for (const id of idx.setByCode.get(code) ?? []) out.add(id);
  }
  return out;
}

/** A title that names a set code must name the product's own set, or a set
 *  whose name the product's set carries (the GD05 code on "Deck Build Box
 *  Freedom Ascension", SC01). "Stardust Trails Booster Box [GD05]" is no match. */
function codesAgree(p: Product, codes: Set<number>, idx: MatchIndex): boolean {
  if (!codes.size || codes.has(p.setId)) return true;
  const own = new Set(idx.setName.get(p.setId) ?? []);
  for (const id of codes) {
    const t = idx.setName.get(id) ?? [];
    if (t.length && t.every((w) => own.has(w))) return true;
  }
  return false;
}

export function matchSealed(title: string, idx: MatchIndex): MatchResult | null {
  if (isForeign(title)) return null;
  const have = new Set(tokens(title).filter((t) => !STOP.has(t) || t === "booster"));
  const type = sealedTypeOf(title);
  const codes = setCodesInTitle(title, idx);
  const scored: MatchResult[] = [];
  for (const p of idx.sealed) {
    if (sealedTypeOf(p.name) !== type) continue;
    if (!editionAgrees(p, title, idx)) continue;
    if (isMulti(p.name) !== isMulti(title)) continue;
    // "Pack Bundle Magnificent Maestros" is several packs, not one.
    if (/\bbundle\b/i.test(title) && !/\bbundle\b/i.test(p.name)) continue;
    const setTokens = idx.setName.get(p.setId) ?? [];
    if (setTokens.length && overlap(setTokens, have) < 1) continue;
    if (!codesAgree(p, codes, idx)) continue;
    const own = idx.editions ? idx.setEdition.get(p.setId) : null;
    const need = tokens(p.name).filter((t) => !STOP.has(t) && t !== own);
    const s = overlap(need, have);
    // Near-complete: "Collector Booster Display" must not take a plain
    // "Booster Display" (one missing word of four is 0.75).
    if (s < (need.length >= 6 ? 0.8 : 0.99)) continue;
    // Penalise title words the product name lacks (e.g. "case", "bundle of 4").
    const extra = [...have].filter((t) => !need.includes(t) && !/^\d+$/.test(t) && !STOP.has(t) && t !== own).length;
    scored.push({ product: p, score: s - 0.05 * extra });
  }
  if (!scored.length) return null;
  scored.sort((a, b) => b.score - a.score);
  if (scored.length > 1 && Math.abs(scored[0].score - scored[1].score) < 0.01) return null;
  return scored[0];
}

// TCGplayer's edition printings (Yu-Gi-Oh!). When a product is sold in these,
// the title must say which; an unstated edition stays unknown, never guessed,
// unless the product exists in only one.
const EDITIONS: [string, RegExp][] = [
  ["1st Edition", /\b1st\b|first\s+edition/],
  ["Unlimited", /\bunlimited\b/],
  ["Limited", /\blimited\b/],
];

export const hasEditions = (printings: string[]) => printings.some((p) => EDITIONS.some(([e]) => e === p));

export function editionOf(text: string): string | null {
  const s = text.toLowerCase();
  for (const [name, re] of EDITIONS) if (re.test(s)) return name;
  return null;
}

export function printingOf(title: string, variantTitle = "", printings: string[] = []): string | undefined {
  if (hasEditions(printings)) {
    const named = editionOf(`${variantTitle} ${title}`);
    if (named) return printings.includes(named) ? named : undefined;
    return printings.length === 1 ? printings[0] : undefined;
  }
  const s = `${title} ${variantTitle}`.toLowerCase();
  if (/cold\s*foil/.test(s)) return "Cold Foil";
  if (/non[-\s]?foil/.test(s)) return "Normal";
  if (/\bfoil\b|holo/.test(s)) return "Foil";
  return "Normal";
}

export function isPreorder(title: string, tags: string[] = []): boolean {
  return /pre[-\s]?order|presale|pre[-\s]?sale/i.test(`${title} ${tags.join(" ")}`);
}

// "Quest" (2026-11-23): a boxed co-op product ("Illumineer's Quest: The Great Hunny Rescue
// [Q3]", "Ursula's Return Illumineer's Quest - Deep Trouble") carries no card number, and
// went to the card matcher, which never matches a box. A card's title has its number.
// "Card Name [Set Name]" is how TCGplayer-synced stores title a single; a
// starter-deck card ("MT0D12 Flathead [The Heist - Beta Starter Deck]") names
// a sealed product only inside the brackets, so the brackets don't count.
const SEALED_WORD = /booster|display|\bbox\b|\bcase\b|\bpack\b|starter|deck|trove|gift set|collection|bundle|prerelease|\btin\b|\bkit\b|\bquest\b/i;

export function looksSealed(title: string, productType = "", style?: NumberStyle): boolean {
  const single = title.match(/^([^[\]]+)\[[^\]]+\]\s*$/);
  if (single && !SEALED_WORD.test(single[1])) return false;
  // A "plain" card number is a single, whatever set it came in:
  // "MT0D12 Flathead [B015 - Uncommon] - The Heist - Beta Starter Deck".
  if (style === "plain" && numbersInTitle(title, "plain").length) return false;
  // "Stitch - Alien Buccaneer (Stitch Collector's Gift Set Promo) (8) - Disney
  // Lorcana Promo Cards Holofoil" (Team Card Titan): a promo card named after
  // the gift set it came in. The promo set's name with a bare "(8)" card number is a
  // single; the card matcher still needs the number and the name.
  if (/\bpromo cards\b/i.test(title) && /\(\d{1,3}\)/.test(title)) return false;
  return /booster|display|\bbox\b|\bcase\b|\bpack\b|starter|deck|trove|gift set|collection|bundle|prerelease|\btin\b|\bquest\b/i.test(
    `${title} ${productType}`,
  ) && !numbersInTitle(title, "fraction").length && !numbersInTitle(title, "code").length && !numbersInTitle(title, "ygo").length && !numbersInTitle(title, "series").length;
}
