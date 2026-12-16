/**
 * InvoiceAdjustment: the markup line counts a replaced line once, the invoice shows the redline
 * (InvoiceDocument change and *Before totals), evidence rows are numbered with named open buttons,
 * moved effects read "before to value", and Issue credit note is the one solid primary.
 * Runs against the built kit (dist): build first. CSS imports are stubbed for react-dom/server.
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

const invoice = {
  number: "INV-2026-0117",
  status: "paid",
  to: "Acme Co · 12 Example St",
  issuedOn: "01 Nov 2026",
  period: "1–30 Nov 2026",
  lines: [
    { id: "plan", description: "Pro plan · Nov 2026", quantity: 1, unitPrice: "$480.00", amount: "$480.00" },
    { id: "seats", description: "Extra seats", quantity: 3, unitPrice: "$24.00", amount: "$72.00", change: "removed" },
    { id: "seats-new", description: "Extra seats · from 31 Oct", quantity: 1, unitPrice: "$24.00", amount: "$24.00", change: "added" },
  ],
  subtotalBefore: "$652.00",
  subtotal: "$604.00",
  taxLabel: "Tax 20%",
  taxBefore: "$130.40",
  tax: "$120.80",
  totalBefore: "$782.40",
  total: "$724.80",
  footnote: "Paid 03 Nov · the $57.60 difference becomes CN-2026-0042",
};
const evidence = [
  { id: "seat-log", title: "Seat log · 2 seats removed", detail: "Dana Ortiz · 31 Oct 2026" },
  { id: "ticket", title: "Ticket #4471 · Acme billing" },
  { id: "policy", title: "Billing policy 4.2" },
];
const effects = [
  { id: "cn", label: "Credit note CN-2026-0042", value: "$57.60" },
  { id: "balance", label: "Acme's balance", before: "$0.00", value: "$57.60 credit" },
];

let logic;
let React;
let renderToStaticMarkup;
let InvoiceAdjustment;
let Button;

before(async () => {
  logic = await import("../dist/ui/InvoiceAdjustment/invoiceAdjustment.logic.js");
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ InvoiceAdjustment } = await import("../dist/ui/InvoiceAdjustment/InvoiceAdjustment.js"));
  ({ Button } = await import("../dist/ui/Button/Button.js"));
});

const base = {
  title: "Credit $57.60 on Acme's November invoice?",
  agent: "Credit note drafter",
  time: "10:42",
  invoice,
  reason: "Acme removed 2 of 3 extra seats before the run.",
  evidence,
  effects,
  effectsNote: "Can be voided until 07 Jan.",
};
function tree(props = {}) {
  let out;
  renderToStaticMarkup(
    React.createElement(function Probe() {
      out = InvoiceAdjustment({ ...base, ...props });
      return out;
    }),
  );
  return out;
}

function findAll(node, type, hits = []) {
  if (!node || typeof node !== "object") return hits;
  if (Array.isArray(node)) {
    for (const child of node) findAll(child, type, hits);
    return hits;
  }
  if (node.type === type) hits.push(node);
  findAll(node.props?.children, type, hits);
  return hits;
}

const render = (props = {}) => renderToStaticMarkup(React.createElement(InvoiceAdjustment, { ...base, ...props }));

describe("invoiceAdjustment.logic", () => {
  test("a removed line and its replacement count as one change", () => {
    assert.equal(logic.changedLineCount(invoice.lines), 1);
    assert.equal(logic.changedLineCount([{ ...invoice.lines[1] }]), 1);
    assert.equal(logic.changedLineCount([invoice.lines[0]]), 0);
  });

  test("markup line: agent, invoice, count and time; no count when nothing changed", () => {
    assert.equal(logic.markupLine("Credit note drafter", "INV-2026-0117", invoice.lines, "10:42"), "Credit note drafter marked up INV-2026-0117 · 1 line changed · 10:42");
    assert.equal(logic.markupLine("Drafter", "INV-1", [invoice.lines[0]]), "Drafter marked up INV-1");
    const two = [...invoice.lines, { ...invoice.lines[1], id: "x" }];
    assert.ok(logic.markupLine("A", "INV-1", two).includes("2 lines changed"));
  });
});

describe("InvoiceAdjustment", () => {
  test("section named by the h2 question, Needs you badge and the markup line", () => {
    const html = render();
    assert.match(html, /<section[^>]*aria-labelledby="([^"]+)"[\s\S]*<h2 id="\1"[^>]*>Credit \$57\.60 on Acme(&#x27;|')s November invoice\?<\/h2>/);
    assert.ok(html.includes("Needs you"));
    assert.ok(html.includes("Credit note drafter marked up INV-2026-0117 · 1 line changed · 10:42"));
    assert.ok(!render({ badge: "" }).includes("Needs you"));
  });

  test("the invoice shows the redline: Removed / Added in words and was … now totals", () => {
    const html = render();
    for (const text of ["Removed: ", "Added: ", "$652.00", "$604.00", "$782.40", "$724.80", "Paid", "CN-2026-0042"]) assert.ok(html.includes(text), text);
  });

  test("evidence is numbered with a named open button per row, only with onOpenEvidence", () => {
    const html = render({ onOpenEvidence() {} });
    assert.ok(html.includes("1. Seat log · 2 seats removed") && html.includes("3. Billing policy 4.2"));
    assert.ok(html.includes('aria-label="Evidence"'));
    for (const item of evidence) assert.ok(html.includes(`Open ${item.title}`), item.title);
    assert.ok(!render().includes("Open Seat log"));
  });

  test("a moved effect reads before to value; the arrow is hidden", () => {
    const html = render();
    assert.match(html, /\$0\.00<\/span><svg[^>]*aria-hidden="true"[\s\S]*?> to <\/span>[\s\S]*?\$57\.60 credit/);
    assert.ok(html.includes("<dl") && html.includes("Can be voided until 07 Jan."));
  });

  test("Issue credit note is the one solid primary, last in the decision row; Reject and Edit are outline", () => {
    const buttons = findAll(tree({ onReject() {}, onEdit() {}, onIssue() {} }), Button);
    const row = buttons.filter((b) => ["Reject", "Edit", "Issue credit note"].includes(b.props.children));
    assert.deepEqual(
      row.map((b) => [b.props.children, b.props.appearance ?? "solid", b.props.mode ?? "primary"]),
      [["Reject", "outline", "neutral"], ["Edit", "outline", "neutral"], ["Issue credit note", "solid", "primary"]],
    );
    assert.equal(row[2].props.iconStart, "Check");
    const solids = buttons.filter((b) => (b.props.appearance ?? "solid") === "solid" && (b.props.mode ?? "primary") === "primary");
    assert.equal(solids.length, 1);
    assert.ok(!render().includes("Issue credit note"), "no decision row without callbacks");
  });
});
