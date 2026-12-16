/**
 * PlanReviewScreen and the AgentPlan / PlanReview props it brings: step risk and why, Move up /
 * Move down, the pinned decision row, the High risk and Edited alerts, and the screen's states.
 * Runs against the built kit (dist): build first (npm run build -w agentic-ds-kit). CSS imports
 * are stubbed so the pieces render on the server with react-dom/server.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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
let AgentPlan;
let PlanReview;
let PlanReviewScreen;
let SAMPLE_PLAN;
let SAMPLE_PLAN_STEPS;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ AgentPlan } = await import("../dist/ui/AgentPlan/AgentPlan.js"));
  ({ PlanReview } = await import("../dist/ui/PlanReview/PlanReview.js"));
  ({ PlanReviewScreen } = await import("../dist/ui/PlanReviewScreen/PlanReviewScreen.js"));
  ({ SAMPLE_PLAN, SAMPLE_PLAN_STEPS } = await import(
    "../dist/ui/PlanReviewScreen/planReview.sample.js"
  ));
});

const steps = [
  { id: "a", label: "Trace the bug", tool: "search_files", risk: "low", why: "Find the cause first" },
  { id: "b", label: "Fix totals", tool: "edit_file", risk: "medium" },
  { id: "c", label: "Deploy", tool: "deploy", risk: "high", needsApproval: true },
];

describe("AgentPlan: risk, why, reorderable", () => {
  const render = (props = {}) =>
    renderToStaticMarkup(React.createElement(AgentPlan, { title: "Plan", steps, onChange: () => {}, ...props }));

  test("risk is a Badge with the word, why a line under the step", () => {
    const out = render();
    for (const word of ["Low risk", "Medium risk", "High risk"]) assert.ok(out.includes(`>${word}<`), word);
    assert.ok(out.includes(">Find the cause first</p>"));
  });

  test("with lanes only High risk keeps its Badge", () => {
    const out = render({ lanes: { a: "alone", b: "alone", c: "waits" } });
    assert.ok(out.includes(">High risk<"));
    assert.ok(!out.includes(">Low risk<"));
    assert.ok(!out.includes(">Medium risk<"));
  });

  test("nothing new without risk, why or reorderable", () => {
    const out = render({ steps: [{ id: "x", label: "Plain step" }, { id: "y", label: "Other" }] });
    assert.ok(!out.includes(" risk<"));
    assert.ok(!out.includes("Move step"));
  });

  test("reorderable: Move up / Move down named by step; first up and last down disabled", () => {
    const out = render({ reorderable: true });
    assert.match(out, /<button[^>]*disabled=""[^>]*aria-label="Move step 1 up: Trace the bug"|<button[^>]*aria-label="Move step 1 up: Trace the bug"[^>]*disabled=""/);
    assert.ok(out.includes('aria-label="Move step 2 down: Fix totals"'));
    assert.match(out, /<button[^>]*disabled=""[^>]*aria-label="Move step 3 down: Deploy"|<button[^>]*aria-label="Move step 3 down: Deploy"[^>]*disabled=""/);
    assert.ok(out.includes("<ol"), "steps stay an ordered list");
  });

  test("reorderable needs a draft with onChange", () => {
    assert.ok(!render({ reorderable: true, status: "accepted" }).includes("Move step"));
    assert.ok(!render({ reorderable: true, onChange: undefined }).includes("Move step"));
  });
});

describe("PlanReview: reorderable and stickyDecision", () => {
  const render = (props = {}) =>
    renderToStaticMarkup(
      React.createElement(PlanReview, { planTitle: "Plan", steps, onStepsChange: () => {}, onApprove: () => {}, ...props }),
    );

  test("reorderable passes to AgentPlan; off by default", () => {
    assert.ok(!render().includes("Move step"));
    assert.ok(render({ reorderable: true }).includes("Move step 2 up"));
  });

  test("stickyDecision is opt-in and pins with a surface behind it", () => {
    const source = readFileSync(new URL("../ui/PlanReview/PlanReview.tsx", import.meta.url), "utf8");
    assert.match(source, /stickyDecision = false/);
    // The decision is the plan card's footer, so AgentPlan's stickyFooter pins it.
    assert.match(source, /stickyFooter=\{onPage \? false : stickyDecision\}/);
    const css = readFileSync(new URL("../ui/AgentPlan/AgentPlan.module.css", import.meta.url), "utf8");
    assert.match(css, /\.footerSticky \{[^}]*position: sticky;[^}]*inset-block-end: [^;]+;[^}]*background-color: var\(--surface-card\);/s);
  });
});

describe("PlanReviewScreen", () => {
  const render = (props = {}) => renderToStaticMarkup(React.createElement(PlanReviewScreen, props));

  test("renders its own main with the sample plan and status line", () => {
    const out = render();
    assert.match(out, /<main[^>]*aria-label="Plan: Ship the billing fix"/);
    assert.ok(
      out.includes(
        "Planner proposes 6 steps on northwind/billing for Alex Morgan · 14:02. Nothing runs until you approve.",
      ),
    );
    assert.match(out, /<h1[^>]*>Run this plan to fix INV-1842\?<\/h1>/);
    assert.ok(!out.includes("<h2"), "the block drops its own heading");
  });

  test("steps are an ordered list with lanes and reorder buttons; Low and Medium risk Badges hide with lanes", () => {
    const out = render();
    assert.ok(out.includes("<ol"));
    assert.ok(out.includes("Runs alone") && out.includes("Waits for you"));
    assert.ok(!out.includes(">Medium risk<") && !out.includes(">Low risk<"));
    assert.ok(out.includes('aria-label="Move step 2 up: Round once per invoice, not per line"'));
  });

  test("changes end with one estimate figure, and the autonomy dial", () => {
    const out = render();
    assert.ok(out.includes("Stripe invoices off by a cent"));
    assert.ok(out.includes("Run, estimated ~4 min · ~$0.80."));
    assert.ok(!out.includes("Run time, estimated") && !out.includes("Run cost, estimated"));
    assert.ok(out.includes('role="radiogroup"'));
  });

  test("default: no High risk or Edited alert", () => {
    const out = render();
    assert.ok(!out.includes("High risk step:"));
    assert.ok(!out.includes("Plan edited, not saved"));
  });

  test("high risk: a warning Alert names the step and says it waits for your OK", () => {
    const highRisk = SAMPLE_PLAN_STEPS.map((step) =>
      step.id === "p5"
        ? { ...step, label: "Deploy to production and regenerate November invoices", risk: "high" }
        : step,
    );
    const out = render({ plan: { ...SAMPLE_PLAN, steps: highRisk } });
    assert.ok(out.includes("High risk step: Deploy to production and regenerate November invoices"));
    assert.ok(out.includes("Step 5 waits for your OK before it runs."));
    assert.ok(out.includes(">High risk<"));
  });

  test("edited: the status line says Edited and the Alert names the changes", () => {
    const edited = [SAMPLE_PLAN_STEPS[0], SAMPLE_PLAN_STEPS[2], SAMPLE_PLAN_STEPS[1], ...SAMPLE_PLAN_STEPS.slice(4)];
    const out = render({ steps: edited });
    assert.ok(out.includes("Edited · 5 steps on northwind/billing · Planner for Alex Morgan · 14:02. Nothing runs until you approve."));
    assert.ok(out.includes("Plan edited, not saved"));
    assert.ok(out.includes("1 step removed · order changed. Approve plan saves the plan with your changes."));
    assert.ok(out.includes(">Undo changes<"));
  });

  test("changes requested: the plan locks and the note shows", () => {
    const out = render({ plan: { ...SAMPLE_PLAN, decision: "changes-requested", decisionNote: "Sent to Planner · 14:05" } });
    assert.ok(out.includes("Changes requested · sent back to Planner · 6 steps on northwind/billing · 14:02"));
    assert.ok(out.includes("Sent to Planner · 14:05"));
    assert.ok(!out.includes(">Approve plan<"));
    assert.ok(!out.includes("Move step"));
  });

  test("one solid primary: Approve plan, from the block", () => {
    const out = render();
    assert.equal((out.match(/>Approve plan</g) ?? []).length, 1);
    const source = readFileSync(new URL("../ui/PlanReviewScreen/PlanReviewScreen.tsx", import.meta.url), "utf8");
    assert.ok(!/appearance="solid"/.test(source));
    assert.match(source, /decisionPlacement="page"/);
    assert.match(source, /showHeading=\{false\}/);
  });

  test("empty: No plan yet in place of the block", () => {
    const out = render({ empty: true });
    assert.ok(out.includes("No plan yet"));
    assert.ok(!out.includes("Approve plan"));
  });

  test("loading: main is busy and the Skeletons say Loading plan once", () => {
    const out = render({ loading: true });
    assert.match(out, /<main[^>]*aria-busy="true"/);
    assert.equal((out.match(/Loading plan/g) ?? []).length, 1);
    assert.ok(!out.includes("Approve plan"));
  });

  test("approved and rejected lead the subtitle with the standing", () => {
    assert.ok(
      render({ plan: { ...SAMPLE_PLAN, decision: "approved" } }).includes(
        "Approved · 6 steps on northwind/billing · Planner for Alex Morgan · 14:02",
      ),
    );
    assert.ok(
      render({ plan: { ...SAMPLE_PLAN, decision: "rejected" } }).includes(
        "Rejected · 6 steps on northwind/billing · Planner for Alex Morgan · 14:02",
      ),
    );
  });

  test("breadcrumbs lead back to Runs; no All runs action", () => {
    const out = render();
    assert.ok(out.includes(">Runs<"));
    assert.ok(out.includes("Ship the billing fix"));
    assert.ok(!out.includes("All runs"));
    assert.ok(out.includes("Copy plan link"));
  });

  test("workspace and user reach the app nav", () => {
    const out = render({ workspace: { name: "Acme" }, user: { name: "Sam Lee", email: "sam@acme.example" } });
    assert.ok(out.includes("Acme") && out.includes("Sam Lee"));
  });
});

describe("catalog lookup", () => {
  test("plan-review is the screen, planreview the block", async () => {
    const { getComponent } = await import("../bin/catalog.mjs");
    assert.equal(getComponent("plan-review").component.name, "PlanReviewScreen");
    assert.equal(getComponent("planreview").component.name, "PlanReview");
    assert.equal(getComponent("PlanReview").component.name, "PlanReview");
    assert.equal(getComponent("PlanReviewScreen").component.name, "PlanReviewScreen");
  });
});
