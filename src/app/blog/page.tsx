import { TitleAds } from "@/components/TitleAds";
import { fitDescription } from "@/lib/seo-title";
import type { Metadata } from "next";
import { BlogThumb } from "@/components/BlogThumb";
import { blogPhotoUrls } from "@/content/blog/photos";
import Link from "@/components/Link";
import { SITE } from "@/site.config";
import { canon } from "@/lib/site";
import { posts } from "@/lib/posts";

export const revalidate = 86400;
// Sealed only (2026-12-18): the title names what the guides answer (booster boxes, pre-orders, where to buy); the
// card-chase guides 301 from next.config.js.
export function generateMetadata(): Metadata {
  const all = posts();
  return {
    title: { absolute: `${SITE.game} Guides: Booster Boxes, Pre-orders & Where to Buy` },
    description: fitDescription(`${all.length} ${SITE.game} buying guides with today's prices: booster box or singles, one box against another, pre-order prices, gifts and where to buy cheapest.`),
    ...canon("/blog"),
  };
}

export default function Blog() {
  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-display text-3xl font-black">{SITE.gameShort} guides</h1>
        <p className="mt-2 text-muted">
          {posts().length} buying guides and price explainers, with today&apos;s prices in every one: booster box or singles, one box
          against another, pre-order prices, gifts, and where to buy.
        </p>
        <TitleAds />
      </header>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {posts().map((p) => (
          <li key={p.slug} className="group card relative flex flex-col overflow-hidden transition-colors hover:border-ink/40">
            {(p.image || blogPhotoUrls(p.slug).length > 0) && (
              <Link href={`/blog/${p.slug}`} className="block" tabIndex={-1} aria-hidden="true">
                <BlogThumb slug={p.slug} image={p.image ?? { src: "", alt: p.title }} className="aspect-[1200/630] w-full border-b border-line object-cover" lazy />
              </Link>
            )}
            <div className="flex flex-1 flex-col p-5">
              <Link href={`/blog/${p.slug}`} className="font-display text-lg font-bold leading-snug text-ink after:absolute after:inset-0 group-hover:text-brand">{p.title}</Link>
              <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted">{p.description}</p>
              <p className="tabular mt-auto pt-3 text-xs text-muted">{p.updated ?? p.date}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
