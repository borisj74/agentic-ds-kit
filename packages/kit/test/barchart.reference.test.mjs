/**
 * BarChart opt-in referenceLine: which bars are past it, the warning / neutral fill with overTone,
 * and no change without it. The plot paints only after it measures its width, so this checks the
 * helpers the bars use. Runs against the built kit (dist); `npm test` builds first. CSS imports are
 * stubbed.
 */
import assert from "node:assert/strict";
import { register } from "node:module";
import { before, describe, test } from "node:test";

register(
  "data:text/javascript," +
    encodeURIComponent(`
export async function load(url, context, next) {
  if (url.endsWith(".css")) return { format: "module", source: "", shortCircuit: true };
  return next(url, context);
}`),
);

let overReference;
let referenceFill;

before(async () => {
  ({ overReference, referenceFill } = await import("../dist/ui/BarChart/BarChart.js"));
});

describe("BarChart referenceLine", () => {
  const pace = { value: 333, label: "Pace", overTone: "warning" };

  test("overReference is strictly over the line and ignores bad input", () => {
    assert.equal(overReference(334, pace), true);
    assert.equal(overReference(333, pace), false);
    assert.equal(overReference(10, pace), false);
    assert.equal(overReference(Number.NaN, pace), false);
    assert.equal(overReference(400, { value: Number.NaN, label: "Bad" }), false);
    assert.equal(overReference(400, undefined), false);
  });

  test("overTone warning: warning fill over the line, neutral grey under it", () => {
    assert.equal(referenceFill(420, pace), "var(--fill-warning)");
    assert.equal(referenceFill(280, pace), "var(--border-strong)");
  });

  test("off by default: no reference, or no overTone, leaves the bar colour alone", () => {
    assert.equal(referenceFill(420, undefined), undefined);
    assert.equal(referenceFill(420, { value: 333, label: "Pace" }), undefined);
  });
});
