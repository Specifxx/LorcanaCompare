import type { Metadata } from "next";
import { TitleAds } from "@/components/TitleAds";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { WatchesView } from "@/components/premium/WatchesView";




// A member's own watches, drawn in their browser from RiftCompare's service. Private, so never indexed.
export const metadata: Metadata = { title: "My price alerts", robots: { index: false, follow: false } };

export default function WatchesPage() {
  return (
    <div className="max-w-3xl py-6">
      <Breadcrumbs items={[{ name: "My price alerts" }]} />
      <h1 className="font-display text-3xl font-black mt-6">My price alerts</h1>
      <TitleAds />
      <div className="mt-6">
        <WatchesView />
      </div>
    </div>
  );
}
