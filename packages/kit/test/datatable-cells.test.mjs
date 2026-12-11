/**
 * DataTable / Cell opt-in additions: Cell meta (a second, muted line), Cell type "change" (signed
 * text and a bar, read as Up or Down) and DataTableColumn hideBelow. Runs against the built kit
 * (dist): build first (npm run build -w agentic-ds-kit).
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
let Cell;
let DataTable;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ Cell } = await import("../dist/ui/Cell/Cell.js"));
  ({ DataTable } = await import("../dist/ui/DataTable/DataTable.js"));
});

const cell = (props) => renderToStaticMarkup(React.createElement(Cell, props));
const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

describe("Cell meta", () => {
  test("type text with meta shows the label over a second line", () => {
    const html = cell({ label: "Northwind Traders", meta: "Enterprise · +18%" });
    assert.ok(html.includes("Northwind Traders"));
    assert.ok(html.includes("Enterprise · +18%"));
    assert.ok(html.indexOf("Northwind") < html.indexOf("Enterprise"));
  });

  test("defaults unchanged: no meta renders the same as before", () => {
    assert.equal(cell({ label: "Globex", meta: undefined }), cell({ label: "Globex" }));
  });

  test("meta is ignored by other types", () => {
    assert.equal(cell({ type: "badge", label: "Paid", meta: "x" }), cell({ type: "badge", label: "Paid" }));
  });
});

describe("Cell change", () => {
  test("positive: reads Up with the unsigned amount; the signed text and bar are hidden from readers", () => {
    const html = cell({ type: "change", label: "+$1,501", value: 100 });
    assert.ok(text(html).startsWith("Up $1,501"));
    assert.ok(html.includes('aria-hidden="true">+$1,501'));
    assert.ok(html.includes('aria-valuenow="100"'));
  });

  test("negative: reads Down, the bar takes the size of the share", () => {
    const html = cell({ type: "change", label: "−$247", value: -16 });
    assert.ok(text(html).startsWith("Down $247"));
    assert.ok(html.includes('aria-valuenow="16"'));
  });

  test("the share is clamped to −100…100", () => {
    assert.ok(cell({ type: "change", label: "+$9", value: 400 }).includes('aria-valuenow="100"'));
  });
});

describe("DataTable hideBelow", () => {
  const columns = [
    { key: "name", header: "Customer" },
    { key: "amount", header: "Revenue", type: "number" },
    { key: "change", header: "Change", type: "number" },
  ];
  const rows = [{ id: "a", name: "Hooli", amount: "$3,180", change: { type: "change", label: "+$62", value: 4 } }];
  const table = (cols) => renderToStaticMarkup(React.createElement(DataTable, { caption: "What moved it", columns: cols, rows }));

  test("defaults unchanged: no hideBelow renders the same as before", () => {
    assert.equal(table(columns.map((column) => ({ ...column, hideBelow: undefined }))), table(columns));
  });

  test("hideBelow sm marks the header and every cell of that column, and no other", () => {
    const html = table(columns.map((column) => (column.key === "amount" ? { ...column, hideBelow: "sm" } : column)));
    const marked = html.match(/_hideSm_/g) ?? [];
    assert.equal(marked.length, 2);
    assert.ok(/<th[^>]*_hideSm_[^>]*>.*?Revenue/.test(html));
  });
});
