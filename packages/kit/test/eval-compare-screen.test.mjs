/**
 * EvalCompareScreen: the landmarks and h1, the sample run's numbers (50 cases, 42 vs 46 right, 6
 * disagree, 1 regression), the comparison strip in words, one solid primary per state, the decision
 * (ApprovalCard, or a warning Alert while a regression waits), the live Badge, running, loading,
 * empty and error, and the live story. Runs against the built kit (dist): build first
 * (npm run build -w agentic-ds-kit). CSS imports are stubbed so the pieces render on the server.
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
let EvalCompareScreen;
let SAMPLE;
let STORY;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ EvalCompareScreen } = await import("../dist/ui/EvalCompareScreen/EvalCompareScreen.js"));
  SAMPLE = await import("../dist/ui/EvalCompareScreen/evalCompare.sample.js");
  ({ EVAL_COMPARE_STORY: STORY } = await import("../dist/ui/EvalCompareScreen/evalCompare.story.js"));
});

const render = (props = {}) => renderToStaticMarkup(React.createElement(EvalCompareScreen, props));
const solidPrimaries = (out) => [...out.matchAll(/<button[^>]*class="[^"]*solid[^"]*primary[^"]*"[^>]*>/gi)].length;
const text = (out) => out.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("EvalCompareScreen", () => {
  test("sample: 50 cases, A 42 right, B 46, 6 disagree, 1 regression", () => {
    const { cases } = SAMPLE.SAMPLE_EVAL_RUN;
    assert.equal(cases.length, 50);
    assert.equal(cases.filter((c) => c.baseline.result === "pass").length, 42);
    assert.equal(cases.filter((c) => c.candidate.result === "pass").length, 46);
    assert.equal(cases.filter((c) => c.baseline.result !== c.candidate.result).length, 6);
    assert.deepEqual(
      cases.filter((c) => c.baseline.result === "pass" && c.candidate.result !== "pass").map((c) => c.id),
      ["INV-1042"],
    );
    assert.equal(new Set(cases.map((c) => c.id)).size, 50, "unique ids");
    for (const c of cases) assert.match(c.graderNote, /^Expected: /, `${c.id}: expected answer in the grader note`);
  });

  test("own main named by the run, h1, the app nav with Agents, the breadcrumb", () => {
    const out = render();
    assert.match(out, /<main[^>]*aria-label="Collections agent: prompt B vs A"/);
    assert.match(out, /<h1[^>]*>Collections agent: prompt B vs A<\/h1>/);
    assert.match(out, /aria-label="App"/);
    assert.ok(out.includes("Agents"));
    assert.ok(text(out).includes("50 sample invoices · A live now, B new · 6 cases disagree"));
  });

  test("comparison strip: B's value, A in the hint, Better or Worse in words", () => {
    const out = text(render());
    assert.ok(out.includes("92%"));
    assert.ok(out.includes("vs A 84%"));
    assert.ok(out.includes("$0.031"));
    assert.ok(out.includes("vs A $0.028"));
    assert.ok(out.includes("2.4 s"));
    assert.ok(out.includes("vs A 2.9 s"));
    assert.match(out, /Better/);
    assert.match(out, /Worse/);
  });

  test("results: the ApprovalCard is the decision and the one solid primary", () => {
    const out = render();
    assert.equal(solidPrimaries(out), 1);
    assert.match(out, /<aside[^>]*aria-label="Decision"/);
    assert.ok(out.includes("Promote B to live?"));
    assert.ok(out.includes("Promote B"));
    assert.ok(out.includes("Keep A"));
    assert.ok(text(out).includes("+8 pts correct (84% to 92%), 0.5 s faster"));
    assert.ok(text(out).includes("+$0.003 per run (+11%)"));
    assert.ok(text(out).includes("INV-1042 flagged for follow-up"));
    assert.ok(out.includes("agents/collections.yaml"));
    assert.ok(text(out).includes("A live"), "which version is live");
  });

  test("regression: a warning Alert takes the decision's place and the table opens on Regressions", () => {
    const out = render({ simulate: "regression" });
    assert.equal(solidPrimaries(out), 0, "no Promote while a regression waits");
    assert.ok(out.includes("Review 1 regression before you promote"));
    assert.ok(text(out).includes("INV-1042 passed with A and fails with B"));
    assert.doesNotMatch(out, /Promote B to live\?/);
    assert.match(out, /Cases, regressions first/);
  });

  test("running: progress, no decision, main busy", () => {
    const out = render({ simulate: "running" });
    assert.ok(text(out).includes("Running 25 of 50 cases"));
    assert.match(out, /<main[^>]*aria-busy="true"/);
    assert.doesNotMatch(out, /aria-label="Decision"/);
    assert.equal(solidPrimaries(out), 0);
  });

  test("promoted: B live in the header and the decision resolved", () => {
    const out = render({ simulate: "promoted" });
    assert.ok(text(out).includes("B live"));
    assert.ok(text(out).includes("B live, A before"));
    assert.equal(solidPrimaries(out), 0, "the card resolved");
  });

  test("empty: first-use Empty with Run eval as the one solid primary", () => {
    const out = render({ empty: true });
    assert.ok(out.includes("No eval runs yet"));
    assert.ok(out.includes("Run eval"));
    assert.equal(solidPrimaries(out), 1);
  });

  test("loading and error", () => {
    const loading = render({ loading: true });
    assert.match(loading, /<main[^>]*aria-busy="true"/);
    assert.ok(loading.includes("Loading eval"));
    const error = render({ error: { message: "Couldn't load this eval run.", reference: "EVAL-1" }, onRetry: () => {} });
    assert.ok(error.includes("Couldn"));
    assert.ok(error.includes("EVAL-1"));
    assert.ok(error.includes("Try again"), "LoadError with Try again");
    assert.doesNotMatch(error, /aria-label="Decision"/);
  });

  test("live story: five beats on the IncidentTimeline timings, the first beat renders running", () => {
    assert.deepEqual(STORY.beats.map((b) => b.id), ["running-start", "running-half", "regression-found", "regression-reviewed", "promoted"]);
    assert.deepEqual(STORY.beats.map((b) => b.after), [0, 2000, 2000, 2000, 3500]);
    const out = render({ simulate: "live" });
    assert.ok(text(out).includes("Running 4 of 50 cases"));
    assert.doesNotMatch(out, /Promote B to live\?/);
  });
});
