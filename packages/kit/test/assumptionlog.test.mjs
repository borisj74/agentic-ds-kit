/**
 * AssumptionLog: guesses the agent made without asking. Logic, SSR render through the CSS stub,
 * filter, corrected rows, compact, and the callbacks. Runs against the built kit (dist): build
 * first (npm run build -w agentic-ds-kit).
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

const items = [
  { id: "vat", text: "Prices exclude VAT", confidence: 0.64, source: "earlier chat", steps: ["Convert", "Write"], status: "open" },
  { id: "cur", text: "Prices are in EUR", confidence: 0.42, source: "default", steps: ["Read", "Convert", "Write"], status: "open" },
  { id: "round", text: "Round to .99", confidence: 0.81, status: "confirmed" },
  { id: "tax", text: "No tax on samples", confidence: 0.5, steps: ["Write"], status: "corrected", correction: "Samples are taxed" },
];

let logic;
let React;
let renderToStaticMarkup;
let AssumptionLog;
let Button;
let SegmentedControl;

before(async () => {
  logic = await import("../dist/ui/AssumptionLog/assumptionLog.logic.js");
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ AssumptionLog } = await import("../dist/ui/AssumptionLog/AssumptionLog.js"));
  ({ Button } = await import("../dist/ui/Button/Button.js"));
  ({ SegmentedControl } = await import("../dist/ui/SegmentedControl/SegmentedControl.js"));
});

function render(props) {
  return renderToStaticMarkup(React.createElement(AssumptionLog, { items, ...props }));
}

function tree(props) {
  let out;
  renderToStaticMarkup(
    React.createElement(function Probe() {
      out = AssumptionLog({ items, ...props });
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

describe("AssumptionLog logic", () => {
  test("confidence words and open count", () => {
    assert.equal(logic.confidenceLevel(0.42), "low");
    assert.equal(logic.confidenceLevel(0.5), "medium");
    assert.equal(logic.confidenceLevel(0.8), "high");
    assert.equal(logic.openCount(items), 2);
  });

  test("open rows weakest first, then the rest in order; weakest open", () => {
    assert.deepEqual(logic.sortAssumptions(items).map((a) => a.id), ["cur", "vat", "round", "tax"]);
    assert.equal(logic.weakestOpen(items).id, "cur");
    assert.deepEqual(logic.filterAssumptions(items, "corrected").map((a) => a.id), ["tax"]);
  });

  test("steps: strings and { label, done } mix; redo counts done steps, or all when none is marked", () => {
    const mixed = [{ label: "Read", done: true }, "Convert", { label: "Write" }];
    assert.deepEqual(logic.normalizeSteps(mixed), [
      { label: "Read", done: true },
      { label: "Convert", done: false },
      { label: "Write", done: false },
    ]);
    assert.equal(logic.redoCount(mixed), 1);
    assert.equal(logic.redoCount(["Read", "Convert", "Write"]), 3);
    assert.equal(logic.redoCount([{ label: "Read" }, { label: "Write" }]), 2);
    assert.equal(logic.redoCount([{ label: "Read", done: false }]), 0);
    assert.equal(logic.redoCount(undefined), 0);
  });

  test("focus: the asked-for open row, else the weakest open one", () => {
    assert.equal(logic.focusAssumption(items, null).id, "cur");
    assert.equal(logic.focusAssumption(items, "vat").id, "vat");
    assert.equal(logic.focusAssumption(items, "round").id, "cur", "a confirmed row falls back");
    assert.equal(logic.focusAssumption(items, "gone").id, "cur");
    assert.equal(logic.focusAssumption([items[2]], null), undefined);
  });
});

describe("AssumptionLog render", () => {
  test("a Card named by its title, filter beside it, weakest guess in focus, the rest queued", () => {
    const html = render({ onConfirm() {}, onCorrect() {} });
    assert.match(html, /<article[^>]*aria-label="Assumptions"[^>]*>.*<h2[^>]*>Assumptions<\/h2>/s);
    for (const text of ["Open 2", "Show assumptions", "Low", "Medium", "default", "Then check · 1", "Confirm", "Correct"]) {
      assert.ok(html.includes(text), text);
    }
    assert.ok(!html.includes("2 open"), "no separate count Badge");
    assert.match(html, /aria-label="Confidence 42%, Low"/);
    assert.ok(html.indexOf("Prices are in EUR") < html.indexOf("Prices exclude VAT"), "weakest first");
    assert.ok(!html.includes("earlier chat"), "queue rows have no source");
    assert.match(html, /<button[^>]*>.*Prices exclude VAT.*Medium 64%/s);
    assert.ok(!html.includes("Round to .99"), "open filter by default");
    assert.ok(html.indexOf(">Correct<") > 0 && html.indexOf(">Correct<") < html.indexOf(">Confirm<"), "Correct, then Confirm");
  });

  test("steps listed in place, no Popover: checks for done steps, numbers for the rest", () => {
    const html = render({
      items: [{ id: "a", text: "Prices are in EUR", confidence: 0.42, steps: [{ label: "Read", done: true }, { label: "Convert", done: true }, "Write"], status: "open" }],
      onConfirm() {},
    });
    assert.ok(html.includes("If this is wrong, the agent redoes 2 steps"));
    assert.match(html, /<ol[^>]*aria-labelledby="[^"]+"/);
    assert.equal((html.match(/Done: /g) ?? []).length, 2);
    assert.match(html, /To run: <\/span>Write/);
    assert.match(html, /aria-hidden="true">3<\/span>/);
    assert.ok(!html.includes("aria-haspopup"), "no Popover trigger");
    assert.ok(!html.includes("Then check"), "no queue with one open guess");
  });

  test("all shows the focus, then corrected rows struck through with the redo count", () => {
    const html = render({ filter: "all" });
    assert.ok(html.includes("Prices are in EUR") && html.includes("Then check"));
    assert.match(html, /<del[^>]*>.*No tax on samples<\/del>/s);
    assert.match(html, /<ins[^>]*>.*Samples are taxed<\/ins>/s);
    assert.ok(html.includes("agent will redo 1 step"));
    assert.ok(html.includes("Confirmed"));
  });

  test("confirmed and corrected views are quiet: no actions, no focus", () => {
    const html = render({ filter: "confirmed", onConfirm() {}, onCorrect() {} });
    assert.ok(html.includes("Round to .99"));
    assert.ok(!html.includes(">Confirm<") && !html.includes("Then check") && !html.includes("Prices are in EUR"));
    assert.ok(render({ filter: "corrected" }).includes("Samples are taxed"));
  });

  test("limit caps the queue with Show n more", () => {
    const many = [0.3, 0.4, 0.5, 0.6, 0.7].map((confidence, i) => ({ id: `g${i}`, text: `Guess ${i}`, confidence, status: "open" }));
    const html = render({ items: many, limit: 2 });
    assert.ok(html.includes("Then check · 4") && html.includes("Show 2 more"));
    assert.ok(html.includes("Guess 2") && !html.includes("Guess 3"));
  });

  test("empty filter shows Empty; compact is one line with the weakest", () => {
    assert.ok(render({ filter: "open", items: [items[2]] }).includes("Nothing left to check"));
    const html = render({ compact: true });
    assert.match(html, /<section[^>]*aria-label="Assumptions"/);
    assert.ok(html.includes("2 open") && html.includes("Weakest:") && html.includes("Prices are in EUR"));
    assert.ok(!html.includes("<article"));
  });
});

describe("AssumptionLog callbacks", () => {
  test("confirm and filter changes reach the props", () => {
    const calls = [];
    const node = tree({ onConfirm: (id) => calls.push(["confirm", id]), onCorrect() {}, onFilterChange: (f) => calls.push(["filter", f]) });
    findAll(node, Button).find((b) => b.props.children === "Confirm").props.onClick();
    findAll(node, SegmentedControl)[0].props.onChange("all");
    assert.deepEqual(calls, [["confirm", "cur"], ["filter", "all"]]);
  });
});

describe("AssumptionLog in the catalog (MCP)", () => {
  test("list_components returns it as an organism", async () => {
    const { listComponents } = await import("../bin/catalog.mjs");
    const row = listComponents().components.find((item) => item.id === "assumptionlog");
    assert.equal(row?.name, "AssumptionLog");
    assert.equal(row.level, "organism");
  });
});
