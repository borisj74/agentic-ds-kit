/**
 * CustomerDetailScreen: the landmarks and h1, the breadcrumb, the header Badges and actions, the
 * Scorecards, the tabs with their panel, the Invoices Table, the past-due Alert, the rail, and the
 * loading and not-found states. Runs against the built kit (dist): build first (npm run build -w
 * agentic-ds-kit). CSS imports are stubbed so the pieces render on the server with react-dom/server.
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
let CustomerDetailScreen;
let SAMPLE;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ CustomerDetailScreen } = await import("../dist/ui/CustomerDetailScreen/CustomerDetailScreen.js"));
  SAMPLE = await import("../dist/ui/CustomerDetailScreen/customerDetail.sample.js");
});

const render = (props = {}) => renderToStaticMarkup(React.createElement(CustomerDetailScreen, props));
const count = (out, needle) => out.split(needle).length - 1;

describe("CustomerDetailScreen", () => {
  test("own main named for the customer, h1 and the app nav aside", () => {
    const out = render();
    assert.match(out, /<main[^>]*aria-label="Acme Logistics"/);
    assert.match(out, /<h1[^>]*>Acme Logistics<\/h1>/);
    assert.match(out, /aria-label="App"/);
    assert.match(out, /<aside[^>]*aria-label="Account"/);
  });

  test("breadcrumb: Customers, then the customer", () => {
    const out = render();
    assert.match(out, /<nav[^>]*aria-label="Breadcrumb"/);
    assert.ok(out.includes(">Customers<"));
  });

  test("plan and status in words, with the since line", () => {
    const out = render();
    assert.ok(out.includes(">Scale<"));
    assert.ok(out.includes(">Active<"));
    assert.ok(out.includes("Customer since Mar 2022"));
  });

  test("Email, one solid primary Run agent, and a named row menu", () => {
    const out = render();
    assert.ok(out.includes(">Email<"));
    assert.ok(out.includes(">Run agent<"));
    assert.ok(out.includes('aria-label="More actions for Acme Logistics"'));
  });

  test("four Scorecards: MRR, Balance due, Lifetime value, Health score in words", () => {
    const out = render();
    for (const label of ["MRR", "Balance due", "Lifetime value", "Health score"]) assert.ok(out.includes(label), label);
    assert.ok(out.includes("$4,600"));
    assert.ok(out.includes("$4,600.00 overdue · 1 invoice"));
    assert.ok(out.includes("Good"));
  });

  test("tabs are a named tablist with one tabpanel; Overview opens first", () => {
    const out = render();
    assert.match(out, /role="tablist"[^>]*aria-label="Acme Logistics sections"|aria-label="Acme Logistics sections"[^>]*role="tablist"/);
    assert.equal(count(out, 'role="tab"'), 5);
    assert.equal(count(out, 'role="tabpanel"'), 1);
    assert.ok(out.includes(">Contacts<"));
    assert.ok(out.includes("1 invoice overdue"));
  });

  test("Invoices tab: Table with caption, status in words and a named row menu", () => {
    const out = render({ tab: "invoices" });
    assert.ok(out.includes("Invoices for Acme Logistics, newest first. 8 invoices."));
    for (const word of ["Paid", "Open", "Overdue", "Draft", "Void"]) assert.ok(out.includes(`>${word}<`), word);
    assert.ok(out.includes("6 days late"));
    assert.ok(out.includes('aria-label="Actions for INV-1048"'));
  });

  test("Activity tab: day groups and the rows", () => {
    const out = render({ tab: "activity" });
    for (const day of ["Today", "Yesterday", "Nov 17"]) assert.ok(out.includes(day), day);
    assert.ok(out.includes("Payment for INV-1048 failed"));
  });

  test("Agents tab: named View run and Open agent", () => {
    const out = render({ tab: "agents" });
    assert.ok(out.includes('aria-label="View run of Dunning"'));
    assert.ok(out.includes('aria-label="Open Refunds"'));
    assert.ok(!out.includes('aria-label="View run of Refunds"'));
  });

  test("past due: a page Alert says how much and how late", () => {
    // The library build keeps only the samples the screen uses; the past-due case is built here.
    const customer = { ...SAMPLE.SAMPLE_CUSTOMER, status: "past-due", balanceDue: 13800, health: 48 };
    const invoices = SAMPLE.SAMPLE_INVOICES.map((invoice) =>
      invoice.id === "inv-1046" ? { ...invoice, status: "overdue", late: "36 days late" } : invoice,
    );
    const out = render({ customer, invoices });
    assert.ok(out.includes("Acme Logistics is past due"));
    assert.ok(out.includes("$9,200.00 is overdue across 2 invoices, the oldest 36 days late."));
    assert.ok(out.includes("Email Priya Shah"));
    assert.ok(out.includes(">Past due<"));
  });

  test("loading: main is busy and the actions are disabled", () => {
    const out = render({ loading: true });
    assert.match(out, /<main[^>]*aria-busy="true"/);
    assert.ok(!out.includes("Customer since"));
    assert.ok(!out.includes('role="tablist"'));
  });

  test("not found: Empty with Back to customers, no actions", () => {
    const out = render({ customer: null });
    assert.match(out, /<h1[^>]*>Customer not found<\/h1>/);
    assert.ok(out.includes("We can&#x27;t find this customer") || out.includes("We can't find this customer"));
    assert.ok(out.includes(">Back to customers<"));
    assert.ok(!out.includes(">Run agent<"));
  });
});
