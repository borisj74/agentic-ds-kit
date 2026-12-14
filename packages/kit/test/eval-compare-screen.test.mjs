/**
 * EvalCompareScreen: the landmarks and h1, the sample run's numbers (50 cases, 42 vs 46 right, 6
 * disagree, 1 regression), the comparison strip in words, one solid primary per state, the decision
 * (ApprovalCard, or a warning Alert while a regression waits), the live Badge, running, loading,
 * empty and error. Runs against the built kit (dist): build first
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

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ EvalCompareScreen } = await import("../dist/ui/EvalCompareScreen/EvalCompareScreen.js"));
  SAMPLE = await import("../dist/ui/EvalCompareScreen/evalCompare.sample.js");
});

/** The sample run at one stage, as the docs demo passes it: the regression waiting, the run halfway, B promoted. */
function stage(name) {
  const run = SAMPLE.SAMPLE_EVAL_RUN;
  const unreviewed = run.cases.map((c) => {
    const copy = { ...c };
    delete copy.flagged;
    return copy;
  });
  if (name === "regression") return { run: { ...run, cases: unreviewed } };
  if (name === "running") return { run: { ...run, cases: unreviewed, status: "running", progress: 0.5 } };
  return { run: { ...run, live: "candidate" } };
}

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

  test("comparison strip while running: B's value, A in the hint, Better or Worse in words", () => {
    const out = text(render(stage("running")));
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

  test("done: the card carries gain and cost, so the block hides its strip, reviewed bar and footer", () => {
    const out = text(render());
    assert.doesNotMatch(out, /vs A 84%/, "no strip");
    assert.doesNotMatch(out, /regression reviewed/, "no reviewed bar");
    assert.doesNotMatch(out, /B is ready to replace A/, "no footer line");
    assert.ok(out.includes("+8 pts correct"), "the card says the gain");
  });

  test("verdict first: the decision leads the page, before the EvalSuite block", () => {
    const out = render();
    const decision = out.search(/<aside[^>]*aria-label="Decision"/);
    const block = out.indexOf("A vs B on 50 sample invoices</h2>");
    assert.ok(decision > 0 && block > 0, "both render");
    assert.ok(decision < block, "the decision comes before the block");
    const alert = render(stage("regression"));
    assert.ok(alert.indexOf("Review 1 regression before you promote") < alert.indexOf("A vs B on 50 sample invoices</h2>"), "the Alert leads too");
  });

  test("results open on Changed: the six cases by reason, regressions first, then one quiet line", () => {
    const out = render();
    assert.match(out, /Changed cases by reason/);
    const t = text(out);
    for (const s of ["Changed 6", "Regressions 1", "Improvements 5", "All 50", "Offers a third payment plan", "Pauses dunning on a dispute or a payment", "Hands large balances to the account manager", "Offers a plan on a first late invoice", "44 cases gave the same result with A and B", "Show all 50"]) {
      assert.ok(t.includes(s), s);
    }
    assert.ok(t.indexOf("Got worse") < t.indexOf("Got better"));
  });

  test("ApprovalCard eyebrow: Needs you, the agent and finishedAt as given", () => {
    assert.ok(text(render()).includes("Needs you Collections agent · eval finished 10:41"));
    const run = { ...SAMPLE.SAMPLE_EVAL_RUN };
    delete run.finishedAt;
    const out = text(render({ run }));
    assert.ok(out.includes("Needs you Collections agent"));
    assert.doesNotMatch(out, /eval finished/);
  });

  test("Re-run is page-level under the block, outline, disabled while running", () => {
    const out = render({ onRerun: () => {} });
    const block = out.indexOf("A vs B on 50 sample invoices</h2>");
    const rerun = out.indexOf(">Re-run<");
    assert.ok(rerun > block, "Re-run after the block opens");
    assert.equal((out.match(/>Re-run</g) ?? []).length, 1, "one Re-run, not in the block footer too");
    const running = render({ ...stage("running"), onRerun: () => {} });
    assert.match(running, /<button[^>]*disabled=""[^>]*>(?:(?!<\/button>).)*Re-run/s);
    assert.doesNotMatch(render(), />Re-run</, "no Re-run without onRerun");
  });

  test("sample: changed cases carry a reason, regressions and improvements alike", () => {
    const changed = SAMPLE.SAMPLE_EVAL_RUN.cases.filter((c) => c.baseline.result !== c.candidate.result);
    const labels = Object.fromEntries(changed.map((c) => [c.id, c.reason?.label]));
    assert.deepEqual(labels, {
      "INV-1042": "Offers a third payment plan",
      "INV-1187": "Pauses dunning on a dispute or a payment",
      "INV-1203": "Hands large balances to the account manager",
      "INV-1219": "Offers a plan on a first late invoice",
      "INV-1236": "Pauses dunning on a dispute or a payment",
      "INV-1251": "Hands large balances to the account manager",
    });
  });

  test("regression: a warning Alert takes the decision's place and the table opens on Regressions", () => {
    const out = render(stage("regression"));
    assert.equal(solidPrimaries(out), 0, "no Promote while a regression waits");
    assert.ok(out.includes("Review 1 regression before you promote"));
    assert.ok(text(out).includes("INV-1042 passed with A and fails with B"));
    assert.doesNotMatch(out, /Promote B to live\?/);
    assert.match(out, /Regressions by reason/);
  });

  test("running: progress, no decision, main busy", () => {
    const out = render(stage("running"));
    assert.ok(text(out).includes("Running 25 of 50 cases"));
    assert.match(out, /<main[^>]*aria-busy="true"/);
    assert.doesNotMatch(out, /aria-label="Decision"/);
    assert.equal(solidPrimaries(out), 0);
  });

  test("promoted: B live in the header and the decision resolved", () => {
    const out = render(stage("promoted"));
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
});
