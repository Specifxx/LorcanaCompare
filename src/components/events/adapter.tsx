"use client";

// This site's side of the events kit: its region and its click counter (its look is ./look.ts).
import { track as send } from "@/lib/vault";
import { useMarket } from "@/components/ClientPrefs";
import type { Region } from "@/lib/events/kit";

export const SITE_TAG = "lorcanacompare.com";
export const track = (name: string, params: Record<string, string>) => send(name, params);
export function useVisitorRegion(): Region {
  return useMarket().market as Region;
}
