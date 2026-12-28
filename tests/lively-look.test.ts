// The lively look (owner, 2026-11-26; DECISIONS.md): decoration only. The hero's art is small server markup with no link, photo
// or word in it; the look's CSS loads no image, and everything in it that moves sits inside prefers-reduced-motion: no-preference.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const lookFrom = css.indexOf("── The lively look");
const lookTo = css.indexOf("empire-ds:start", lookFrom);
const look = css.slice(lookFrom, lookTo === -1 ? undefined : lookTo);

test("the look's CSS: no image, and no animation outside prefers-reduced-motion: no-preference", () => {
  assert.ok(look.length > 2000, "the block is in globals.css");
  assert.doesNotMatch(look, /url\(/, "gradients only");
  const start = look.indexOf("@media screen and (prefers-reduced-motion: no-preference) {");
  assert.ok(start > 0);
  // The motion block ends where the keyframes begin.
  const end = look.indexOf("@keyframes", start);
  const outside = look.slice(0, start) + look.slice(end);
  assert.doesNotMatch(outside.replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, ""), /\banimation(?:-name)?\s*:/, "an animation outside the motion block");
  // What moves is transform, opacity or a gradient's position: never a size, an offset or a colour.
  for (const [, name, body] of look.matchAll(/@keyframes ([\w-]+) \{((?:[^{}]*\{[^{}]*\})*[^{}]*)\}/g)) {
    for (const [, prop] of body.matchAll(/([a-z-]+)\s*:/g)) assert.ok(["transform", "opacity", "background-position"].includes(prop), `${name} animates ${prop}`);
  }
});

// The full-screen hero (owner, 2026-12-25; DECISIONS.md): `show:start ... show:end` at the end of globals.css.
const show = css.slice(css.indexOf("/* show:start"), css.indexOf("/* show:end */"));

test("the hero fills the window with the words, the search, a hand of products and the ways in", () => {
  const page = readFileSync(new URL("../src/app/page.tsx", import.meta.url), "utf8");
  assert.match(show, /\.hero-full \{[^}]*min-height: calc\(100svh - var\(--hdr\)\)/);
  for (const part of ["hand={<HeroHand ", "<WaysIn ", 'className="hero-h1"', "<SearchBox big />", "<MarketChooser "]) assert.ok(page.includes(part), part);
});

test("the scroll motion hides nothing and stops for reduced motion", () => {
  const start = show.indexOf("@media (prefers-reduced-motion: no-preference)");
  assert.ok(start > 0);
  assert.doesNotMatch(show.slice(0, start), /\banimation\s*:(?!\s*none)/, "an animation outside the motion block");
  for (const [, name, body] of show.matchAll(/@keyframes ([\w-]+) \{((?:[^{}]*\{[^{}]*\})*[^{}]*)\}/g)) {
    // Filter and opacity since the falling cards (owner, 2026-12-28), and nothing ever ends or starts unseen.
    assert.doesNotMatch(body, /opacity:\s*0(?:\.0+)?\s*[;}]/, name);
    for (const [, prop] of body.matchAll(/([a-z-]+)\s*:/g)) assert.ok(["transform", "opacity", "filter", "background-position"].includes(prop), `${name} animates ${prop}`);
  }
});
