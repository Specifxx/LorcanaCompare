// The Cases board of the home page's moving section (owner, 2026-12-31): the most opened cases, US$600 and up first, each at what it
// costs in that market today (lib/case-list.ts casePriceIn). A US$ price outside the US says so. No store is named.
import { casePriceIn, popularCases } from "./case-list";
import { setById } from "./data";
import { money } from "./format";
import { MOVING_ROWS, type MovingRow } from "./home-moving";
import { imageAt } from "./image";
import { shortName } from "./names";
import type { Market } from "./site-types";

export function movingCases(m: Market): MovingRow[] {
  return popularCases(12)
    .flatMap((p): MovingRow[] => {
      const o = casePriceIn(p, m);
      if (!o) return [];
      return [{ href: `/card/${p.slug}`, title: shortName(p.name), sub: setById(p.setId)?.name ?? null, img: imageAt(p.image, "400w"), price: `${o.currency === "USD" && m !== "US" ? "US" : ""}${money(o.cents, o.currency)}`, badge: "Sealed case", tone: "plain" }];
    })
    .slice(0, MOVING_ROWS);
}
