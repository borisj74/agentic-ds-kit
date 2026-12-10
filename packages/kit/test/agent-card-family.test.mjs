/**
 * Agent cards read as one family: their actions sit in the kit Card footer (note on the left, actions on
 * the right). Main actions are outline neutral sm, secondary ghost neutral sm, destructive outline
 * danger sm, at most one solid primary, and review footers (Approve/Deny, Grant/Deny, Send) stay md.
 * SSR through the CSS stub. Runs against the built kit (dist): build first (npm run build -w agentic-ds-kit).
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

let h;
let AgentPlan;
let AgentSteering;
let ContextWindow;
let AgentMonitor;
let AgentTree;
let ApprovalCard;
let PermissionRequest;
let RedactionPreview;
let AgentCheckpoints;
let ParallelAttempts;
let ToolConnections;

before(async () => {
  const React = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  h = (type, props) => renderToStaticMarkup(React.createElement(type, props));
  ({ AgentPlan } = await import("../dist/ui/AgentPlan/AgentPlan.js"));
  ({ AgentSteering } = await import("../dist/ui/AgentSteering/AgentSteering.js"));
  ({ ContextWindow } = await import("../dist/ui/ContextWindow/ContextWindow.js"));
  ({ AgentMonitor } = await import("../dist/ui/AgentMonitor/AgentMonitor.js"));
  ({ AgentTree } = await import("../dist/ui/AgentTree/AgentTree.js"));
  ({ ApprovalCard } = await import("../dist/ui/ApprovalCard/ApprovalCard.js"));
  ({ PermissionRequest } = await import("../dist/ui/PermissionRequest/PermissionRequest.js"));
  ({ RedactionPreview } = await import("../dist/ui/RedactionPreview/RedactionPreview.js"));
  ({ AgentCheckpoints } = await import("../dist/ui/AgentCheckpoints/AgentCheckpoints.js"));
  ({ ParallelAttempts } = await import("../dist/ui/ParallelAttempts/ParallelAttempts.js"));
  ({ ToolConnections } = await import("../dist/ui/ToolConnections/ToolConnections.js"));
});

const noop = () => {};
const solidPrimaries = (out) => (out.match(/_solid_\w+ _primary_/g) ?? []).length;
const footer = (out) => out.match(/<footer[^>]*>.*?<\/footer>/s)?.[0] ?? "";
/** The class list of the button whose label is `label`. */
const button = (out, label) => {
  const match = [...out.matchAll(/<button[^>]*class="([^"]*)"[^>]*>(.*?)<\/button>/gs)].find(([, , inner]) =>
    inner.replace(/<[^>]+>/g, "").trim().startsWith(label),
  );
  assert.ok(match, `${label} button renders`);
  return match[1];
};
const is = (cls, appearance, mode, size = "sm") => {
  for (const part of [appearance, mode, size]) assert.match(cls, new RegExp(`_${part}_`), `${part} in ${cls}`);
};

const STEPS = [
  { id: "a", label: "Read invoices", status: "done" },
  { id: "b", label: "Fix rounding", status: "done" },
  { id: "c", label: "Update tests", status: "done" },
  { id: "d", label: "Run tests", status: "failed", error: "3 failed" },
];

describe("agent card family", () => {
  test("AgentPlan failed: note on the left, Skip ghost and Retry step outline on the right", () => {
    const out = h(AgentPlan, { title: "Fix rounding", status: "failed", currentStepId: "d", steps: STEPS, footerNote: "stopped at 4", onSkipStep: noop, onRetryStep: noop });
    const foot = footer(out);
    assert.ok(foot.indexOf("stopped at 4") < foot.indexOf("Skip step"), "note before the actions");
    is(button(foot, "Skip step"), "ghost", "neutral");
    is(button(foot, "Retry step"), "outline", "neutral");
  });

  test("AgentPlan running: Stop is outline danger sm", () => {
    const running = STEPS.map((step, index) => (index === 3 ? { ...step, status: "running" } : step));
    const out = h(AgentPlan, { title: "Fix rounding", status: "running", currentStepId: "d", steps: running, onStop: noop });
    is(button(footer(out), "Stop"), "outline", "danger");
  });

  test("AgentSteering: the hint on the left, Pause then Stop on the right", () => {
    const out = h(AgentSteering, { name: "Billing refactor", onSteer: noop, onPause: noop, onStop: noop });
    const foot = footer(out);
    assert.ok(foot.indexOf("steer with") < foot.indexOf(">Pause<"), "hint before the actions");
    assert.ok(foot.indexOf(">Pause<") < foot.indexOf(">Stop<"), "Pause before Stop");
    is(button(foot, "Pause"), "outline", "neutral");
    is(button(foot, "Stop"), "outline", "danger");
  });

  test("AgentSteering pauseNote: the note on the left, and it describes Pause", () => {
    const out = h(AgentSteering, { name: "Billing refactor", status: "running", pauseNote: "Pause finishes step 6 first", onSteer: noop, onPause: noop, onStop: noop });
    const foot = footer(out);
    const left = foot.slice(foot.indexOf(">") + 1, foot.indexOf("<button")).replace(/<[^>]+>/g, "").trim();
    assert.equal(left, "Pause finishes step 6 first", "the note sits before the actions");
    assert.doesNotMatch(foot, /steer with/, "the note replaces the Enter hint");
    assert.ok(foot.indexOf(">Pause<") < foot.indexOf(">Stop<"), "Pause before Stop");
    const describedBy = foot.match(/<button[^>]*aria-describedby="([^"]+)"[^>]*>(?:(?!<\/button>).)*Pause/s)?.[1];
    assert.ok(describedBy, "Pause has aria-describedby");
    const note = foot.match(new RegExp(`id="${describedBy.replace(/[:]/g, "\\$&")}"[^>]*>([^<]*)<`))?.[1];
    assert.equal(note, "Pause finishes step 6 first");
  });

  test("AgentSteering paused: the pause note gives way to the Enter hint", () => {
    const foot = footer(h(AgentSteering, { name: "Billing refactor", status: "paused", pauseNote: "Pause finishes step 6 first", onSteer: noop, onResume: noop, onStop: noop }));
    assert.doesNotMatch(foot, /Pause finishes step 6 first/);
    assert.match(foot, /steer with/);
  });

  test("AgentSteering stopped: the note on the left, Open trail on the right", () => {
    const out = h(AgentSteering, { name: "Billing refactor", status: "stopped", stoppedNote: "Stopped at step 6", onOpenTrail: noop });
    const foot = footer(out);
    assert.ok(foot.indexOf("Stopped at step 6") < foot.indexOf("Open trail"));
    is(button(foot, "Open trail"), "ghost", "neutral");
  });

  test("error is the kit LoadError: Try again is outline neutral sm", () => {
    is(button(h(AgentSteering, { name: "Billing refactor", onSteer: noop, error: "Couldn't send", onRetry: noop }), "Try again"), "outline", "neutral");
    is(button(h(ContextWindow, { used: 1000, limit: 2000, error: "Couldn't load", onRetry: noop }), "Try again"), "outline", "neutral");
  });

  test("AgentMonitor paused: Resume outline neutral, then Cancel run outline danger, in the footer", () => {
    const foot = footer(h(AgentMonitor, { name: "Refactor billing", status: "paused", onResume: noop, onCancel: noop }));
    assert.ok(foot.indexOf(">Resume<") < foot.indexOf(">Cancel run<"), "Resume before Cancel run");
    is(button(foot, "Resume"), "outline", "neutral");
    is(button(foot, "Cancel run"), "outline", "danger");
  });

  test("AgentMonitor failed: Open failed step ghost, Retry step outline; idle Start run is outline neutral", () => {
    const foot = footer(h(AgentMonitor, { name: "Refactor billing", status: "failed", onOpenTrail: noop, onRetry: noop }));
    is(button(foot, "Open failed step"), "ghost", "neutral");
    is(button(foot, "Retry step"), "outline", "neutral");
    const idle = h(AgentMonitor, { name: "Refactor billing", status: "idle", onStart: noop });
    is(button(idle, "Start run"), "outline", "neutral");
    assert.equal(solidPrimaries(idle), 0);
  });

  test("AgentTree: an h3 header, and a failed leaf's Retry is ghost neutral", () => {
    const root = { id: "r", name: "Ship v2 billing", status: "running", children: [{ id: "a", name: "Lint", status: "failed" }] };
    const out = h(AgentTree, { root, onRetry: noop });
    assert.match(out, /<header[^>]*>.*<h3[^>]*>Orchestrator<\/h3>/s);
    is(button(out, "Retry"), "ghost", "neutral");
  });

  const approval = { title: "Run database migration?", description: "On staging.", risk: "high", action: { kind: "command", command: "npm run db:migrate" }, onApprove: noop, onDeny: noop };

  test("ApprovalCard: one header row, the title then the risk Badge", () => {
    const out = h(ApprovalCard, approval);
    const head = out.match(/<header[^>]*>.*?<\/header>/s)?.[0] ?? "";
    assert.ok(head.indexOf("Run database migration?") < head.indexOf("High risk"), "title before the risk Badge");
    assert.match(head, /<h3[^>]*>Run database migration\?<\/h3>/);
  });

  test("ApprovalCard: the key hint on the left, Deny then Approve, both md, one solid primary", () => {
    const out = h(ApprovalCard, approval);
    const foot = footer(out);
    assert.ok(foot.indexOf("approve · Esc deny") < foot.indexOf(">Deny<"), "hint before the actions");
    is(button(foot, "Deny"), "outline", "neutral", "md");
    is(button(foot, "Approve"), "solid", "primary", "md");
    assert.equal(solidPrimaries(out), 1);
  });

  test("PermissionRequest: the LoadError's Try again is outline neutral sm; Deny and Grant stay md in the footer", () => {
    const out = h(PermissionRequest, {
      title: "Read the ledger",
      scopes: [{ id: "s", resource: "~/acme/ledger", access: "read" }],
      status: "error",
      errorMessage: "Couldn't grant",
      onRetry: noop,
      onGrant: noop,
      onDeny: noop,
    });
    is(button(out, "Try again"), "outline", "neutral");
    const foot = footer(out);
    is(button(foot, "Deny"), "outline", "neutral", "md");
  });

  test("RedactionPreview error: Try again is outline neutral md, and no solid primary shows", () => {
    const payload = "Mail ana@acme.dev";
    const start = payload.indexOf("ana@acme.dev");
    const out = h(RedactionPreview, { destination: "Claude", payload, spans: [{ start, end: start + 12, type: "email" }], status: "error", onSend: noop, onCancel: noop });
    const foot = footer(out);
    assert.ok(foot.indexOf("Nothing left the product") < foot.indexOf(">Cancel<"), "note before the actions");
    is(button(foot, "Try again"), "outline", "neutral", "md");
    assert.equal(solidPrimaries(out), 0);
  });

  test("AgentCheckpoints: Rewind here is ghost neutral sm", () => {
    const attempts = [{ id: "a1", steps: [{ id: "pull", label: "Pull invoice totals", status: "done" }, { id: "draft", label: "Draft", status: "running" }] }];
    is(button(h(AgentCheckpoints, { title: "Weekly digest", attempts, onRewind: noop }), "Rewind here"), "ghost", "neutral");
  });
  test("ParallelAttempts: row actions — Use this one outline neutral sm, Discard and Undo ghost neutral sm, no solid primary", () => {
    const attempts = [
      { id: "a", label: "Opus", status: "done" },
      { id: "b", label: "Sonnet", status: "failed" },
    ];
    const open = h(ParallelAttempts, { title: "Summarise", attempts, onPick: noop, onDiscard: noop });
    is(button(open, "Discard"), "ghost", "neutral");
    is(button(open, "Use this one"), "outline", "neutral");
    assert.equal(solidPrimaries(open), 0);
    const picked = h(ParallelAttempts, { title: "Summarise", attempts, defaultPicked: "a", onPick: noop });
    is(button(picked, "Undo"), "ghost", "neutral");
    assert.equal(solidPrimaries(picked), 0);
  });
  test("ToolConnections: Reconnect outline neutral sm, no solid primary, no footer", () => {
    const tools = [{ id: "t", name: "Send email", permission: "ask" }];
    const connections = [
      { id: "a", name: "Gmail", status: "connected", tools },
      { id: "b", name: "Slack", status: "error", error: "Token expired", tools },
    ];
    const out = h(ToolConnections, { connections, onPermissionChange: noop, onTest: noop, onReconnect: noop });
    is(button(out, "Reconnect"), "outline", "neutral");
    assert.equal(solidPrimaries(out), 0);
    assert.doesNotMatch(out, /<footer/, "no footer rule");
  });
});
