/**
 * The Stage's Controls toggle is a kit Button. Button's own `.button { display: inline-flex }` is
 * one class, so a one-class toggle rule only wins when its sheet happens to load later, and
 * production bundles can load Button last (the toggle then leaks onto desktop). Every rule that
 * styles `.controlsToggle` must carry at least one more class so it wins on specificity instead.
 * The real check on a production build is scripts/controls-toggle-browser.mjs.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../app/components/ComponentDoc.module.css", import.meta.url), "utf8")
  .replace(/\/\*[\s\S]*?\*\//g, "");

test("every .controlsToggle rule out-ranks the kit Button's one-class display rule", () => {
  const selectors = [...css.matchAll(/([^{}]*\.controlsToggle\b[^{}]*)\{/g)]
    .flatMap((match) => match[1].split(","))
    .map((selector) => selector.trim())
    .filter((selector) => selector.includes(".controlsToggle"));

  assert.ok(selectors.length >= 2, "expected the hide rule and the small-screen show rule");
  for (const selector of selectors) {
    const classes = selector.match(/\.[A-Za-z_][\w-]*/g) ?? [];
    assert.ok(classes.length >= 2, `"${selector}" has one class; it ties with .button and depends on chunk order`);
  }
});
