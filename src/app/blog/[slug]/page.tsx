import { LaunchAlertRow } from "@/components/LaunchAlertRow";
import { guideLaunchSet } from "@/lib/launch";
import { preorderSetList } from "@/lib/hubs";
import { TitleAds } from "@/components/TitleAds";
import { fitDescription } from "@/lib/seo-title";
import type { Metadata } from "next";
import { BlogThumb } from "@/components/BlogThumb";
import { blogOgPhoto, blogPhotoUrls } from "@/content/blog/photos";
import Link from "@/components/Link";
import { notFound } from "next/navigation";
import { SITE } from "@/site.config";
import { morePosts, postBySlug, posts } from "@/lib/posts";
import { TOOLS } from "@/lib/tool-list";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { AdSlot } from "@/components/AdSlot";
import { abs } from "@/lib/site";
import { launchGallery } from "@/lib/launch-data";
import { PostBody } from "@/components/blog/PostBody";
import { ShareButton } from "@/components/ShareButton";

export const revalidate = 86400;
// Blog posts are code, not database rows: prerendering them costs nothing.
export const generateStaticParams = () => posts().map((p) => ({ slug: p.slug }));

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = postBySlug(params.slug);
  if (!p) return {};
  // A real product photo first (owner, 2026-12-18); the drawn cover or the site image only for a post without one.
  const photo = blogOgPhoto(p.slug);
  const image = photo ?? p.image?.src ?? "/opengraph-image.jpg";
  const size = photo ? { width: 1000, height: 1000 } : { width: 1200, height: 630 };
  return { title: p.title, description: fitDescription(p.description), keywords: p.keywords, alternates: { canonical: `/blog/${p.slug}` }, openGraph: { type: "article", siteName: SITE.name, url: `/blog/${p.slug}`, title: p.title, description: fitDescription(p.description), publishedTime: p.date, images: [{ url: image, ...size, alt: p.image?.alt ?? p.title }] }, twitter: { card: "summary_large_image", images: [image] } };
}

export default function PostPage({ params }: { params: { slug: string } }) {
  const p = postBySlug(params.slug);
  if (!p) notFound();
  const launchSet = guideLaunchSet(p.title, preorderSetList());
  const galleryOut = !!p.gallery && !!launchGallery(p.gallery, "blog");
  return (
    <article className={galleryOut ? "[&>*:not(.launch-wide)]:max-w-3xl" : "mx-auto max-w-3xl"}>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Article", headline: p.title, description: p.description, datePublished: p.date, dateModified: p.updated ?? p.date, image: blogOgPhoto(p.slug) ?? abs(p.image?.src ?? "/opengraph-image.jpg"), author: { "@type": "Organization", name: SITE.name, url: abs("/about") }, publisher: { "@type": "Organization", name: SITE.name, url: abs("/"), logo: { "@type": "ImageObject", url: abs("/icon.svg") } }, mainEntityOfPage: abs(`/blog/${p.slug}`) }} />
      {p.faq && <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: p.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />}
      <Breadcrumbs items={[{ name: "Guides", href: "/blog" }, { name: p.title }]} />
      <p className="eyebrow tabular">{p.updated ? `Updated ${p.updated}` : p.date}</p>
      <h1 className="pp-title mt-2 font-display font-black">{p.title}</h1>
      <TitleAds />
      <ShareButton path={`/blog/${p.slug}`} name={p.title} medium="guide" text={`${p.title}, on ${SITE.name}`} className="mt-3" />
      <p className="mt-4 max-w-[68ch] text-lg leading-8 text-muted">{p.description}</p>
      {launchSet && <div className="mt-6"><LaunchAlertRow set={launchSet} place="guide" /></div>}
      {(p.image || blogPhotoUrls(p.slug).length > 0) && (
        // The post's real product photos (hotlinked), else its drawn cover in public/blog: no optimiser, no function.
        <BlogThumb slug={p.slug} image={p.image ?? { src: "", alt: p.title }} className="guide-photo mt-8 w-full object-cover" />
      )}
      <PostBody post={p} className="prose-site mt-8" />
      <AdSlot slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE} className="my-6" />
      {p.faq && (
        <section className="mt-12">
          <h2 className="mb-2 font-display text-[22px] font-bold sm:text-2xl">FAQ</h2>
          {p.faq.map((f) => (<div key={f.q} className="border-b border-line py-4 last:border-b-0"><h3 className="font-semibold text-ink">{f.q}</h3><p className="mt-1.5 max-w-[68ch] text-sm leading-6 text-muted">{f.a}</p></div>))}
        </section>
      )}
      {/* Every article hands the reader on to more reading and a tool, as Rift Compare's do (its "Related tools" row). */}
      <nav className="mt-12 grid gap-4 border-t border-line pt-8 text-sm sm:grid-cols-2" aria-label="Read next">
        <div className="card p-5">
          <p className="eyebrow">More guides</p>
          <ul className="mt-3 flex flex-col gap-2.5">{morePosts(p.slug).map((x) => <li key={x.slug}><Link className="font-medium leading-snug text-ink hover:text-brand hover:underline hover:underline-offset-2" href={`/blog/${x.slug}`}>{x.title}</Link></li>)}</ul>
        </div>
        <div className="card p-5">
          <p className="eyebrow">Free price tools</p>
          <ul className="mt-3 flex flex-col gap-2.5">{TOOLS.slice(0, 4).map((t) => <li key={t.href}><Link className="font-medium leading-snug text-ink hover:text-brand hover:underline hover:underline-offset-2" href={t.href}>{t.name}</Link></li>)}</ul>
        </div>
      </nav>
    </article>
  );
}
