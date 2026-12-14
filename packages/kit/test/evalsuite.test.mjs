/**
 * EvalSuite: a candidate agent version against the baseline on fixed cases. Logic (regressions,
 * sorting, reason groups, changed phrase), SSR render through the CSS stub, the Promote
 * gate, running and error states, reason groups with their decisions, the in-place case and the catalog. Runs against the built kit (dist): build first.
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

const pass = (output = "ok") => ({ result: "pass", output, score: 0.9, cost: 0.01 });
const fail = (output = "bad") => ({ result: "fail", output, score: 0.4, cost: 0.012 });
const cases = [
  { id: "a", name: "Same", tags: ["billing"], dataset: "refunds", input: "in", baseline: pass(), candidate: pass() },
  { id: "b", name: "Better", tags: ["orders"], dataset: "shipping", input: "in", baseline: fail(), candidate: pass() },
  { id: "c", name: "Broke", tags: ["billing"], dataset: "refunds", input: "in", baseline: pass("Hi\nfixed soon\nBye"), candidate: fail("Hi\nfixed by Friday\nBye"), graderNote: "Promises a date.", reason: { label: "Promises a date", summary: "v13 names a day." } },
  { id: "d", name: "Errored", input: "in", baseline: pass(), candidate: { result: "error", output: "ToolError" } },
];
const baseline = { label: "v12", metrics: { passRate: 0.75, avgCost: 0.0105, p50LatencyMs: 2100 } };
const candidate = { label: "v13", metrics: { passRate: 0.5, avgCost: 0.011, p50LatencyMs: 1700 } };

let logic;
let React;
let renderToStaticMarkup;
let EvalSuite;
let Button;

before(async () => {
  logic = await import("../dist/ui/EvalSuite/evalSuite.logic.js");
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ EvalSuite } = await import("../dist/ui/EvalSuite/EvalSuite.js"));
  ({ Button } = await import("../dist/ui/Button/Button.js"));
});

const base = { baseline, candidate, cases };

function render(props) {
  return renderToStaticMarkup(React.createElement(EvalSuite, { ...base, ...props }));
}

function tree(props) {
  let out;
  renderToStaticMarkup(
    React.createElement(function Probe() {
      out = EvalSuite({ ...base, ...props });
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
  // Slot props hold elements too (the footer's start and end).
  findAll(node.props?.start, type, hits);
  findAll(node.props?.end, type, hits);
  return hits;
}

const solidPrimaries = (html) => (html.match(/_solid_\w+ _primary_/g) ?? []).length;

describe("EvalSuite logic", () => {
  test("regressions, improvements and review state", () => {
    assert.deepEqual(logic.regressions(cases).map((c) => c.id), ["c", "d"]);
    assert.equal(logic.isImprovement(cases[1]), true);
    assert.deepEqual(logic.unreviewedRegressions([{ ...cases[2], accepted: true }, cases[3]]).map((c) => c.id), ["d"]);
  });

  test("regressions first, then errors, improvements, rest; views and filters", () => {
    assert.deepEqual(logic.sortCases(cases).map((c) => c.id), ["c", "d", "b", "a"]);
    assert.deepEqual(logic.viewCases(cases, "improvements").map((c) => c.id), ["b"]);
    assert.deepEqual(logic.viewCases(cases, "all", { tag: "billing" }).map((c) => c.id), ["c", "a"]);
  });

  test("formatting and review state", () => {
    assert.equal(logic.signed(-0.5, 1), "−0.5");
    assert.equal(logic.percent(0.875), "87.5%");
    assert.equal(logic.signedMoney(0.004), "+$0.004");
    assert.equal(logic.signedMoney(-0.002), "−$0.002");
    assert.equal(logic.ms(1800), "1.8 s");
    assert.equal(logic.reviewState(cases[2]), "review");
    assert.equal(logic.reviewState({ ...cases[2], flagged: true }), "flagged");
    assert.equal(logic.reviewState(cases[0]), null);
  });

  test("regressions group by reason in first-seen order; no reason goes last as Other regressions", () => {
    const more = [...cases, { ...cases[2], id: "e", name: "Broke again", accepted: true }];
    const groups = logic.groupByReason(more);
    assert.deepEqual(groups.map((g) => g.label), ["Promises a date", "Other regressions"]);
    assert.deepEqual(groups[0].cases.map((c) => c.id), ["c", "e"]);
    assert.deepEqual(groups[0].unreviewed.map((c) => c.id), ["c"]);
    assert.equal(groups[0].summary, "v13 names a day.");
    assert.equal(logic.scoreChange(cases[3]), "No score");
    assert.equal(logic.costChange(cases[3]), "—");
  });

  test("changed view: regressions then improvements, by reason; no reason goes last per kind", () => {
    const better = { ...cases[1], id: "g", name: "Better too", reason: { label: "Reads the dispute", summary: "v13 pauses." } };
    const all = [...cases, better];
    assert.deepEqual(logic.viewCases(all, "changed").map((c) => c.id), ["c", "d", "b", "g"]);
    const groups = logic.groupChanges(all);
    assert.deepEqual(groups.map((g) => [g.label, g.change]), [
      ["Promises a date", "worse"],
      ["Other regressions", "worse"],
      ["Reads the dispute", "better"],
      ["Other improvements", "better"],
    ]);
    assert.deepEqual(groups[2].unreviewed, [], "improvements need no review");
  });

  test("changed phrase marks only the words that differ", () => {
    const { before, after } = logic.changedPhrase("It is on its way. Your bank will show it soon.", "It is on its way and will be back by Friday.");
    assert.deepEqual(before.filter((p) => p.changed).map((p) => p.text), ["Your bank will show it soon"]);
    assert.deepEqual(after.filter((p) => p.changed).map((p) => p.text), ["and will be back by Friday"]);
    assert.equal(before.map((p) => p.text).join(""), "It is on its way. Your bank will show it soon.");
  });
});

describe("EvalSuite render", () => {
  test("a labelled section with versions, metrics, view, filters and the cases table", () => {
    const html = render({ onPromote() {}, onRerun() {} });
    assert.match(html, /<section[^>]*aria-labelledby="[^"]+"[^>]*>.*<h2[^>]*>Eval run<\/h2>/s);
    for (const text of ["v12 baseline · v13 candidate · 4 cases", "Pass rate", "50%", "Average cost per case", "p50 latency", "1.7 s", "Regressions 2", "Improvements 1", "All 4", "Worse · −25.0 pts", "Better · −19%", "vs v12 75%", "−0.50 of 1", "+$0.002", "To review", "Show cases", "Filter cases", "Promises a date", " · 1 case", "v13 names a day.", "Other regressions", "0 of 2", "regressions reviewed", "Regressions by reason"]) {
      assert.ok(html.includes(text), text);
    }
    assert.ok(!html.includes(">Same<"), "regressions view hides unchanged cases");
    assert.ok(!html.includes(">Tags<"), "tags are a filter, not a default column");
    assert.ok(render({ view: "all" }).includes("Score change"), "Improvements and All keep the cases table");
  });

  test("Promote is the one solid primary, disabled with a reason while regressions are unreviewed", () => {
    const html = render({ onPromote() {}, onRerun() {} });
    assert.equal(solidPrimaries(html), 1);
    assert.ok(html.includes("2 regressions left to review, in 2 reasons"));
    const promote = findAll(tree({ onPromote() {} }), Button).find((b) => b.props.children === "Promote v13");
    assert.equal(promote.props.disabled, true);
    assert.ok(promote.props["aria-describedby"]);
    const reviewed = cases.map((c) => (logic.isRegression(c) ? { ...c, flagged: true } : c));
    const ready = findAll(tree({ cases: reviewed, onPromote() {} }), Button).find((b) => b.props.children === "Promote v13");
    assert.equal(ready.props.disabled, false);
  });

  test("running shows progress and is busy; error shows the Alert", () => {
    const html = render({ status: "running", progress: 0.5 });
    assert.match(html, /aria-busy="true"/);
    assert.ok(html.includes("Running 2 of 4 cases"));
    assert.ok(render({ status: "error", errorMessage: "Provider timed out." }).includes("Provider timed out."));
  });

  test("case rows open in place: a button with aria-expanded and a labelled region, no Drawer", () => {
    const html = render({ onAcceptExpected() {}, onFlag() {} });
    assert.match(html, /<button[^>]*aria-expanded="false"[^>]*aria-controls="[^"]+"/);
    assert.match(html, /role="region"/);
    assert.ok(!html.includes('role="dialog"'), "no Drawer");
    assert.ok(!html.includes("Grader note"), "closed cases render no detail");
  });

  test("group decisions call the callbacks once per unreviewed case", () => {
    const flagged = [];
    const accepted = [];
    const twoBroke = [cases[2], { ...cases[2], id: "e", name: "Broke again" }, { ...cases[2], id: "f", name: "Done", flagged: true }];
    const html = render({ cases: twoBroke, onFlag: (id) => flagged.push(id), onAcceptExpected: (id) => accepted.push(id) });
    assert.ok(html.includes("Flag 2") && html.includes("Accept 2 as expected"));
    assert.ok(html.includes("1 of 3"));
    // Find the group buttons in the rendered tree and press them.
    const node = tree({ cases: twoBroke, onFlag: (id) => flagged.push(id), onAcceptExpected: (id) => accepted.push(id) });
    const groupList = findAll(node, "ul").find((u) => u.props["aria-label"] === "Regressions by reason");
    const item = [groupList.props.children].flat(2)[0];
    renderToStaticMarkup(item);
    const out = item.type(item.props);
    const buttons = findAll(out, Button);
    buttons.find((b) => b.props.children === "Flag 2").props.onClick();
    buttons.find((b) => b.props.children === "Accept 2 as expected").props.onClick();
    assert.deepEqual(flagged, ["c", "e"]);
    assert.deepEqual(accepted, ["c", "e"]);
  });

  test("changed view: counts in the tabs, Got worse / Got better, the quiet same row with Show all", () => {
    const html = render({ view: "changed" });
    for (const text of ["Changed 3", "Regressions 2", "Improvements 1", "All 4", "Changed cases by reason", "Got worse", "Got better", "1 case gave the same result with v12 and v13", "Show all 4"]) {
      assert.ok(html.includes(text), text);
    }
    assert.ok(html.indexOf("Got worse") < html.indexOf("Got better"), "regressions first");
    assert.ok(!render().includes("Got worse"), "Regressions view has no change line");
    assert.ok(render().includes("Regressions by reason"), "the default view is still Regressions");
    const views = [];
    const node = tree({ view: "changed", onViewChange: (v) => views.push(v) });
    const list = findAll(node, "ul").find((u) => u.props["aria-label"] === "Changed cases by reason");
    const showAll = findAll(list, Button).find((b) => b.props.children === "Show all 4");
    showAll.props.onClick();
    assert.deepEqual(views, ["all"]);
  });

  test("showSummary false hides the strip, the reviewed bar and the ready line; no buttons, no footer", () => {
    const reviewed = cases.map((c) => (c.id === "c" || c.id === "d" ? { ...c, flagged: true } : c));
    const on = render({ cases: reviewed });
    assert.ok(on.includes("Pass rate") && on.includes("2 of 2") && on.includes("v13 is ready to replace v12"), "default shows all three");
    const off = render({ cases: reviewed, showSummary: false });
    for (const s of ["Pass rate", "2 of 2", "regressions reviewed", "is ready to replace"]) assert.ok(!off.includes(s), s);
    assert.ok(!off.includes("<footer"), "no footer without buttons");
    const withRerun = render({ cases: reviewed, showSummary: false, onRerun() {} });
    assert.ok(withRerun.includes("Re-run") && !withRerun.includes("is ready to replace"));
    const blocked = render({ showSummary: false, onPromote() {} });
    assert.ok(blocked.includes("2 regressions left to review"), "a blocker still shows beside Promote");
  });

  test("still exactly one solid primary with groups and the table", () => {
    assert.equal(solidPrimaries(render({ onPromote() {}, onRerun() {}, onFlag() {}, onAcceptExpected() {} })), 1);
    assert.equal(solidPrimaries(render({ view: "all", onPromote() {}, onRerun() {} })), 1);
  });
});

describe("EvalSuite in the catalog (MCP)", () => {
  test("list_components returns it as an Agents block", async () => {
    const { listComponents } = await import("../bin/catalog.mjs");
    const row = listComponents().components.find((item) => item.id === "evalsuite");
    assert.equal(row?.name, "EvalSuite");
    assert.equal(row.kind, "block");
    assert.equal(row.block.category, "Agents");
  });
});
