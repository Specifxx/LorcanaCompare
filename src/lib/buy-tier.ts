// Which kind of sealed product a buy click was for: case, box, bundle or other (the `buy_tier` event and the cases holdout, lib/bx.ts).
// Until 2027-01-01 the kind was read from the /go link's `p`, which is a product NUMBER here, so every click counted as "other" and the
// push for cases could not be judged. Now it is read from the product's name or address. The same file on Lorcana, Gundam, Cyberpunk and
// YGO Compare.
import { tierName, type SealedTierName } from "./sealed-rank";

export interface BuyContext {
  /** An ad's own words (aria-label, text, picture alt), null for a plain buy button: a store may be called "Collection" or "Kit". */
  ad: string | null;
  /** Product links ("/card/<slug>") in the same tile or row. */
  tile: readonly string[];
  /** The page's path. The quick view moves it to the product it shows. */
  path: string;
}

const slugOf = (href: string) => /^\/card\/([^/?#]+)/.exec(href)?.[1]?.replace(/-/g, " ");

/** The kind, or undefined when nothing names the product (a Gunpla kit, "See all", a list with no name beside the button). Pure. */
export function buyTier(c: BuyContext): SealedTierName | undefined {
  // An ad may sell another product than the page's, so the page says nothing about it.
  if (c.ad != null) return /\b(?:packs?|box(?:es)?|case|decks?|bundle|kit|tin|collection|display|set)\b/i.test(c.ad) ? tierName(c.ad) : undefined;
  const tile = new Set(c.tile.map(slugOf).filter((s): s is string => !!s));
  const slug = tile.size === 1 ? [...tile][0] : slugOf(c.path);
  return slug ? tierName(slug) : undefined;
}

/** What surrounds a pressed buy link. An ad is a marked block, or any buy link that carries a product's picture. */
export function buyContext(a: HTMLAnchorElement, path: string): BuyContext {
  const alt = a.querySelector("img")?.getAttribute("alt") ?? "";
  const row = a.closest("li, tr, article");
  return {
    ad: alt || a.closest("[data-ad], [aria-label$='(ad)']") ? [a.getAttribute("aria-label"), a.textContent, alt].filter(Boolean).join(" ") : null,
    tile: [...(row?.querySelectorAll("a[href^='/card/']") ?? [])].map((x) => x.getAttribute("href") ?? ""),
    path,
  };
}
