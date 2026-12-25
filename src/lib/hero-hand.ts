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
