/**
 * Card badgePlacement: "below" (default) keeps the Badge under the title, as every Card had it;
 * "end" puts it on the title row after the title. The title still names the article.
 * SSR through the CSS stub. Runs against the built kit (dist).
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

let render;
let badge;

before(async () => {
  const React = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { Card } = await import("../dist/ui/Card/Card.js");
  const { Badge } = await import("../dist/ui/Badge/Badge.js");
  badge = React.createElement(Badge, { tone: "neutral", appearance: "soft", size: "sm" }, "EU region");
  render = (props) => renderToStaticMarkup(React.createElement(Card, props, "Body"));
});

const titleRow = /class="[^"]*_titleRow_[^"]*"/;

describe("Card badgePlacement", () => {
  test("default is below: no title row, the Badge follows the title", () => {
    const html = render({ title: "Stripe", badge });
    assert.doesNotMatch(html, titleRow);
    assert.match(html, /<\/h2><div class="[^"]*_badge_[^"]*">.*EU region/s);
    assert.equal(html, render({ title: "Stripe", badge, badgePlacement: "below" }), "below is the default");
  });

  test("end puts title and Badge in one row, title first, and the title still names the article", () => {
    const html = render({ title: "Stripe", badge, badgePlacement: "end" });
    assert.match(html, new RegExp(`<div ${titleRow.source}><h2 id="([^"]+)"[^>]*>Stripe</h2><div class="[^"]*_badge_[^"]*">.*EU region.*</div></div>`, "s"));
    const id = html.match(/<h2 id="([^"]+)"/)[1];
    assert.match(html, new RegExp(`<article[^>]*aria-labelledby="${id}"`));
  });

  test("end without a badge or a title draws no title row", () => {
    assert.doesNotMatch(render({ title: "Stripe", badgePlacement: "end" }), titleRow);
    assert.doesNotMatch(render({ badge, badgePlacement: "end" }), titleRow);
  });
});
