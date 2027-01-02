// The site's navigation, once: the left rail (components/SideNav.tsx, from lg
// up), the phone menu row in the header and the footer columns all read these
// groups, like RiftCompare's and OP Compare's rails (owner, 2026-11-03: "on the
// very, very left we need a side navigation bar, just like Rift Compare, Dex
// Compare, OP Compare"). Prices first, tools next, guides and news last; every
// link a real <a> in the server HTML. Game-specific entries come from
// src/site.config.ts (kits, lines, creators), never from here.
import { SITE } from "@/site.config";
import { TOOLS } from "@/lib/tool-list";

// Pages that are empty until a week of daily prices exists. The caller (a server
// component) passes `history` from lib/data.ts historyOn(); this file is also read
// by the client rail, so it never touches the data files itself.
const NEEDS_HISTORY = new Set(["/movers", "/tools/rising", "/price-report"]);
export interface NavOptions {
  /** False on a site younger than a week: the history pages are left out. */
  history?: boolean;
  /** In season, the Black Friday or Cyber Monday page (lib/black-friday.ts saleStrip): first in Prices. */
  sale?: NavLink | null;
  /** The shopping groups (lib/shop-nav.ts: cards by colour, rarity, set; sealed by type; Gunpla by grade and scale); the layout and header pass them. Without them the rail keeps one flat "Prices" list. */
  shop?: NavGroup[];
}
const readyFor = (o: NavOptions) => (l: NavLink) => o.history !== false || !NEEDS_HISTORY.has(l.href);

export interface NavLink {
  href: string;
  label: string;
}
export interface NavGroup {
  title: string;
  links: NavLink[];
}

export function navGroups(o: NavOptions = {}): NavGroup[] {
  const ready = readyFor(o);
  const prices: NavLink[] = [
    ...(o.sale ? [o.sale] : []),
    ...(SITE.lines ?? []).map((l) => ({ href: `/games/${l.slug}`, label: l.short })),
    // Sealed only (SITE.sealedOnly, 2026-12-18): no card list; the product types and sets lead, as on YGO Compare.
    ...(SITE.sealedOnly
      ? [{ href: "/sealed", label: "Sealed products" }, { href: "/sealed/booster-box", label: "Booster boxes" }, { href: "/sets", label: "Sets" }]
      : [{ href: "/cards", label: "Card prices" }, { href: "/sets", label: "Set price guides" }, { href: "/sealed", label: "Sealed products" }]),
    ...(SITE.kits ? [{ href: "/kits", label: `${SITE.kits.label} kits` }] : []),
    { href: "/preorders", label: "Pre-orders" },
    { href: "/events", label: "Events near you" },
    { href: "/tools/deal-finder", label: "Today's deals" },
    { href: "/movers", label: "Price movers" },
    { href: "/stores", label: "Stores we track" },
  ];
  // Three tools and the tools page, not every tool on every page (2026-11-19, "Fewer links on every page").
  const tools: NavLink[] = [{ href: "/collection", label: "My collection" }, ...TOOLS.filter((t) => t.href !== "/tools/deal-finder").slice(0, 3).map((t) => ({ href: t.href, label: t.name })), { href: "/tools", label: "All free tools" }];
  const guides: NavLink[] = [
    { href: "/releases", label: "Release calendar" },
    { href: "/market", label: "The market this week" },
    { href: "/blog", label: "Guides" },
    { href: "/price-report", label: "Monthly price report" },
    { href: "/about", label: "Who runs this site" },
  ];
  if (o.shop) {
    // The game's own dimensions come first (owner, 2026-11-09), so the flat list keeps only what they do not cover.
    const covered = new Set(["/cards", "/sets", "/sealed", "/sealed/booster-box", "/kits"]);
    const rest = prices.filter((l) => !covered.has(l.href));
    return [...o.shop, { title: "Deals & stock", links: rest.filter(ready) }, { title: "Free tools", links: tools.filter(ready) }, { title: "Guides & news", links: guides.filter(ready) }];
  }
  return [
    { title: "Prices", links: prices.filter(ready) },
    { title: "Free tools", links: tools.filter(ready) },
    { title: "Guides & news", links: guides.filter(ready) },
  ];
}

/** The short row for the phone header: the pages most visitors want, in order. */
export function phoneNav(o: NavOptions = {}): NavLink[] {
  const ready = readyFor(o);
  return [
    ...(SITE.lines ?? []).map((l) => ({ href: `/games/${l.slug}`, label: l.short })),
    ...(SITE.sealedOnly ? [] : [{ href: "/cards", label: "Cards" }]),
    { href: "/sets", label: "Sets" },
    { href: "/sealed", label: "Sealed" },
    ...(SITE.kits ? [{ href: "/kits", label: SITE.kits.label }] : []),
    { href: "/tools/deal-finder", label: "Deals" },
    { href: "/movers", label: "Movers" },
    { href: "/tools", label: "Tools" },
    { href: "/blog", label: "Guides" },
  ].filter(ready);
}
