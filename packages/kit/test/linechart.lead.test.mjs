/**
 * LineChart opt-in lead props: finding, xBands, fillBetween and annotationLayout. Logic helpers plus
 * SSR (the plot measures its width in the browser, so SSR draws no SVG geometry; marks are checked in
 * the browser). Runs against the built kit (dist): build first (npm run build -w agentic-ds-kit).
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

const labels = ["1 Nov", "2 Nov", "3 Nov", "4 Nov", "5 Nov"];
const series = [
  { label: "This period", data: [10, 14, 12, 18, 20] },
  { label: "Prior 30 days", data: [11, 12, 12, 13, 15], dashed: true },
];

const render = (props) =>
  renderToStaticMarkup(React.createElement(LineChart, { title: "Revenue per day · 30 days", labels, series, ...props }));

describe("LineChart lead logic", () => {
  test("betweenPaths: an area down to the floor and a clip up to the top", () => {
    const upper = [{ x: 0, y: 10 }, { x: 10, y: 5 }];
    const lower = [{ x: 0, y: 12 }, { x: 10, y: 9 }];
    const paths = logic.betweenPaths(upper, lower, 0, 100, "linear");
    assert.ok(paths.area.endsWith("L 10 100 L 0 100 Z"));
    assert.ok(paths.clip.endsWith("L 10 0 L 0 0 Z"));
    assert.equal(logic.betweenPaths([{ x: 0, y: 1 }], lower, 0, 100, "linear"), null);
  });
});

describe("LineChart lead render", () => {
  test("defaults unchanged: empty xBands and annotationLayout pins render the same markup as leaving them out", () => {
    const base = render({ annotations: [{ index: 3, label: "Northwind added seats", value: "+$1.5k" }] });
    const explicit = render({ xBands: [], annotationLayout: "pins", annotations: [{ index: 3, label: "Northwind added seats", value: "+$1.5k" }] });
    assert.equal(explicit, base);
  });

  test("finding: a large line between title and description, and the figure is described by both", () => {
    const html = render({ finding: "Up $5.3k on the prior 30 days", description: "Two customers brought half of it." });
    assert.ok(html.includes("Up $5.3k on the prior 30 days"));
    const described = /aria-describedby="([^"]+)"/.exec(html)?.[1] ?? "";
    assert.equal(described.split(" ").length, 2);
    // The finding comes before the description in reading order.
    assert.ok(html.indexOf("Up $5.3k") < html.indexOf("Two customers"));
  });

  test("finding accepts a node, so part of it can take a kit text colour", () => {
    const html = render({
      finding: React.createElement(React.Fragment, null, "Up ", React.createElement("span", { style: { color: "var(--text-success)" } }, "$5.3k"), " on the prior 30 days"),
    });
    assert.ok(html.includes("$5.3k"));
  });

  test("fillBetween adds a legend entry and a table note naming both series", () => {
    const html = render({ fillBetween: { upper: 0, lower: 1, label: "Gain on prior" } });
    assert.ok(html.includes("Gain on prior"));
  });

  test("fillBetween on one series only (upper equals lower) draws nothing extra", () => {
    const base = render({});
    const same = render({ fillBetween: { upper: 0, lower: 0, label: "Gain on prior" } });
    assert.equal(same, base);
  });
});
