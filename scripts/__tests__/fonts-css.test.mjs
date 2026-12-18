import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const css = readFileSync(
  path.join(path.dirname(fileURLToPath(import.meta.url)), "../../src/styles/fonts.css"),
  "utf8"
);

test("fonts.css uses font-display optional to avoid late font swaps", () => {
  const displays = [...css.matchAll(/font-display:\s*(\w+)/g)].map((m) => m[1]);
  assert.ok(displays.length > 0);
  assert.ok(displays.every((d) => d === "optional"));
});

test("fonts.css ships metric-matched fallback faces for Geist and Geist Mono", () => {
  assert.match(css, /font-family:\s*"Geist Fallback"/);
  assert.match(css, /font-family:\s*"Geist Mono Fallback"/);
  assert.match(css, /size-adjust:/);
});

test("fonts.css only declares latin and latin-ext variable faces", () => {
  assert.match(css, /geist-latin-wght-normal\.woff2/);
  assert.match(css, /geist-latin-ext-wght-normal\.woff2/);
  assert.doesNotMatch(css, /cyrillic/);
  assert.doesNotMatch(css, /vietnamese/);
});
