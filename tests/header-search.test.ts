import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// The header's search on a phone or a tablet (23 Dec 2026). An opened field ran off the right edge of a phone's screen, and a
// tablet's field kept 2px for the words typed into it.
const read = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const css = read("app/globals.css").replace(/\s+/g, " ");

test("while the header's search is typed in, a phone or a tablet shows nothing else in its row", () => {
  assert.ok(css.includes("@media (max-width: 1023.98px) { .page:has(.hdr-search input:focus) > :not(.hdr-search) { display: none; } }"));
  // The rule holds only while the search box sits directly in the header's .page row.
  const header = read("components/Header.tsx");
  const row = header.slice(header.indexOf("<header"));
  assert.match(row, /^<header[^>]*>\s*<div className="page flex [^"]*">/);
  assert.match(row, /\n {8}<div className="hdr-search /);
});

test("the opened field stays in the header, and its list is as wide as the screen", () => {
  const box = read("components/SearchBox.tsx");
  assert.doesNotMatch(box, /max-sm:fixed/);
  assert.match(box, /className="relative w-full"/);
  assert.match(box, /size === "sm" \? "fixed inset-x-3 top-\[calc\(var\(--hdr\)\+4px\)\] /);
});

// The menu button was cut off at 640px (41px of it) and the search lay over the theme button up to 768px.
test("at rest every item keeps its own room, on the narrowest phone and on a tablet", () => {
  const header = read("components/Header.tsx");
  assert.match(header, /className="page flex h-full items-center gap-2 max-\[379px\]:gap-1 max-\[379px\]:px-2 /);
  assert.match(header, /<Logo wordmark="hidden min-\[900px\]:inline" \/>/);
});
