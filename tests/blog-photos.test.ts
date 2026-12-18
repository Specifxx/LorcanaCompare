import test from "node:test";
import assert from "node:assert/strict";
import { posts } from "../src/lib/posts";
import { BLOG_PHOTOS, blogOgPhoto, blogPhotoUrls } from "../src/content/blog/photos";

test("blog thumbnails: every photo entry is a real post with one to three TCGplayer product photos", () => {
  const slugs = new Set(posts().map((p) => p.slug));
  for (const [slug, ids] of Object.entries(BLOG_PHOTOS)) {
    assert.ok(slugs.has(slug), `${slug} is a post`);
    assert.ok(ids.length >= 1 && ids.length <= 3, slug);
    assert.equal(new Set(ids).size, ids.length, `${slug}: no repeated photo`);
  }
  for (const u of Object.keys(BLOG_PHOTOS).flatMap(blogPhotoUrls)) assert.match(u, /^https:\/\/tcgplayer-cdn\.tcgplayer\.com\/product\/\d+_in_1000x1000\.jpg$/);
});

// Owner, 2026-12-18: "make sure all the guides we output have an image thumbnail of an actual product or card ... a requirement
// for any guide or blog we write in the future". A new post without real product photos fails here.
test("blog thumbnails: EVERY post has real product photos, and its link preview is one", () => {
  for (const p of posts()) {
    const urls = blogPhotoUrls(p.slug);
    assert.ok(urls.length > 0, `${p.slug}: add one to three real product photos to src/content/blog/photos.ts`);
    for (const u of urls) assert.match(u, /^https:\/\/(tcgplayer-cdn\.tcgplayer\.com\/product\/\d+_in_1000x1000\.jpg|cdn\.shopify\.com\/\S+\.(jpe?g|png)(\?\S*)?)$/, p.slug);
    assert.equal(blogOgPhoto(p.slug), urls[0], `${p.slug}: link preview is its first product photo`);
  }
});
