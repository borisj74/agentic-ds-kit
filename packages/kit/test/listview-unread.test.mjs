/**
 * ListView unread (the row name, the heavier title flag and the dot lane) and detailInset. SSR render through the CSS stub. Runs against
 * the built kit (dist): build first (npm run build -w agentic-ds-kit).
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
let ListView;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ ListView } = await import("../dist/ui/ListView/ListView.js"));
});

const render = (items) => renderToStaticMarkup(React.createElement(ListView, { label: "Inbox", items }));

describe("ListView unread", () => {
  test("an unread row starts its name with Unread and marks the row; a read row does neither", () => {
    const out = render([
      { id: "a", primary: "Dana mentioned you", secondary: "INV-1048", icon: "Mail", unread: true },
      { id: "b", primary: "Sam joined", secondary: "Northwind", icon: "User", unread: false },
    ]);
    assert.ok(out.includes('aria-label="Unread, Dana mentioned you, INV-1048"'));
    assert.ok(out.includes('aria-label="Sam joined, Northwind"'));
    assert.equal(out.split("data-unread=").length - 1, 1);
  });

  test("once any row sets unread, every row gets the lane; left out everywhere, none does", () => {
    const lanes = (out) => out.split('aria-hidden="true"').length - 1;
    const withLane = render([
      { id: "a", primary: "One", unread: true },
      { id: "b", primary: "Two", unread: false },
    ]);
    const without = render([
      { id: "a", primary: "One" },
      { id: "b", primary: "Two" },
    ]);
    assert.equal(lanes(withLane) - lanes(without), 2);
  });
});

describe("ListView detailInset", () => {
  const open = (props) => {
    const items = [{ id: "a", primary: "One", icon: "Mail", detail: React.createElement("p", null, "Panel") }];
    return renderToStaticMarkup(React.createElement(ListView, { label: "List", items, expanded: ["a"], ...props }));
  };

  test("copy is the default and adds nothing; row marks the panel", () => {
    assert.ok(!open({}).includes("data-inset="));
    assert.ok(!open({ detailInset: "copy" }).includes("data-inset="));
    assert.ok(open({ detailInset: "row" }).includes('data-inset="row"'));
  });
});
