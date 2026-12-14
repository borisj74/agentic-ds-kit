/**
 * WorkflowBuilderScreen: the landmarks and h1, the header (breadcrumb, status, last saved, Test run,
 * Publish, menu), Add step and the library Drawer, the flow as ordered lists with step numbers, named
 * paths and insert points, the inspector, the setup guide, errors, the test run, and the empty, loading
 * and read-only states.
 * Runs against the built kit (dist): build first (npm run build -w agentic-ds-kit). CSS imports are
 * stubbed so the pieces render on the server.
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
let WorkflowBuilderScreen;
let SAMPLE;
/* Built from the sample here: the dist sample file only keeps what the screen imports. */
let NEEDS_SETUP;
let ERROR;
const TEST_RUN = {
  status: "waiting",
  runId: "run_7q2k",
  steps: [
    { stepId: "step_trigger", status: "done", duration: "0.2s" },
    { stepId: "step_dunning", status: "done", duration: "4.1s", detail: "3 retries, all declined" },
    { stepId: "step_paid", status: "done" },
    { stepId: "step_approval", status: "approval", detail: "Waiting for Alex Morgan" },
    { stepId: "step_collections", status: "pending" },
  ],
};
const EMPTY = { id: "wf_new", name: "Untitled workflow", status: "draft", savedAt: "2026-11-20T15:00:00Z", steps: [] };

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ WorkflowBuilderScreen } = await import("../dist/ui/WorkflowBuilderScreen/WorkflowBuilderScreen.js"));
  SAMPLE = await import("../dist/ui/WorkflowBuilderScreen/workflowBuilder.sample.js");
  const mark = (steps, patches) =>
    steps.map((step) => ({
      ...step,
      ...patches[step.id],
      branches: step.branches?.map((branch) => ({ ...branch, steps: mark(branch.steps, patches) })),
    }));
  NEEDS_SETUP = {
    ...SAMPLE.SAMPLE_WORKFLOW,
    steps: mark(SAMPLE.SAMPLE_WORKFLOW.steps, {
      step_receipt: { status: "needs-setup", error: "Pick an email template", config: { to: "Billing contact" } },
      step_approval: { status: "needs-setup", error: "Pick who approves", config: {} },
    }),
  };
  ERROR = {
    ...SAMPLE.SAMPLE_WORKFLOW,
    steps: mark(SAMPLE.SAMPLE_WORKFLOW.steps, { step_collections: { status: "error", error: "The Collections agent is paused." } }),
  };
});

const render = (props = {}) => renderToStaticMarkup(React.createElement(WorkflowBuilderScreen, props));

describe("WorkflowBuilderScreen", () => {
  test("own main, h1, breadcrumb, status in words, last saved and the app nav with Workflows", () => {
    const out = render();
    assert.match(out, /<main[^>]*aria-label="Workflow builder: Failed payment recovery"/);
    assert.match(out, /<h1[^>]*>Failed payment recovery<\/h1>/);
    assert.ok(out.includes(">Workflows<"));
    assert.ok(out.includes(">Draft<"));
    assert.ok(out.includes("Last saved 2 min ago"));
    assert.match(out, /<time[^>]*datetime="2026-11-20T14:58:00Z"/i);
    assert.ok(out.includes('aria-label="App"'));
  });

  test("header: Test run, one solid Publish and the workflow menu", () => {
    const out = render();
    assert.ok(out.includes(">Test run<"));
    assert.ok(out.includes(">Publish<"));
    assert.ok(out.includes('aria-label="More actions for Failed payment recovery"'));
  });

  test("library: in a Drawer from Add step at every width, not inline", () => {
    const out = render();
    assert.ok(out.includes(">Add step<"));
    assert.ok(!out.includes('aria-label="Search steps"'), "the library is closed until Add step");
    assert.ok(!/<h2[^>]*>Steps<\/h2>/.test(out), "no inline library panel");
  });

  test("framed panels: the flow and the rail, each with a header bar; no zoom", () => {
    const out = render();
    assert.match(out, /<h2[^>]*tabindex="-1"[^>]*><span[^>]*>Flow: <\/span>Failed payment recovery<\/h2>/);
    assert.ok(out.includes("7 steps · 2 paths"));
    assert.match(out, /<h2[^>]*>Step settings<\/h2>/);
    assert.ok(out.includes("Pick a step to set it up"));
    assert.ok(!out.includes('aria-label="Zoom out"'));
    const open = render({ selectedStepId: "step_approval" });
    assert.ok(open.includes('aria-label="Close step settings"'));
  });

  test("flow: an ordered list with the count, step numbers, named paths and insert points", () => {
    const out = render();
    assert.match(out, /<ol[^>]*aria-label="Failed payment recovery: 7 steps, top to bottom"/);
    assert.ok(out.includes("Step 1 · Trigger"));
    assert.ok(out.includes("Step 2 · Agent"));
    assert.ok(out.includes("Step 3 · Condition"));
    assert.ok(out.includes('aria-label="Yes path: Paid, 1 step"'));
    assert.ok(out.includes('aria-label="No path: Unpaid, 3 steps"'));
    assert.ok(out.includes('aria-label="Add step after Payment failed"'));
    assert.ok(out.includes('aria-label="Add step after Paid?, after both paths"'));
    assert.ok(out.includes('aria-label="Configure Dunning agent retries"'));
    assert.ok(out.includes('aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"'));
    assert.ok(out.includes("When a Stripe payment fails over $50"));
    assert.ok(out.includes("Alex Morgan approves before it goes on"));
    /* Configured has no visible Badge but is still said in words. */
    assert.ok(out.includes(">Configured<"));
    assert.ok(!out.includes(">Needs setup<"));
  });

  test("step selected: aria-current, Configure pressed and the inspector fields", () => {
    const out = render({ selectedStepId: "step_approval" });
    assert.ok(out.includes('aria-current="step"'));
    assert.match(out, /aria-pressed="true"/);
    assert.match(out, /<h2[^>]*tabindex="-1"[^>]*>Approval<\/h2>/);
    assert.ok(out.includes(">Name<"));
    assert.ok(!out.includes(">Step name<"));
    assert.ok(out.includes(">Approver<"));
    assert.ok(out.includes(">Delete step<"));
    assert.ok(!out.includes(">Agent permissions<"), "non-agent steps have no permissions link");
  });

  test("agent step: the switch with its hint, Autonomy and Agent permissions", () => {
    const out = render({ selectedStepId: "step_dunning" });
    assert.ok(out.includes("Tell me after each try"));
    assert.ok(out.includes("An inbox note when a retry fails"));
    assert.ok(out.includes(">Autonomy<"));
    assert.ok(!out.includes("Permission level"));
    assert.ok(out.includes(">Agent permissions<"));
  });

  test("needs setup: the guide in the rail, no Alert, and the statuses in words", () => {
    const out = render({ workflow: NEEDS_SETUP });
    assert.ok(out.includes("Before it goes live"));
    assert.ok(out.includes("Two steps need setup before you publish. Then run a test."));
    assert.ok(out.includes("5 of 7 done"));
    assert.equal((out.match(/>Set up</g) ?? []).length, 2);
    assert.ok(!out.includes(">Set up next<"));
    assert.ok(!out.includes(">Show all<"));
    /* The guide's own h3 sits under a hidden h2 for the rail. */
    assert.match(out, /<h2[^>]*>Setup<\/h2>/);
    assert.ok(out.includes(">Needs setup<"));
    assert.ok(out.includes("Pick who approves"));
    assert.ok(out.includes("No email template yet"));
    /* Publish stays the only solid primary: the guide has no current task. */
    assert.ok(!out.includes('aria-current="step"'));
  });

  test("error: the Badge and the reason in words", () => {
    const out = render({ workflow: ERROR });
    assert.ok(out.includes(">Error<"));
    assert.ok(out.includes("The Collections agent is paused."));
  });

  test("test run: the outcome and the steps it took", () => {
    const out = render({ testRun: TEST_RUN });
    assert.ok(out.includes("Waiting for an approval"));
    assert.ok(out.includes("Waiting for Alex Morgan"));
    assert.ok(out.includes("3 retries, all declined"));
    assert.ok(out.includes(">Open in Run / Handoffs<"));
  });

  test("empty: pick a trigger, and Test run and Publish wait", () => {
    const out = render({ workflow: EMPTY });
    assert.ok(out.includes("Pick a trigger"));
    assert.ok(out.includes(">Payment failed<"));
    assert.ok(!out.includes("aria-label=\"Untitled workflow: "));
  });

  test("loading: aria-busy and no flow", () => {
    const out = render({ loading: true });
    assert.match(out, /<main[^>]*aria-busy="true"/);
    assert.ok(!out.includes("Step 1 · Trigger"));
  });

  test("read-only: said in words, View, no Publish, insert points, Add step or library", () => {
    const out = render({ readOnly: true, workflow: { ...SAMPLE.SAMPLE_WORKFLOW, status: "live" } });
    assert.ok(out.includes("Failed payment recovery is live"));
    assert.ok(out.includes(">Live<"));
    assert.ok(out.includes('aria-label="View Payment failed"'));
    assert.ok(!out.includes(">Publish<"));
    assert.ok(!out.includes("Add step after"));
    assert.ok(!out.includes('aria-label="Search steps"'));
    assert.ok(!out.includes(">Add step<"));
  });
});
