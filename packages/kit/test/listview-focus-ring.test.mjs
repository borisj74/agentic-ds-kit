/**
 * ListView focus: one ring per focused row. The kit ring is on the inner row (inset, follows the row's
 * corners); the item that takes focus draws no outline, so the browser's square default never stacks a
 * second ring on top of it or sticks out past a rounded Card corner. Reads the CSS source.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

const css = readFileSync(new URL("../ui/ListView/ListView.module.css", import.meta.url), "utf8");

function rule(selector) {
  const at = css.indexOf(`${selector} {`);
  assert.ok(at >= 0, `missing ${selector}`);
  return css.slice(at, css.indexOf("}", at));
}

describe("ListView focus ring", () => {
  test("the focused item draws no outline of its own", () => {
    assert.match(rule(".item:focus-visible"), /outline: none/);
  });

  test("the kit ring stays on the inner row, inset so a Card edge never cuts it", () => {
    const ring = rule(".item:focus-visible > .row");
    assert.match(ring, /outline: var\(--border-focus-width\) solid var\(--focus-ring\)/);
    assert.match(ring, /outline-offset: calc\(-1 \* var\(--border-focus-width\)\)/);
  });

  test("group headers keep their own ring", () => {
    assert.match(rule("button.groupHeader:focus-visible"), /outline: var\(--border-focus-width\) solid var\(--focus-ring\)/);
  });
});
