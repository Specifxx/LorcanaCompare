import type { Metadata } from "next";
import { InlineAds } from "@/components/InlineAds";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { WatchesView } from "@/components/premium/WatchesView";




// A member's own watches, drawn in their browser from RiftCompare's service. Private, so never indexed.
export const metadata: Metadata = { title: "My watches", robots: { index: false, follow: false } };

export default function WatchesPage() {
  return (
    <div className="max-w-3xl py-6">
      <Breadcrumbs items={[{ name: "My watches" }]} />
      <h1 className="font-display text-3xl font-black mt-6">My watches</h1>
      <div className="mt-6">
        <WatchesView />
      </div>
      <InlineAds page="watches" />
    </div>
  );
}
