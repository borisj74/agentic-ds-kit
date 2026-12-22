/**
 * DataGrid locked cells, read-only rows and expanded rows: what renders. SSR through the CSS stub.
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
let DataGrid;
let logic;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ DataGrid } = await import("../dist/ui/DataGrid/DataGrid.js"));
  logic = await import("../dist/ui/DataGrid/dataGrid.logic.js");
});

const columns = [
  { key: "description", header: "Description" },
  { key: "qty", header: "Qty", type: "number", validate: (v) => (Number(v) >= 1 ? undefined : "enter 1 or more") },
  { key: "tax", header: "Tax", type: "select", options: [{ value: "vat20", label: "VAT 20%" }], readOnly: true },
];

const rows = [
  { id: "1", description: "Billed plan", qty: "-1", tax: "vat20" },
  { id: "2", description: "Credits", qty: "2", tax: "vat20" },
];

const isRowReadOnly = (row) => row.id === "1";
const h = (props) =>
  renderToStaticMarkup(React.createElement(DataGrid, { label: "Lines", columns, rows, ...props }));

describe("DataGrid locked cells", () => {
  test("a read-only column shows plain text on every row", () => {
    const html = h({});
    assert.ok(!/aria-label="Tax, row/.test(html));
    assert.equal((html.match(/VAT 20%/g) ?? []).length, 2);
  });

  test("a readOnly function locks only the rows it picks", () => {
    const html = h({ columns: [{ key: "description", header: "Description", readOnly: isRowReadOnly }] });
    assert.ok(!/aria-label="Description, row 1/.test(html));
    assert.match(html, /aria-label="Description, row 2: Credits"/);
  });

  test("a read-only row has no cell buttons, no Remove, and keeps its column in place", () => {
    const html = h({ isRowReadOnly, canRemoveRows: true });
    assert.ok(!/row 1[:"]/.test(html));
    assert.match(html, /aria-label="Remove row 2"/);
  });

  test("validate skips locked cells, so the row stays in totals", () => {
    assert.deepEqual(logic.cellErrors(columns, rows[0], true), {});
    const html = h({
      isRowReadOnly,
      errorSummary: true,
      totals: (valid) => [{ label: "Valid", value: `${valid.length} lines` }],
    });
    assert.ok(!html.includes("aria-invalid"));
    assert.ok(html.includes("2 lines"));
  });
});

describe("DataGrid expanded rows", () => {
  const expanded = [
    { id: "1", content: "First detail" },
    { id: "2", content: "Second detail" },
    { id: "gone", content: "Nowhere" },
  ];

  test("each open row gets a full-width row right under it; unknown ids are ignored", () => {
    const html = h({ expanded });
    assert.ok(html.indexOf("Billed plan") < html.indexOf("First detail"));
    assert.ok(html.indexOf("First detail") < html.indexOf("Credits"));
    assert.ok(html.indexOf("Credits") < html.indexOf("Second detail"));
    assert.ok(!html.includes("Nowhere"));
    assert.equal((html.match(/<td[^>]*colSpan="3"/g) ?? []).length, 3, "row 1 message, then two details");
  });

  test("one object works like Table; the detail follows the row's error message", () => {
    const html = h({ expanded: { id: "1", content: "First detail" } });
    assert.ok(html.indexOf("enter 1 or more") < html.indexOf("First detail"));
    assert.ok(!html.includes("Second detail"));
  });

  test("no expand control without onExpandedChange", () => {
    assert.ok(!h({ expanded }).includes("aria-expanded"));
  });

  test("onExpandedChange adds a control per row, wired to the detail", () => {
    const html = h({ expanded: expanded[0], onExpandedChange() {}, rowNumbers: true });
    const open = html.match(/<button[^>]*aria-label="Show details, row 1"[^>]*>/)[0];
    const shut = html.match(/<button[^>]*aria-label="Show details, row 2"[^>]*>/)[0];
    assert.match(open, /aria-expanded="true"/);
    assert.match(shut, /aria-expanded="false"/);
    assert.ok(html.includes(`id="${open.match(/aria-controls="([^"]+)"/)[1]}"`));
    assert.equal((html.match(/<td[^>]*colSpan="5"/g) ?? []).length, 2, "message and detail span every column");
  });
});
