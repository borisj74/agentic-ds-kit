/**
 * GuardrailLog: rules that stepped in on agents by themselves. Logic, SSR render through the CSS
 * stub, filters, compact, the item that opens in place and the override callbacks. Runs against the built kit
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

const refunds = { name: "No refunds over €500", text: "Refunds above €500 need a finance lead.", owner: "Finance ops" };
const tone = { name: "Plain replies", text: "No promised dates.", owner: "Support leads" };
const events = [
  { id: "e1", verdict: "blocked", rule: refunds, agent: { name: "Billing agent" }, attempted: "refund(740)", at: "14:02", runHref: "#r1" },
  { id: "e2", verdict: "rewritten", rule: tone, agent: { name: "Email agent" }, attempted: "Fixed by Friday", sentInstead: "We'll email you", at: "13:47" },
  { id: "e3", verdict: "flagged", rule: tone, agent: { name: "Email agent" }, attempted: "send()", at: "11:20" },
];

let logic;
let React;
let renderToStaticMarkup;
let GuardrailLog;
let FilterBar;
let AlertDialog;
let Button;

before(async () => {
  logic = await import("../dist/ui/GuardrailLog/guardrailLog.logic.js");
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ GuardrailLog } = await import("../dist/ui/GuardrailLog/GuardrailLog.js"));
  ({ FilterBar } = await import("../dist/ui/FilterBar/FilterBar.js"));
  ({ AlertDialog } = await import("../dist/ui/AlertDialog/AlertDialog.js"));
  ({ Button } = await import("../dist/ui/Button/Button.js"));
});

function render(props) {
  return renderToStaticMarkup(React.createElement(GuardrailLog, { events, ...props }));
}

function tree(props) {
  let out;
  renderToStaticMarkup(
    React.createElement(function Probe() {
      out = GuardrailLog({ events, ...props });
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

describe("GuardrailLog logic", () => {
  test("summary counts verdicts and names the window", () => {
    assert.equal(logic.summaryLine(events), "1 blocked · 1 rewritten · 1 flagged");
    assert.equal(logic.summaryLine([]), "No rule fired");
  });

  test("filters by verdict, rule and agent; distinct names", () => {
    assert.deepEqual(logic.filterEvents(events, { agent: "Email agent" }).map((e) => e.id), ["e2", "e3"]);
    assert.deepEqual(logic.filterEvents(events, { verdict: "blocked" }).map((e) => e.id), ["e1"]);
    assert.deepEqual(logic.ruleNames(events), ["No refunds over €500", "Plain replies"]);
  });
});

describe("GuardrailLog render", () => {
  test("a labelled section with summary, filters and rows in words", () => {
    const html = render({ filters: { time: "This week" } });
    assert.match(html, /<section[^>]*aria-labelledby="[^"]+"[^>]*>.*<h2[^>]*>Guardrails<\/h2>/s);
    assert.ok(html.includes("1 blocked · 1 rewritten · 1 flagged"));
    assert.ok(!html.includes("flagged this week"), "the Time chip names the window, not the summary");
    for (const text of ["Blocked", "Rewritten", "Flagged", "No refunds over €500", "Billing agent", "14:02"]) {
      assert.ok(html.includes(text), text);
    }
    assert.match(html, /aria-label="Filter rule events"/);
    // The four filter chips open popovers; the rows open in place, not a Drawer.
    assert.equal((html.match(/aria-haspopup="dialog"/g) ?? []).length, 4, "no Drawer: rows open in place");
    assert.equal((html.match(/aria-controls="[^"]*-panel-[0-9]+"/g) ?? []).length, 3, "every row controls its own item");
    assert.equal((html.match(/aria-expanded="true"/g) ?? []).length, 0, "nothing open on first load");
  });

  test("summary leads the row; rule and agent drop to the caption", () => {
    const html = render({ events: [{ ...events[0], summary: "€740 refund on order 48213, over the €500 cap" }] });
    assert.ok(html.includes("€740 refund on order 48213, over the €500 cap"));
    assert.ok(html.includes("No refunds over €500 · Billing agent"));
  });

  test("filtered to nothing shows Empty; compact is one line", () => {
    assert.ok(render({ filters: { agent: "Nobody" } }).includes("No rule has fired in this window"));
    const html = render({ compact: true, filters: { time: "This week" } });
    assert.match(html, /<section[^>]*aria-label="Guardrails"/);
    assert.ok(html.includes("No refunds over €500 · Billing agent · 14:02"));
    assert.ok(!html.includes("Filter rule events"));
  });

  test("the open item shows the attempt, rule, owner and actions in place", () => {
    const html = render({ selectedId: "e1", onRequestOverride() {} });
    assert.equal((html.match(/aria-expanded="true"/g) ?? []).length, 1, "one item open");
    assert.match(html, /role="region"/);
    for (const text of ["refund(740)", "Refunds above €500 need a finance lead.", "Owner: Finance ops", "Open the run", "Request override"]) {
      assert.ok(html.includes(text), text);
    }
    assert.ok(!html.includes("Why should this run anyway?"), "the form waits for Request override");
  });

  test("a rewritten hit shows a − / + diff of what was tried and what ran", () => {
    const html = render({ selectedId: "e2", onRequestOverride() {} });
    assert.ok(html.includes("What the agent tried and what ran instead"));
    assert.ok(html.includes("Fixed by Friday"));
    assert.ok(html.includes("We&#x27;ll email you"));
    assert.ok(html.includes("Ran instead: "));
  });

  test("override error keeps the form open with the danger Alert; sent shows the success Alert", () => {
    const err = render({ selectedId: "e1", onRequestOverride() {}, overrideStatus: "error" });
    assert.ok(err.includes("Why should this run anyway?"));
    assert.ok(err.includes("Couldn&#x27;t send the request"));
    assert.ok(err.includes("Submit request"));
    const sent = render({ selectedId: "e1", onRequestOverride() {}, overrideStatus: "sent" });
    assert.ok(sent.includes("Request sent to Finance ops"));
    assert.ok(!sent.includes("Request override</"), "the actions give way to the Alert");
  });

  test("without onRequestOverride there is no request", () => {
    const html = render({ selectedId: "e1" });
    assert.ok(!html.includes("Request override"));
    assert.ok(html.includes("Open the run"));
  });
});

describe("GuardrailLog callbacks", () => {
  test("clear filters and toggle the open item reach the props", () => {
    const calls = [];
    const node = tree({ filters: { verdict: "blocked" }, selectedId: "e1", onFiltersChange: (f) => calls.push(["filters", f]), onSelect: (id) => calls.push(["select", id]) });
    findAll(node, FilterBar)[0].props.onClear();
    const rows = findAll(node, "button");
    rows[0].props.onClick();
    assert.deepEqual(calls, [["filters", {}], ["select", null]]);
  });

  test("a closed row opens its item", () => {
    const calls = [];
    const node = tree({ onSelect: (id) => calls.push(id) });
    findAll(node, "button")[1].props.onClick();
    assert.deepEqual(calls, ["e2"]);
  });

  test("the error form holds the view's one solid primary, and confirms in an AlertDialog", () => {
    const node = tree({ selectedId: "e1", onRequestOverride() {}, overrideStatus: "error" });
    const primaries = findAll(node, Button).filter((b) => b.props.appearance === "solid" && b.props.mode === "primary");
    assert.equal(primaries.length, 1);
    assert.equal(primaries[0].props.size, "sm");
    assert.equal(findAll(node, AlertDialog).length, 1);
  });
});

describe("GuardrailLog in the catalog (MCP)", () => {
  test("list_components returns it as an organism", async () => {
    const { listComponents } = await import("../bin/catalog.mjs");
    const row = listComponents().components.find((item) => item.id === "guardraillog");
    assert.equal(row?.name, "GuardrailLog");
    assert.equal(row.level, "organism");
  });
});
