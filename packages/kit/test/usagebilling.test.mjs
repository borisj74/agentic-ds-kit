/**
 * UsageBilling, bill first: the next invoice estimate leads, Upgrade on the plan strip is the one
 * solid primary, names carry counts, and upgrade / download / manage payment / all invoices reach
 * the block's props. Runs against the built kit (dist): build first (npm run build -w agentic-ds-kit). CSS
 * imports are stubbed so the block renders on the server with react-dom/server.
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

const plan = { name: "Pro", price: "$49", priceNote: "per month", nextCharge: "$49.00 on 1 Dec", paymentMethod: "Visa ending 4242", upgradeTo: "Team" };
const allowance = { title: "AI credits", used: 9200, limit: 10000, unit: "credits", periodStart: "Nov 1", resetLabel: "resets Dec 1" };
const limits = [
  { id: "seats", label: "Seats", used: 5, limit: 5 },
  { id: "projects", label: "Projects", used: 8, limit: 20 },
  { id: "storage", label: "Storage", used: 41, limit: 50, unit: "GB" },
];
const invoices = [
  { id: "i5", number: "INV-0005", date: "1 Nov 2026", amount: "$49.00", status: "open" },
  { id: "i4", number: "INV-0004", date: "1 Oct 2026", amount: "$49.00", status: "paid" },
  { id: "i3", number: "INV-0003", date: "1 Sep 2026", amount: "$49.00", status: "paid" },
  { id: "i2", number: "INV-0002", date: "1 Aug 2026", amount: "$29.00", status: "overdue" },
  { id: "i1", number: "INV-0001", date: "1 Jul 2026", amount: "$29.00", status: "void" },
];

let logic;
let React;
let renderToStaticMarkup;
let UsageBilling;
let Card;
let Button;
let Table;
let BarChart;

before(async () => {
  logic = await import("../dist/ui/UsageBilling/usageBilling.logic.js");
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ UsageBilling } = await import("../dist/ui/UsageBilling/UsageBilling.js"));
  ({ Card } = await import("../dist/ui/Card/Card.js"));
  ({ Button } = await import("../dist/ui/Button/Button.js"));
  ({ Table } = await import("../dist/ui/Table/Table.js"));
  ({ BarChart } = await import("../dist/ui/BarChart/BarChart.js"));
});

const base = { plan, allowance, limits, invoices };

function render(props) {
  return renderToStaticMarkup(React.createElement(UsageBilling, { ...base, ...props }));
}

/** Render once and return the block's own element tree, so tests can call its children's handlers. */
function tree(props) {
  let out;
  renderToStaticMarkup(
    React.createElement(function Probe() {
      out = UsageBilling({ ...base, ...props });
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
  if (node.props?.badge) findAll(node.props.badge, type, hits);
  return hits;
}

const upcoming = {
  number: "INV-1886",
  to: "Northwind Traders",
  issuedOn: "1 Dec",
  period: "1–30 Nov 2026",
  lines: [
    { id: "plan", description: "Business plan · 18 seats", quantity: 18, unitPrice: "$39.00", amount: "$702.00", value: 702, tone: "brand" },
    { id: "overage", description: "Overage · 1,240 credits", quantity: 1240, unitPrice: "$0.04", amount: "$49.60", value: 49.6, tone: "danger" },
    { id: "note", description: "Credit applied", quantity: 1, unitPrice: "$0.00", amount: "$0.00" },
  ],
  subtotal: "$751.60",
  taxLabel: "VAT 20%",
  tax: "$150.32",
  taxValue: 150.32,
  total: "$901.92",
  footnote: "changes with usage until 30 Nov",
  forecast: "16,000 by 30 Nov · $240 overage · $1,130 total",
};

describe("UsageBilling logic", () => {
  test("limits near their allowance are counted", () => {
    assert.equal(logic.nearLimitCount(limits), 2);
    assert.equal(logic.limitsSummary(limits), "3 limits · 2 near their limit");
    assert.equal(logic.limitsSummary([limits[1]]), "1 limit · all within plan");
  });

  test("the allowance badge says how far over, near, or the share used", () => {
    assert.deepEqual(logic.allowanceBadge(11240, 10000, 0.8), { label: "1,240 over", tone: "danger" });
    assert.deepEqual(logic.allowanceBadge(10000, 10000, 0.8), { label: "Limit reached", tone: "danger" });
    assert.deepEqual(logic.allowanceBadge(9200, 10000, 0.8), { label: "Near limit", tone: "warning" });
    assert.deepEqual(logic.allowanceBadge(5000, 10000, 0.8), { label: "50% used", tone: "neutral" });
    assert.equal(logic.allowanceIntent(11240, 10000, 0.8), "danger");
    assert.equal(logic.allowanceIntent(5000, 10000, 0.8), undefined);
  });

  test("categories in one line and the daily note count days over the pace", () => {
    assert.equal(logic.categoryLine([{ label: "Chat", value: 6120 }, { label: "Agents", value: 3880 }]), "Chat 6,120 · Agents 3,880");
    assert.equal(logic.dailyNote([300, 400, 500], 333), "pace 333 a day · 2 of 3 days over");
    assert.equal(logic.dailyNote([300, 400], undefined), "today 400");
    assert.equal(logic.dailyNote([], 333), undefined);
  });

  test("the next invoice line and breakdown: bars sized by value, tone kept, tax last with its own bar", () => {
    assert.equal(logic.nextInvoiceLine(upcoming), "On 1 Dec · INV-1886 · changes with usage until 30 Nov");
    const rows = logic.breakdownRows(upcoming);
    assert.deepEqual(rows.map((r) => r.id), ["plan", "overage", "note", "tax"]);
    assert.equal(rows[0].percent, 100);
    assert.ok(Math.abs(rows[1].percent - (49.6 / 702) * 100) < 1e-9);
    assert.deepEqual(rows.map((r) => r.tone), ["brand", "danger", "neutral", "neutral"]);
    assert.equal(rows[2].percent, undefined, "no value, no bar");
    assert.equal(rows[3].label, "VAT 20%");
    assert.ok(Math.abs(rows[3].percent - (150.32 / 702) * 100) < 1e-9, "taxValue draws the tax bar");
    assert.deepEqual(logic.breakdownRows({ ...upcoming, taxValue: undefined }).map((r) => r.percent).slice(3), [undefined], "no taxValue, no tax bar");
    const taxLargest = logic.breakdownRows({ ...upcoming, taxValue: 1404 });
    assert.equal(taxLargest[3].percent, 100);
    assert.equal(taxLargest[0].percent, 50, "bars scale against the largest of lines and tax");
  });

  test("upgrade label names the next plan", () => {
    assert.equal(logic.upgradeLabel("Team"), "Upgrade to Team");
    assert.equal(logic.upgradeLabel(undefined), "Upgrade plan");
  });
});

describe("UsageBilling rendered", () => {
  test("a labelled section with the parts", () => {
    const html = render({ onUpgrade() {}, onManagePayment() {}, onViewInvoices() {} });
    assert.match(html, /<section[^>]*aria-labelledby="[^"]+"/);
    assert.match(html, /<h2[^>]*>Usage &amp; billing<\/h2>/);
    for (const text of ["AI credits", "Pro plan", "Visa ending 4242", "Other limits", "Invoices", "Recent invoices, 4 of 5", "All 5 invoices", "Upgrade to Team", "Manage payment", "Download INV-0005"]) {
      assert.ok(html.includes(text), text);
    }
    assert.ok(!html.includes("INV-0001"), "only invoiceLimit rows");
  });

  test("bill first: the next invoice comes before the allowance, the plan strip last", () => {
    const html = render({ upcoming, onUpgrade() {} });
    const at = (text) => html.indexOf(text);
    assert.ok(at("Next invoice") > -1 && at("Next invoice") < at("AI credits"));
    assert.ok(at("AI credits") < at("Other limits"));
    assert.ok(at("Other limits") < at("Recent invoices"));
    assert.ok(at("Recent invoices") < at("Upgrade to Team"));
    for (const text of ["Estimate", "Estimated total", "$901.92", "On 1 Dec · INV-1886 · changes with usage until 30 Nov", "VAT 20%", "At this pace, about: 16,000 by 30 Nov"]) {
      assert.ok(html.includes(text), text);
    }
    assert.ok(!html.includes("$49.00 on 1 Dec"), "nextCharge is left to the next invoice");
  });

  test("without upcoming the allowance leads and nextCharge shows on the strip", () => {
    const html = render({});
    assert.ok(!html.includes("Next invoice"));
    assert.ok(html.includes("$49.00 on 1 Dec"));
  });

  test("the AI credits card has no Alert, no Upgrade and no View usage of its own", () => {
    const html = render({ allowance: { ...allowance, used: 11240, overage: { rateLabel: "$4.00 per 100", amount: "$49.60" } }, onUpgrade() {} });
    assert.ok(html.includes("1,240 over"));
    assert.ok(!/role="alert"/.test(html));
    assert.ok(!html.includes("View usage"));
    assert.ok(!html.includes("Upgrade plan"));
    assert.ok(render({ onViewUsage() {} }).includes("View usage"), "View usage only when asked for");
  });

  test("daily bars get the pace as an opt-in warning reference line", () => {
    const node = tree({ allowance: { ...allowance, daily: [300, 400], dailyCap: 333 } });
    const chart = findAll(node, BarChart)[0];
    assert.deepEqual(chart.props.referenceLine, { value: 333, label: "pace", overTone: "warning" });
    assert.equal(chart.props.description, "pace 333 a day · 1 of 2 days over");
    const plain = findAll(tree({ allowance: { ...allowance, daily: [300, 400] } }), BarChart)[0];
    assert.equal(plain.props.referenceLine, undefined);
  });

  test("Upgrade on the plan strip is the one solid primary", () => {
    const node = tree({ onUpgrade() {}, onManagePayment() {} });
    const primaries = findAll(node, Button).filter((b) => b.props.appearance === "solid" && b.props.mode === "primary");
    assert.equal(primaries.length, 1);
    assert.equal(primaries[0].props.children, "Upgrade to Team");
  });

  test("below warnAt Upgrade is outline, so there is no solid primary", () => {
    const node = tree({ allowance: { ...allowance, used: 5000 }, onUpgrade() {} });
    const upgrade = findAll(node, Button).find((b) => b.props.children === "Upgrade to Team");
    assert.equal(upgrade.props.appearance, "outline");
    assert.equal(logic.upgradeIsPrimary(8000, 10000, 0.8), true);
    assert.equal(logic.upgradeIsPrimary(7999, 10000, 0.8), false);
  });

  test("invoices are a stacking Table; issued and the open alias both read Issued", () => {
    const table = findAll(tree({}), Table)[0];
    assert.equal(table.props.stack, true);
    assert.equal(table.props.rowActionsAs, "icons");
    assert.deepEqual(table.props.columns.map((c) => c.header), ["Invoice", "Date", "Amount", "Status"]);
    const html = render({ invoices: [{ ...invoices[0], status: "issued" }, invoices[0]] });
    assert.equal(html.match(/>Issued</g)?.length, 2);
  });

  test("allowance.title is used when given and defaults to AI credits", () => {
    assert.ok(render({ allowance: { ...allowance, title: "Agent minutes" } }).includes("Agent minutes"));
    const untitled = { ...allowance };
    delete untitled.title;
    const html = render({ allowance: untitled });
    assert.match(html, />AI credits</);
  });

  test("invoice Date and Status are compact columns so the table fits a half-width card", () => {
    const table = findAll(tree({}), Table)[0];
    assert.deepEqual(table.props.columns.filter((c) => c.compact).map((c) => c.key), ["date", "status"]);
  });

  test("the Estimate and allowance badges sit on their card's title line", () => {
    const cards = findAll(tree({ upcoming }), Card).filter((card) => card.props.badge);
    assert.deepEqual(cards.map((card) => card.props.title), ["Next invoice", "AI credits"]);
    assert.ok(cards.every((card) => card.props.badgeInline === true));
  });

  test("plan.fit is a line with words", () => {
    assert.ok(render({ plan: { ...plan, fit: "Team covers this month" } }).includes("Team covers this month"));
  });

  test("without onUpgrade there is no Upgrade", () => {
    assert.ok(!render().includes("Upgrade to Team"));
  });
});

describe("UsageBilling callbacks", () => {
  test("upgrade, manage payment, all invoices and download reach the props", () => {
    const calls = [];
    const node = tree({
      onUpgrade: () => calls.push(["upgrade"]),
      onManagePayment: () => calls.push(["payment"]),
      onViewInvoices: () => calls.push(["all"]),
      onDownloadInvoice: (id) => calls.push(["download", id]),
    });
    for (const button of findAll(node, Button)) button.props.onClick();
    findAll(node, Card).find((card) => card.props.title === "Invoices").props.headerAction.onClick();
    const table = findAll(node, Table)[0];
    table.props.rowActions(table.props.rows[1], 1)[0].onClick();
    assert.deepEqual(calls, [["payment"], ["upgrade"], ["all"], ["download", "i4"]]);
  });
});

describe("UsageBilling in the catalog (MCP)", () => {
  test("list_components returns it as a Billing block", async () => {
    const { getComponent, listComponents } = await import("../bin/catalog.mjs");
    const row = listComponents().components.find((item) => item.id === "usagebilling");
    assert.equal(row?.name, "UsageBilling");
    assert.equal(row.kind, "block");
    assert.equal(row.block.category, "Billing");
    assert.equal(getComponent("UsageBilling").component.import, 'import { UsageBilling } from "agentic-ds-kit";');
  });
});
