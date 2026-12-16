/**
 * Meter target: one decorative tick at the given percent, bar only. Left out, the markup is
 * exactly what it was before the prop existed.
 * Runs against the built kit (dist): build first (npm run build -w agentic-ds-kit).
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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

let React;
let renderToStaticMarkup;
let Meter;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ Meter } = await import("../dist/ui/Meter/Meter.js"));
});

const html = (props) => renderToStaticMarkup(React.createElement(Meter, props));
const ticks = (out) => out.match(/<span class="[^"]*_target_[^"]*"[^>]*>/g) ?? [];

describe("Meter target", () => {
  test("left out: no tick, and the same markup as target undefined", () => {
    const plain = html({ value: 84, size: "sm" });
    assert.equal(ticks(plain).length, 0);
    assert.equal(html({ value: 84, size: "sm", target: undefined }), plain);
  });

  test("one aria-hidden tick at the target percent", () => {
    const found = ticks(html({ value: 84, size: "sm", target: 95 }));
    assert.equal(found.length, 1);
    assert.match(found[0], /left:95%/);
    assert.match(found[0], /aria-hidden="true"/);
  });

  test("clamped to 0–100; NaN draws nothing", () => {
    assert.match(ticks(html({ value: 10, target: 140 }))[0], /left:100%/);
    assert.match(ticks(html({ value: 10, target: -5 }))[0], /left:0%/);
    assert.equal(ticks(html({ value: 10, target: Number.NaN })).length, 0);
  });

  test("the tick does not change what screen readers hear", () => {
    const out = html({ value: 84, target: 95, label: "Confidence" });
    assert.match(out, /aria-valuenow="84"/);
    assert.match(out, /aria-valuetext="84%"/);
  });

  test("bar only: rings ignore target", () => {
    assert.equal(ticks(html({ value: 50, shape: "circle", target: 95 })).length, 0);
    assert.equal(ticks(html({ value: 50, shape: "semicircle", target: 95 })).length, 0);
  });

  test("contract lists target with an a11y line", () => {
    const contract = JSON.parse(readFileSync(new URL("../contracts/meter.json", import.meta.url), "utf8"));
    assert.equal(contract.props.target.type, "number");
    assert.ok(contract.a11y.requirements.some((line) => /target tick is decorative/.test(line)));
  });
});
