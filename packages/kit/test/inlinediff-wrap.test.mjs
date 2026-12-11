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

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ InlineDiff } = await import("../dist/ui/InlineDiff/InlineDiff.js"));
});

const lines = [{ type: "add", newNo: 1, text: "export const apiRateLimit = rateLimit({ windowMs: MINUTE, limit: 100 });" }];
const render = (props) => renderToStaticMarkup(React.createElement(InlineDiff, { title: "New file", file: "src/a.ts", lines, ...props }));

/** Class tokens on the card's root <section>. */
const rootClasses = (html) => new Set(html.match(/^<section[^>]*class="([^"]*)"/)[1].split(/\s+/).filter(Boolean));

describe("InlineDiff wrapLines", () => {
  test("off by default: the card's classes match wrapLines={false}", () => {
    assert.deepEqual(rootClasses(render()), rootClasses(render({ wrapLines: false })));
  });

  test("on: the card gains exactly one class and keeps its + mark and line text", () => {
    const off = rootClasses(render());
    const on = rootClasses(render({ wrapLines: true }));
    const added = [...on].filter((name) => !off.has(name));
    assert.equal(added.length, 1);
    assert.ok([...off].every((name) => on.has(name)));
    const html = render({ wrapLines: true });
    assert.ok(html.includes("export const apiRateLimit"));
    assert.ok(html.includes("Added"));
  });
});
