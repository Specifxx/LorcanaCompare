import type { HeroItem } from "./sealed-hero";

const HAND = 5;

/**
 * The hero's hand: up to five products with a photo and a price in the default market, the most popular first, laid out from the
 * middle outwards. Under three there is no hand.
 */
export function heroHand(items: readonly HeroItem[]): HeroItem[] {
  const shown = items.filter((i) => i.image && i.prices.US);
  const top = shown.slice(0, HAND);
  if (top.length < 3) return [];
  const out: HeroItem[] = [];
  top.forEach((i, n) => (n % 2 ? out.unshift(i) : out.push(i)));
  return out;
}

/** How many fall through the stage on a wide window (a phone draws three). */
export const RAIN = 8;
export interface RainPhoto {
  src: string;
  /** A box photo, drawn whole on a white card of its own; a card's photo is its own card. */
  box: boolean;
}
/** What falls through the hero: the site's chosen cards (content/hero-cards.ts), or with none the photos of its products. Pure. */
export function heroRain(cardIds: readonly number[], items: readonly Pick<HeroItem, "image">[]): RainPhoto[] {
  if (cardIds.length) return cardIds.slice(0, RAIN).map((id) => ({ src: `https://tcgplayer-cdn.tcgplayer.com/product/${id}_400w.jpg`, box: false }));
  return [...new Set(items.map((i) => i.image).filter((x): x is string => !!x))].slice(0, RAIN).map((src) => ({ src, box: true }));
}
