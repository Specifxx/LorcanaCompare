import { storeDealsIn } from "@/lib/data";
import { readGold } from "@/lib/gold-file";
import { BOARDS_MIN, movingBoards, type MovingBoard } from "@/lib/home-moving";
import { movingCases } from "@/lib/moving-cases";
import { MARKETS, type Market } from "@/lib/site-types";
import { MovingBoards } from "./MovingBoards";

/** Deals read for the savings board: a few more than it draws, since the price gaps board may already hold some of them. */
const DEALS = 12;

/**
 * The home page's one section of moving prices (owner, 2026-12-28: "have all of that inside the see what's moving before you buy … and get
 * rid of the need to have multiple of the same thing"). It took the place of the sealed shelf, the Premium block and the day's deals, and
 * leads the page under the ads. Prepared files and what the page already read, no query of its own.
 */
export function HomeMoving({ className }: { className?: string }) {
  const byMarket: Partial<Record<Market, MovingBoard[]>> = {};
  for (const m of MARKETS) {
    const boards = movingBoards(m, readGold(m), storeDealsIn(m, DEALS), movingCases(m));
    if (boards.length >= BOARDS_MIN) byMarket[m] = boards;
  }
  if (!byMarket.US) return null;
  return (
    <div className={className}>
      <MovingBoards byMarket={byMarket} />
    </div>
  );
}
