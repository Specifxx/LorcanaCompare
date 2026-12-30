export interface Post {
  slug: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  updated?: string;
  keywords: string[];
  /** HTML body. Product links use /card/<slug>. */
  html: string;
  /** The set whose card gallery the post carries (lib/launches.ts), drawn where its html says <!--launch-gallery-->. */
  gallery?: string;
  faq?: { q: string; a: string }[];
  /** The post's own thumbnail (public/blog/<slug>.jpg, 1200×630): its link preview and the picture on its card. Absent: the site's share image. */
  image?: { src: string; alt: string };
  /** A set's "most valuable cards" post: the set id its title and description name today's top card from (lib/post-seo.ts). */
  topSet?: number;
}
