import type { HomeAdData } from "./home-ad-pick";

let asked: Promise<HomeAdData | null> | null = null;
/** /api/home-ads, asked once a page load by whichever ad needs it first. */
export function loadHomeAds(): Promise<HomeAdData | null> {
  asked ??= fetch("/api/home-ads")
    .then((r) => (r.ok ? (r.json() as Promise<HomeAdData>) : null))
    .catch(() => null);
  return asked;
}
