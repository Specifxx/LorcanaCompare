import type { Metadata } from "next";
import { InlineAds } from "@/components/InlineAds";
import { VaultView } from "@/components/vault/VaultView";
import { SITE } from "@/site.config";
import { fitDescription } from "@/lib/seo-title";

// MY COLLECTION (competitor scan, 2026-11-08; src/lib/vault.ts). The list lives in the visitor's browser, so this
// page is the same static shell for everyone: no session, no database, nothing cached per user.
export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "My collection",
  description: fitDescription(`What your ${SITE.gameShort} collection is worth at today's store prices, and how much it has moved.`),
  // Personal page: never indexed, never in the sitemap. Not disallowed in robots.txt, so Google can see the noindex.
  robots: { index: false, follow: false },
  alternates: { canonical: "/collection" },
};

export default function CollectionPage() {
  return (
    <div className="mx-auto w-full max-w-3xl py-6 sm:py-10">
      <h1 className="page-title">My collection</h1>
      <p className="page-lede">What everything you own is worth at today&apos;s store prices. Saved in this browser only.</p>
      <VaultView />
      <InlineAds page="collection" />
    </div>
  );
}
