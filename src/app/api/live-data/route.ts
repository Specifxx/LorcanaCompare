import { NextResponse } from "next/server";
import { ensureLiveData, ensureSnapshot, liveStatus, purgeIfNew } from "@/lib/live-data";

// Which price snapshot the live site serves (src/lib/live-data.ts), for the publish step and freshness checks. ?purge=1 loads the
// named snapshot and marks the CDN's pages stale so they re-render with it. Never cached: it answers what THIS instance serves.
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const purge = q.get("purge") === "1";
  const gen = q.get("gen") ?? undefined;
  const stamp = q.get("stamp");
  if (purge && gen && stamp) await ensureSnapshot(stamp, gen);
  else await ensureLiveData({ force: purge });
  const purged = purge ? await purgeIfNew(gen) : undefined;
  return NextResponse.json({ ...liveStatus(), ...(purged ? { purged } : {}) }, { headers: { "Cache-Control": "no-store" } });
}
