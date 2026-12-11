/**
 * InlineDiff wrapLines (opt-in): the card opts into its own container so long lines wrap at narrow widths.
 * Runs against the built kit (dist): build first (npm run build -w agentic-ds-kit).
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

let React;
let renderToStaticMarkup;
let InlineDiff;
let styles;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ InlineDiff } = await import("../dist/ui/InlineDiff/InlineDiff.js"));
  styles = (await import("../dist/ui/InlineDiff/InlineDiff.module.css.js")).default;
});

const lines = [{ type: "add", newNo: 1, text: "export const apiRateLimit = rateLimit({ windowMs: MINUTE, limit: 100 });" }];
const render = (props) => renderToStaticMarkup(React.createElement(InlineDiff, { title: "New file", file: "src/a.ts", lines, ...props }));

describe("InlineDiff wrapLines", () => {
  test("off by default: no wrap class", () => {
    assert.ok(styles.wrapLines);
    assert.ok(!render().includes(styles.wrapLines));
  });

  test("on: the card carries the wrap class and keeps its + mark and line text", () => {
    const html = render({ wrapLines: true });
    assert.ok(html.includes(styles.wrapLines));
    assert.ok(html.includes("export const apiRateLimit"));
    assert.ok(html.includes("Added"));
  });
});
