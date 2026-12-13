/**
 * PageHeader narrow row: kit IconButtons in actions get PageHeader's own box (so the narrow layout
 * keeps them, and the ⋯ menu, in the title row), while labelled Buttons stay bare and move under
 * the title, even with an explicit aria-label. The subtitle uses the 14/20 body-sm tokens.
 * SSR through the CSS stub against dist, plus a read of the CSS module source.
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

const css = readFileSync(new URL("../ui/PageHeader/PageHeader.module.css", import.meta.url), "utf8");

let React;
let render;
let Button;
let IconButton;

before(async () => {
  React = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  ({ Button } = await import("../dist/ui/Button/Button.js"));
  ({ IconButton } = await import("../dist/ui/IconButton/IconButton.js"));
  const { PageHeader } = await import("../dist/ui/PageHeader/PageHeader.js");
  render = (props) => renderToStaticMarkup(React.createElement(PageHeader, { title: "Run this plan?", ...props }));
});

const h = (...args) => React.createElement(...args);
// PageHeader's own box around an IconButton: a span with its iconAction class.
const wrapped = (html, label) => new RegExp(`<span class="[^"]*iconAction[^"]*"><button[^>]*aria-label="${label}"`).test(html);

describe("PageHeader narrow row", () => {
  test("an IconButton in actions sits in PageHeader's own box", () => {
    const html = render({ actions: h(IconButton, { icon: "Menu", ariaLabel: "Menu" }) });
    assert.ok(wrapped(html, "Menu"), html);
  });

  test("IconButtons inside nested fragments are found, in order", () => {
    const actions = h(
      React.Fragment,
      null,
      h(IconButton, { icon: "Menu", ariaLabel: "Menu" }),
      h(React.Fragment, null, h(Button, null, "Templates"), h(Button, null, "New agent")),
    );
    const html = render({ actions });
    assert.ok(wrapped(html, "Menu"), html);
    assert.match(html, /aria-label="Menu".*Templates.*New agent/s);
  });

  test("a labelled Button with an explicit aria-label is not boxed, so it moves under the title", () => {
    const actions = h(
      React.Fragment,
      null,
      h(IconButton, { icon: "Menu", ariaLabel: "Menu" }),
      h(Button, { "aria-label": "Stop this run", iconStart: "Square" }, "Stop run"),
    );
    const html = render({ actions });
    assert.ok(wrapped(html, "Menu"), html);
    assert.doesNotMatch(html, /iconAction[^"]*"><button(?:(?!<\/button>).)*Stop run/s);
    assert.match(html, /<button[^>]*>(?:(?!<\/button>).)*Stop run/s);
  });

  test("a lone labelled Button renders bare, as before", () => {
    const html = render({ actions: h(Button, null, "New invoice") });
    assert.doesNotMatch(html, /iconAction/);
  });

  test("narrow CSS keeps boxed icons and the ⋯ menu in the title row and sends the rest under it", () => {
    assert.match(css, /\.iconAction\s*\{\s*display: contents;/);
    assert.match(css, /\.iconsUp > \.actions,[^{]*\{\s*display: contents;/);
    assert.match(css, /\.iconsUp:not\(:has\(> \.avatar\)\) > \.content > \.subtitle\s*\{[^}]*flex-basis: 100%/, "subtitle keeps the full width");
    assert.match(css, /\.iconsUp > \.actions > \.iconAction,\s*\.iconsUp > \.actions > \.overflowMenu\s*\{[^}]*height: var\(--type-line-heading-5\)/);
    assert.match(css, /\.iconsUp > \.actions > :not\(\.iconAction, \.overflowMenu, \.overflowInline\)\s*\{\s*order: 2;/);
    assert.doesNotMatch(css, /button\[aria-label\]/, "never select on aria-label");
  });

  test("subtitle is 14/20 with the body-sm tokens", () => {
    const block = css.match(/\n\.subtitle \{[^}]*\}/)[0];
    assert.match(block, /font-size: var\(--type-size-body-sm\);/);
    assert.match(block, /line-height: var\(--type-line-body-sm\);/);
  });
});
