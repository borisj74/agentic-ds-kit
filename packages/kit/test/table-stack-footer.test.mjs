/**
 * Table stack with a footer: below 480px the footer row stacks like the body rows. A tfoot left as a
 * real table row keeps the table's columns, and each stacked (flex) row then fills only the first
 * column instead of the container (seen in a flush Card at 390px). Runs against the built kit (dist).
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

const css = readFileSync(new URL("../dist/ui/Table/Table.kit.css", import.meta.url), "utf8");
const stackCss = css.slice(css.indexOf("@container"));
const rules = [...stackCss.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim(), body: m[2] }));

describe("Table CSS: stacked footer fills the container", () => {
  test("the stacked footer row is a flex row with the card inset", () => {
    const hit = rules.find((r) => /\._stack_\w+ \._tfoot_\w+ \._tr_\w+$/.test(r.selector));
    assert.ok(hit, "a .stack .tfoot .tr rule inside @container");
    assert.match(hit.body, /display:\s*flex/);
    assert.match(hit.body, /padding-inline:\s*var\(--table-inset\)/);
    assert.match(hit.body, /border-top:[^;]*var\(--border-faint\)/);
  });

  test("stacked footer cells drop their table-cell box", () => {
    const hit = rules.find((r) => /\._stack_\w+ \._tfoot_\w+ \._tr_\w+ \._td_\w+$/.test(r.selector));
    assert.ok(hit, "a .stack .tfoot .tr .td rule inside @container");
    assert.match(hit.body, /width:\s*auto/);
    assert.match(hit.body, /min-width:\s*0/);
    assert.match(hit.body, /padding:\s*0/);
    assert.match(hit.body, /border-top:\s*none/);
  });

  test("the footer value sits at the end, before the row menu slot", () => {
    const hit = rules.find((r) => /\._stack_\w+ \._tfoot_\w+ \._numeric_\w+$/.test(r.selector));
    assert.ok(hit, "a .stack .tfoot .numeric rule inside @container");
    assert.match(hit.body, /margin-inline-start:\s*auto/);
  });

  test("with row actions the empty footer cell keeps the 56px menu slot", () => {
    const hit = rules.find((r) => /\._stack_\w+ \._tfoot_\w+ \._actions_\w+$/.test(r.selector));
    assert.ok(hit, "a .stack .tfoot .actions rule inside @container");
    assert.match(hit.body, /flex:\s*0 0 calc\(var\(--space-12\) \+ var\(--space-2\)\)/);
  });

  test("under a highlighted last row the stacked footer drops its top line", () => {
    const hit = rules.find((r) =>
      /\._stack_\w+ \._tbody_\w+:has\(>\s*\._tr_\w+\._highlight_\w+:last-child\)\s*\+\s*\._tfoot_\w+ \._tr_\w+/.test(r.selector),
    );
    assert.ok(hit);
    assert.match(hit.body, /border-top-color:\s*transparent/);
  });
});

describe("Table markup: stack with footer", () => {
  let h;
  let render;
  let Table;

  before(async () => {
    const React = await import("react");
    h = React.createElement;
    ({ renderToStaticMarkup: render } = await import("react-dom/server"));
    ({ Table } = await import("../dist/ui/Table/Table.js"));
  });

  test("the footer keeps its tfoot, spanning label and value cell", () => {
    const html = render(
      h(Table, {
        stack: true,
        columns: [
          { key: "item", header: "Item" },
          { key: "qty", header: "Qty", numeric: true },
          { key: "amount", header: "Amount", numeric: true },
        ],
        rows: [{ item: "Platform seats", qty: "12", amount: "$1,200" }],
        footer: { label: "Total due", value: "$1,200" },
      }),
    );
    const foot = html.match(/<tfoot[^>]*>([\s\S]*)<\/tfoot>/);
    assert.ok(foot, "a tfoot");
    assert.match(foot[1], /<td[^>]*colSpan="2"[^>]*>Total due<\/td>/i);
    assert.match(foot[1], /<td class="[^"]*_numeric_\w+[^"]*">\$1,200<\/td>/);
  });
});
