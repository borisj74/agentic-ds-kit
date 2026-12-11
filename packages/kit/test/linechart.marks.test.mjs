/**
 * LineChart opt-in marks: missing="gap", xBand, annotations, series endTag and referenceLine overTone.
 * Logic helpers plus SSR (the plot measures its width in the browser, so SSR draws no SVG geometry;
 * marks are checked in the browser). Runs against the built kit (dist): build first (npm run build -w agentic-ds-kit).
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

let logic;
let React;
let renderToStaticMarkup;
let LineChart;

before(async () => {
  logic = await import("../dist/ui/LineChart/lineChart.logic.js");
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ LineChart } = await import("../dist/ui/LineChart/LineChart.js"));
});

const labels = ["1 Dec", "2 Dec", "3 Dec", "4 Dec", "5 Dec"];
const spent = [100, 300, 600, undefined, undefined];
const forecast = [undefined, undefined, 600, 3900, 4400];

const render = (props) =>
  renderToStaticMarkup(
    React.createElement(LineChart, {
      title: "Spend",
      labels,
      series: [
        { label: "Spent", data: spent },
        { label: "Forecast", data: forecast, dashed: true },
      ],
      ...props,
    }),
  );

describe("LineChart marks logic", () => {
  test("finiteRuns: one run over every index by default; gap splits on missing values", () => {
    assert.deepEqual(logic.finiteRuns(spent, 5, false), [[0, 1, 2, 3, 4]]);
    assert.deepEqual(logic.finiteRuns(spent, 5, true), [[0, 1, 2]]);
    assert.deepEqual(logic.finiteRuns(forecast, 5, true), [[2, 3, 4]]);
    assert.deepEqual(logic.finiteRuns([1, undefined, 2, 3, Number.NaN], 5, true), [[0], [2, 3]]);
    assert.deepEqual(logic.finiteRuns([], 0, false), []);
  });

  test("crossingsAbove: fractional index where a line rises past the threshold, gaps skipped", () => {
    assert.deepEqual(logic.crossingsAbove(forecast, 4000), [3.2]);
    assert.deepEqual(logic.crossingsAbove(spent, 4000), []);
    assert.deepEqual(logic.crossingsAbove([5000, 3000, 5000], 4000), [1.5]);
  });

  test("pinLevels: neighbours that would overlap stack up; far pins stay at level 0", () => {
    assert.deepEqual(logic.pinLevels([{ x: 100, width: 120 }, { x: 160, width: 120 }, { x: 600, width: 80 }], 8), [0, 1, 0]);
    assert.deepEqual(logic.pinLevels([{ x: 160, width: 120 }, { x: 100, width: 120 }], 8), [1, 0]);
    assert.deepEqual(logic.pinLevels([], 8), []);
  });
});

describe("LineChart marks render", () => {
  test("defaults unchanged: missing zero, overTone and empty marks render the same markup as leaving them out", () => {
    const base = render({ referenceLine: { value: 4000, label: "Budget" } });
    const explicit = render({ missing: "zero", annotations: [], referenceLine: { value: 4000, label: "Budget" } });
    assert.equal(explicit, base);
  });

  test("marks are opt-in: every new prop together still renders the chart frame and legend on the server", () => {
    const html = render({
      missing: "gap",
      referenceLine: { value: 4000, label: "Budget", overTone: "danger" },
      xBand: { from: 3, to: 4, label: "Over budget · 2 days", tone: "danger" },
      annotations: [{ index: 1, label: "Collections agent", value: "+$203", tone: "danger" }],
      series: [
        { label: "Spent", data: spent, endTag: true },
        { label: "Forecast", data: forecast, dashed: true, endTag: "5 Dec · $4,400" },
      ],
    });
    assert.ok(html.includes("Spent"));
    assert.ok(html.includes("Forecast"));
  });
});
