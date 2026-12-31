// "See what's moving before you buy" (owner, 2026-12-28; components/home/HomeMoving.tsx): the home page's one section of moving prices, up to
// six boards of real products. Pure: the page hands in the market's prepared Gold file and its store deals, and nothing here reads or
// computes a price. A visitor without a plan reads the first two rows of each Gold tool, as in the Premium block this replaced; savings and
// price drops are free pages and stay free. A board with too few real products is not drawn, and never filled up with anything else.
import type { StoreDeal } from "./data";
import { money } from "./format";
import { viewOf, type GoldFile, type ToolId } from "./gold-tools";
import { imageAt } from "./image";
import { shortName } from "./names";
import { PLAN_SITE } from "./plan-config";
import { CURRENCY, type Market } from "./site-types";

export const MOVING_ROWS = 4;
/** A board with fewer real products than this is not drawn. */
export const MOVING_MIN = 3;
/** With fewer boards than this a market shows the US ones, named as such; with fewer there too there is no section. */
export const BOARDS_MIN = 2;

export type MovingId = "cases" | "movers" | "vanishing-stock" | "price-gaps" | "savings" | "price-drops";
export interface MovingRow {
  href: string;
  title: string;
  sub: string | null;
  img: string | null;
  price: string;
  /** What moved, in two or three words: "+34%", "9 → 4 stores", "44% under typical". */
  badge: string;
  tone: "up" | "down" | "warn" | "plain";
}
export interface MovingBoard {
  id: MovingId;
  label: string;
  line: string;
  /** Rows readable without the Gold plan; null = free, every row. */
  free: number | null;
  all: { href: string; text: string };
  rows: MovingRow[];
}

const FREE_ROWS = 2;
const GOLD: { id: ToolId & MovingId; label: string; line: string; text: string; row: (cells: string[]) => Pick<MovingRow, "price" | "badge" | "tone"> }[] = [
  { id: "movers", label: "Movers", line: "Up the most in the last 7 days", text: "Open Movers", row: ([now, week]) => ({ price: now, badge: week.replace(/\.\d+%$/, "%"), tone: "up" }) },
  { id: "vanishing-stock", label: "Vanishing stock", line: "Selling out across stores in the last 14 days", text: "Open Vanishing Stock", row: ([stores, , now]) => ({ price: now, badge: `${stores} stores`, tone: "warn" }) },
  { id: "price-gaps", label: "Price gaps", line: "One store far below all the others", text: "Open Price Gaps", row: ([now, , under]) => ({ price: now, badge: `${under} under typical`, tone: "down" }) },
];

/** `deals`: this market's store deals (lib/data.ts storeDealsIn), the biggest first; `cases`: its cases (lib/moving-cases.ts). */
export function movingBoards(m: Market, gold: GoldFile | null, deals: readonly StoreDeal[], cases: readonly MovingRow[] = []): MovingBoard[] {
  const out: MovingBoard[] = [];
  // First (owner, 2026-12-31: "Cases first as well. Big ticket items").
  out.push({ id: "cases", label: "Cases", line: "Sealed cases you can order today", free: null, all: { href: "/sealed/case", text: "All cases" }, rows: [...cases] });
  // The prepared file writes "US$"; this site says "$" everywhere.
  const cell = (v: string) => v.replace(/^US\$/, "$");
  for (const g of gold ? GOLD : []) {
    const rows = viewOf(g.id, gold!, { limit: MOVING_ROWS }).rows.flatMap((x): MovingRow[] => (x.href ? [{ href: x.href, title: x.title, sub: x.sub ?? null, img: x.img ?? null, ...g.row(x.cells.map((c) => cell(c.v))) }] : []));
    out.push({ id: g.id, label: g.label, line: g.line, free: FREE_ROWS, all: { href: PLAN_SITE.toolHref(g.id), text: g.text }, rows });
  }
  // A product stands on one of the two saving boards, never both.
  const told = new Set(out.find((b) => b.id === "price-gaps")?.rows.map((r) => r.href));
  out.push({
    id: "savings",
    label: "Biggest savings",
    line: "Below what the other stores ask",
    free: null,
    all: { href: "/tools/deal-finder", text: "All deals" },
    rows: deals
      .map((d): MovingRow => ({ href: `/card/${d.p.slug}`, title: shortName(d.p.name), sub: d.p.sealedType ?? null, img: imageAt(d.p.image, "400w"), price: money(d.offer.cents, CURRENCY[m]), badge: `Save ${d.saving}%`, tone: "down" }))
      .filter((r) => !told.has(r.href)),
  });
  out.push({
    id: "price-drops",
    label: "Price drops",
    line: "Cheaper than a week ago",
    free: null,
    all: { href: "/movers", text: "All price moves" },
    rows: (gold ? viewOf("movers", gold, { limit: MOVING_ROWS, dir: "down" }).rows : []).flatMap((x): MovingRow[] =>
      x.href ? [{ href: x.href, title: x.title, sub: x.sub ?? null, img: x.img ?? null, price: cell(x.cells[0].v), badge: x.cells[1].v.replace(/^-/, "−").replace(/\.\d+%$/, "%"), tone: "down" }] : [],
    ),
  });
  return out.map((b) => ({ ...b, rows: b.rows.slice(0, MOVING_ROWS) })).filter((b) => b.rows.length >= MOVING_MIN);
}

/** Which board stands in the middle for how far the section has travelled up the window: 0 as it comes into view, 1 as it leaves. */
export function boardAt(progress: number, count: number): number {
  return Math.max(0, Math.min(count - 1, Math.floor(progress * count)));
}
