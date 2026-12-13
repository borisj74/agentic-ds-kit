/**
 * PlanReview: the plan, its expected changes and the autonomy dial under one decision. Logic,
 * SSR render through the CSS stub, one solid primary, and the callbacks. Runs against the built
 * kit (dist): build first (npm run build -w agentic-ds-kit).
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

const steps = [
  { id: "s1", label: "Read the router", tool: "read_file", target: "src/app.ts" },
  { id: "s2", label: "Add the limiter middleware", tool: "edit_file", target: "src/middleware/rateLimit.ts" },
  { id: "s3", label: "Install the Redis store", tool: "bash", target: "npm i rate-limit-redis", needsApproval: true },
  { id: "s4", label: "Run the tests", tool: "run_tests" },
];

const changes = [{ id: "routes", label: "Rate-limited routes", before: "0", after: "12", delta: "+12", direction: "up", sentiment: "good" }];

let logic;
let React;
let renderToStaticMarkup;
let PlanReview;
let Button;
let AgentPlan;
let AutonomyDial;

before(async () => {
  logic = await import("../dist/ui/PlanReview/planReview.logic.js");
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ PlanReview } = await import("../dist/ui/PlanReview/PlanReview.js"));
  ({ Button } = await import("../dist/ui/Button/Button.js"));
  ({ AgentPlan } = await import("../dist/ui/AgentPlan/AgentPlan.js"));
  ({ AutonomyDial } = await import("../dist/ui/AutonomyDial/AutonomyDial.js"));
});

const base = { planTitle: "Add rate limiting to the public API", steps, agent: "Backend agent", target: "acme/api", changes };

function render(props) {
  return renderToStaticMarkup(React.createElement(PlanReview, { ...base, ...props }));
}

function tree(props) {
  let out;
  renderToStaticMarkup(
    React.createElement(function Probe() {
      out = PlanReview({ ...base, ...props });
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
  // AgentPlan slots hold the dial, the changes strip and the decision.
  findAll(node.props?.headerEnd, type, hits);
  findAll(node.props?.band, type, hits);
  findAll(node.props?.footer, type, hits);
  return hits;
}

const solidPrimaries = (html) => (html.match(/_solid_\w+ _primary_/g) ?? []).length;
const handlers = { onApprove() {}, onRequestChanges() {}, onReject() {}, onStepsChange() {} };

describe("PlanReview logic", () => {
  test("pauses follow the autonomy stop", () => {
    assert.equal(logic.pausesAt(steps, "ask"), 4);
    assert.equal(logic.pausesAt(steps, "risk"), 1);
    assert.equal(logic.pausesAt(steps, "tell"), 0);
    assert.equal(logic.pausesAt(steps, "run"), 0);
  });

  test("lead and approve hint name the steps that wait", () => {
    assert.equal(logic.planLead(steps, "Backend agent", "acme/api"), "Backend agent proposes 4 steps on acme/api. Nothing runs until you approve.");
    assert.equal(logic.planLead([steps[0]]), "The agent proposes 1 step. Nothing runs until you approve.");
    assert.equal(logic.approveHint(steps, "risk"), "Runs 4 steps, stops once for your OK at step 3");
    assert.equal(logic.approveHint(steps, "run"), "Runs 4 steps without stopping");
    assert.equal(logic.approveHint(steps, "ask"), "Runs 4 steps, stops for your OK at every step");
    const two = steps.map((step, i) => (i === 0 ? { ...step, needsApproval: true } : step));
    assert.equal(logic.approveHint(two, "risk"), "Runs 4 steps, stops twice for your OK at steps 1 and 3");
  });

  test("lanes and summary follow the autonomy stop", () => {
    assert.deepEqual(logic.stepLanes(steps, "risk"), { s1: "alone", s2: "alone", s3: "waits", s4: "alone" });
    assert.deepEqual(Object.values(logic.stepLanes(steps, "ask")), ["waits", "waits", "waits", "waits"]);
    assert.equal(logic.planSummary(steps, "risk"), "4 steps · 3 run alone · 1 waits for you");
    assert.equal(logic.planSummary(steps, "run"), "4 steps · 4 run alone");
    assert.equal(logic.planSummary(steps, "ask"), "4 steps · 4 wait for you");
  });
});

describe("PlanReview render", () => {
  test("one plan card: dial in the header, changes strip, lanes and the decision in the footer", () => {
    const html = render(handlers);
    assert.match(html, /<section[^>]*aria-labelledby="[^"]+"[^>]*>.*<h2[^>]*>Plan review<\/h2>/s);
    for (const text of ["Add rate limiting to the public API", "What the plan changes", "Rate-limited routes", "Autonomy", "Your decision", "Approve plan", "Request changes", "Reject", "Runs alone", "Waits for you"]) {
      assert.ok(html.includes(text), text);
    }
    assert.ok(html.includes("Runs 4 steps, stops once for your OK at step 3"));
    assert.ok(html.includes("4 steps · 3 run alone · 1 waits for you"));
    assert.ok(!html.includes(">Approval<"));
    const node = tree(handlers);
    const plan = findAll(node, AgentPlan)[0];
    assert.equal(findAll(plan.props.headerEnd, AutonomyDial)[0].props.layout, "compact");
    assert.equal(plan.props.band.props.layout, "strip");
    assert.deepEqual(plan.props.lanes, { s1: "alone", s2: "alone", s3: "waits", s4: "alone" });
    // Order in the card: header (dial), band (changes), steps, footer (decision).
    assert.ok(html.indexOf("Ask on high risk") < html.indexOf("Rate-limited routes"));
    assert.ok(html.indexOf("Rate-limited routes") < html.indexOf("Read the router"));
    assert.ok(html.indexOf("Read the router") < html.indexOf("Approve plan"));
  });

  test("showHeading false drops the h2 and lead; the section is named by title", () => {
    const html = render({ ...handlers, title: "Run this plan?", showHeading: false });
    assert.ok(!html.includes("<h2"));
    assert.ok(!html.includes("Nothing runs until you approve."));
    assert.match(html, /<section[^>]*aria-label="Run this plan\?"/);
    assert.ok(!html.slice(0, html.indexOf(">")).includes("aria-labelledby"), "root section has no aria-labelledby");
    // Default keeps both.
    const shown = render(handlers);
    assert.ok(shown.includes(">Plan review</h2>") && shown.includes("Nothing runs until you approve."));
  });

  test("decisionPlacement page: the decision leaves the card for a bar after it", () => {
    const node = tree({ ...handlers, decisionPlacement: "page", stickyDecision: true });
    const plan = findAll(node, AgentPlan)[0];
    assert.equal(plan.props.footer, undefined);
    assert.equal(plan.props.stickyFooter, false);
    const html = render({ ...handlers, decisionPlacement: "page" });
    assert.ok(html.indexOf("Add step") < html.indexOf("Your decision"));
    assert.ok(html.indexOf("Your decision") < html.indexOf("Approve plan"));
    assert.equal(solidPrimaries(html), 1);
    // Default stays in the card footer.
    assert.notEqual(findAll(tree(handlers), AgentPlan)[0].props.footer, undefined);
  });

  test("stickyDecision pins the plan card's footer", () => {
    const plan = findAll(tree({ ...handlers, stickyDecision: true }), AgentPlan)[0];
    assert.equal(plan.props.stickyFooter, true);
  });

  test("Approve plan is the one solid primary; AgentPlan gets no Accept", () => {
    assert.equal(solidPrimaries(render(handlers)), 1);
    const node = tree(handlers);
    assert.equal(findAll(node, AgentPlan)[0].props.onAccept, undefined);
    assert.ok(!render(handlers).includes("Accept plan"));
  });

  test("a decided plan is locked and shows the outcome", () => {
    const html = render({ ...handlers, decision: "approved", decisionNote: "by you · 14:02" });
    assert.ok(html.includes("Plan approved"));
    assert.ok(html.includes("by you · 14:02"));
    assert.ok(!html.includes("Approve plan"));
    assert.equal(solidPrimaries(html), 0);
    const node = tree({ ...handlers, decision: "rejected" });
    assert.equal(findAll(node, AgentPlan)[0].props.onChange, undefined);
    assert.equal(findAll(node, AutonomyDial)[0].props.disabled, true);
  });
});

describe("PlanReview callbacks", () => {
  test("approve hands back the autonomy and steps; reject and step edits reach the props", () => {
    const calls = [];
    const node = tree({
      defaultAutonomy: "ask",
      onApprove: (approval) => calls.push(["approve", approval.autonomy, approval.steps.length]),
      onReject: () => calls.push(["reject"]),
      onRequestChanges: () => calls.push(["changes"]),
      onStepsChange: (next) => calls.push(["steps", next.length]),
    });
    const buttons = findAll(node, Button);
    buttons.find((b) => b.props.children === "Approve plan").props.onClick();
    buttons.find((b) => b.props.children === "Reject").props.onClick();
    findAll(node, AgentPlan)[0].props.onChange(steps.slice(0, 3));
    assert.deepEqual(calls, [["approve", "ask", 4], ["reject"], ["steps", 3]]);
  });
});

describe("PlanReview in the catalog (MCP)", () => {
  test("list_components returns it as an Agents block", async () => {
    const { listComponents } = await import("../bin/catalog.mjs");
    const row = listComponents().components.find((item) => item.id === "planreview");
    assert.equal(row?.name, "PlanReview");
    assert.equal(row.kind, "block");
    assert.equal(row.block.category, "Agents");
  });
});
