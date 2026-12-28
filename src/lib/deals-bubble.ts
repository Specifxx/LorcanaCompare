// The two rules "Suggested for you" (components/SuggestPanel.tsx, the same file on the flagship sites) shares with the flagships' deals
// bubble: where it may show, and how far it sits above a bar at the foot of the screen. The bubble itself never ran here. Pure.
import { kitPathAllowed } from "./takeover-kit";

/** Never where a visitor pays us, signs in or writes to us: the takeover's own list. */
export const bubblePathAllowed = kitPathAllowed;

/** How many px the panel must rise above its `rest` distance from the screen's foot to clear a bar whose top is at `obstacleTop`. */
export function bubbleLift(vh: number, obstacleTop: number | null, rest: number): number {
  if (obstacleTop == null || obstacleTop >= vh) return 0;
  const need = vh - obstacleTop + 10 - rest;
  return need > 0 ? Math.min(Math.round(need), Math.round(vh * 0.5)) : 0;
}
