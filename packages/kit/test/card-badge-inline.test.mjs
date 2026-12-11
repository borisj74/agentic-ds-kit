/**
 * Card badgeInline (opt-in): the badge shares the title's line in one row; off, the markup is the
 * same as before (badge under the title). SSR through the CSS stub. Runs against the built kit (dist).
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
let render;
let Card;
let Badge;

before(async () => {
  React = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  Card = (await import("../dist/ui/Card/Card.js")).Card;
  Badge = (await import("../dist/ui/Badge/Badge.js")).Badge;
  render = (props) => renderToStaticMarkup(React.createElement(Card, props, "Body"));
});

describe("Card badgeInline", () => {
  const badge = () => React.createElement(Badge, { tone: "neutral", size: "sm" }, "Estimate");

  test("off by default: the badge sits under the title, not in a title row", () => {
    const html = render({ title: "Next invoice", badge: badge() });
    assert.doesNotMatch(html, /_titleRow_/);
    assert.match(html, /<\/h2><div class="_badge_[^"]+">/);
  });

  test("on: the title and badge share one row, title first", () => {
    const html = render({ title: "Next invoice", badge: badge(), badgeInline: true });
    assert.match(html, /<div class="_titleRow_[^"]+"><h2 id="[^"]+" class="[^"]*">Next invoice<\/h2><div class="_badge_[^"]+">/);
  });

  test("on without a badge or a title changes nothing", () => {
    assert.equal(render({ title: "Next invoice", badgeInline: true }), render({ title: "Next invoice" }));
  });
});
